import assert from 'node:assert/strict';
import test from 'node:test';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';

const restoreGlobals = apprenticeTrialBrowserGlobalsV5(); test.after(restoreGlobals);
const qa = await apprenticeTrialQaV5(), { load } = qa;
const trial = load('app/game/systems/apprenticeTrialV5.ts');
const native = load('app/game/systems/apprenticeTrialNativeV5.ts');
const profiles = load('app/game/systems/apprenticeTrialProfilesV5.ts');
const mentor = load('app/game/systems/apprenticeMentorshipV2.ts');
const roster = load('app/game/systems/apprenticeRosterV2.ts');
const residence = load('app/game/systems/companionResidence.ts');
const triad = load('app/game/systems/planetInsertion.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');
const saves = load('app/game/save.ts');
const clone = value => JSON.parse(JSON.stringify(value));
let cached;
function scenario() {
  if (!cached) { const f = apprenticeTrialFixtureV5(qa, { id: 'apprentice-narek' }), t = f.returned(); cached = { f, t, ready: f.heal(t.after) }; }
  return { f: cached.f, t: cached.t, ready: clone(cached.ready) };
}
const command = (save, request) => mentor.actApprenticeMentorshipV2(save,
  { ...request, expectedRevision: save.apprenticeMentorshipV2?.revision ?? 0 });
const ceremony = (f, save, kind = 'quiet') => f.teach(save,
  { type: 'trial-recognize', id: f.id, kind, host: f.host, observation: f.context(save).observation });
const assemble = (f, save) => f.teach(save,
  { type: 'trial-assemble', id: f.id, host: f.host, observation: f.context(save).observation });

test('twenty independent authored purposes map to four native families and retain individual missions', () => {
  const purposes = roster.APPRENTICE_ROSTER_V2.map(person => profiles.apprenticeTrialProfileV5(person.id));
  assert.equal(purposes.length, 20); assert.ok(purposes.every(Boolean));
  assert.equal(new Set(purposes.map(row => row.title)).size, 20);
  assert.equal(new Set(purposes.map(row => row.recognition)).size, 20);
  assert.deepEqual([...new Set(purposes.map(row => row.family))].sort(), ['approach', 'hold', 'observe', 'regroup']);
  for (const person of roster.APPRENTICE_ROSTER_V2) assert.equal(profiles.apprenticeTrialMissionV5(person.id), person.missionId);
  assert.equal(profiles.apprenticeTrialProfileV5('karhek'), undefined);
});

test('all twenty actual formation paths prepare their own fresh native departure, including both V23 cadets', () => {
  for (const profile of roster.APPRENTICE_ROSTER_V2) {
    const f = apprenticeTrialFixtureV5(qa, { id: profile.id }), prepared = f.prepared(), t = f.departure(prepared);
    const record = prepared.apprenticeMentorshipV2.records.find(row => row.id === profile.id);
    assert.equal(record.lessons.length, 3); assert.equal(record.trialV5.status, 'prepared');
    assert.equal(t.intent.id, profile.id); assert.equal(t.intent.missionId, profile.missionId);
    assert.equal(t.intent.encounterRun, prepared.missionProgress[profile.missionId].attempts);
    assert.equal(t.intent.acceptedRevision, record.trialV5.acceptedRevision);
    assert.equal(t.intent.witnessId, 'karhek'); assert.equal(dossier.apprenticeFieldDossierV3(prepared, profile.id).rank, 'Unblooded');
    assert.equal(trial.apprenticeTrialCampaignConsistencyV5(t.before).allowed, true);
    const imported = saves.parseSaveImport(saves.exportSave(t.before)); assert.ok(imported.save, `${profile.id}: ${imported.failure}`);
  }
});

test('native own engagement and paired extraction produce a pending proof without assigning Blooded', () => {
  const { f, t, ready } = scenario(), proof = t.result.apprenticeTrialV5;
  assert.equal(proof.intent.id, f.id); assert.equal(proof.intent.witnessId, 'karhek');
  assert.equal(proof.opponent.enemyId, t.enemy.id); assert.equal(proof.opponent.maxHealth, t.enemy.maxHealth);
  assert.ok(proof.opponent.strikes >= 2); assert.ok(proof.opponent.damage >= proof.opponent.maxHealth / 2);
  assert.equal(proof.opponent.witnessedAt, proof.opponent.lethalAt);
  assert.equal(t.enemy.riteClaimantV18, f.id); assert.equal(t.state.kills, 0);
  assert.equal(trial.apprenticeTrialRecordForV5(ready, f.id).status, 'awaiting-ceremony');
  assert.equal(dossier.apprenticeFieldDossierV3(ready, f.id).rank, 'Unblooded');
  assert.equal(ready.apprenticeMentorshipV2.activeId, f.id);
  assert.ok(saves.parseSaveImport(saves.exportSave(ready)).save);
  assert.equal(command(ready, { type: 'trial-return', id: f.id, receipt: trial.apprenticeTrialRecordForV5(ready, f.id).receipt }).ok, false);
});

test('intent binds the accepted record, unique actor, mission, attempt, ship and immutable departure', () => {
  const { f, t } = scenario();
  assert.deepEqual(trial.apprenticeTrialIntentForResumeV5(t.before, t.intent, f.plan, f.shipId,
    { runId: t.runId, missionId: t.mission.id, encounterRun: t.encounterRun }), t.intent);
  for (const change of [intent => { intent.id = 'apprentice-kaira'; }, intent => { intent.witnessId = f.id; },
    intent => { intent.acceptedRevision++; }, intent => { intent.runId += '-other'; }, intent => { intent.encounterRun++; },
    intent => { intent.ownerCreatedAt = '2026-12-02T10:00:00.000Z'; }]) {
    const changed = clone(t.intent); change(changed);
    assert.equal(trial.apprenticeTrialIntentForResumeV5(t.before, changed, f.plan, f.shipId,
      { runId: t.runId, missionId: t.mission.id, encounterRun: t.encounterRun }), null);
  }
  const older = clone(t.before); delete older.planetArrivalRun.configuration.apprenticeTrialV5;
  assert.equal(trial.apprenticeTrialIntentForResumeV5(older, t.intent, f.plan, f.shipId,
    { runId: t.runId, missionId: t.mission.id, encounterRun: t.encounterRun }), null, 'an earlier departure cannot acquire a later intention');
  assert.equal(trial.apprenticeTrialIntentForHuntV5(t.before, f.plan, f.shipId,
    { runId: t.runId, missionId: t.mission.id, encounterRun: t.encounterRun }), null, 'an existing sortie cannot become a fresh trial');
});

test('mission failure, absent witness, different attempt and duplicate settlement grant no pending proof', () => {
  const { t } = scenario();
  const invalid = [result => { result.outcome = 'failure'; }, result => { delete result.apprenticeTrialV5; },
    result => { result.apprenticeTrialV5.opponent.witnessedAt = null; }, result => { result.insertionOutcome.extracted = [t.f.id]; },
    result => { result.insertionOutcome.members.find(row => row.id !== t.f.id).health = 0; },
    result => { result.apprenticeTrialV5.intent.encounterRun++; }];
  for (const change of invalid) { const result = clone(t.result); change(result);
    assert.equal(trial.settleApprenticeTrialV5(t.before, t.after, result, t.session), null); }
  assert.notEqual(trial.settleApprenticeTrialV5(t.after, t.after, t.result, t.session)?.ok, true);
  assert.equal(trial.settleApprenticeTrialV5(t.before, t.after, t.result, { ...t.session, runId: 'stale-claim' }), null);
});

test('the actual two residence rigs assemble at archives and never remain duplicated in quarters', () => {
  const { f, ready } = scenario();
  assert.match(trial.apprenticeTrialCeremonyReasonV5(ready, f.id, f.host, f.context(ready).observation), /Invite/);
  const assembled = assemble(f, ready), people = residence.companionResidencePresence(assembled, f.host);
  for (const id of f.plan.memberIds) {
    const person = people.find(row => row.id === id); assert.equal(person.avatarRoomId, 'clan-archives');
    assert.equal(person.ceremonyActiveV5, true); assert.equal(person.trainingActiveV24, undefined);
  }
  const props = { save: assembled, site: 'personal', shipId: f.shipId, roomId: 'clan-archives' };
  const html = qa.render('app/game/CompanionQuartersScene.tsx', props);
  for (const id of f.plan.memberIds) {
    assert.equal(html.split(`data-companion-avatar="${id}"`).length - 1, 1);
    assert.match(html, new RegExp(`data-companion-ceremony-v5="${id}"`));
    const quarter = people.find(row => row.id === id).roomId;
    if (quarter !== 'clan-archives') assert.doesNotMatch(qa.render('app/game/CompanionQuartersScene.tsx', { ...props, roomId: quarter }),
      new RegExp(`data-companion-avatar="${id}"`));
  }
  assert.equal(trial.apprenticeTrialCeremonyReasonV5(assembled, f.id, f.host, f.context(assembled).observation), null);
});

test('explicit ceremony changes only the individual rank, frees mentorship and survives reload', () => {
  const { f, ready } = scenario(), assembled = assemble(f, ready), blooded = ceremony(f, assembled, 'shared');
  const personal = trial.apprenticeTrialRecordForV5(blooded, f.id);
  assert.equal(personal.status, 'blooded'); assert.equal(personal.ceremony.witnessId, 'karhek'); assert.equal(personal.assembly, null);
  assert.equal(blooded.apprenticeMentorshipV2.activeId, null); assert.equal(dossier.apprenticeFieldDossierV3(blooded, f.id).rank, 'Blooded');
  assert.deepEqual(blooded.profile, ready.profile); assert.deepEqual(blooded.inventory, ready.inventory);
  assert.deepEqual(blooded.companionResidence, ready.companionResidence);
  assert.equal(load('app/game/systems/apprenticeDepartureV3.ts').apprenticeDepartureGateV3(blooded, f.id), null);
  const imported = saves.parseSaveImport(saves.exportSave(blooded)); assert.ok(imported.save, imported.failure);
  assert.equal(dossier.apprenticeFieldDossierV3(imported.save, f.id).rank, 'Blooded');
  assert.equal(command(blooded, { type: 'trial-recognize', id: f.id, kind: 'quiet', host: f.host, observation: f.context(blooded).observation }).ok, false);
  assert.equal(command(blooded, { type: 'enroll', id: 'apprentice-kaira', style: 'demonstrate' }).ok, true);
  const html = qa.render('app/game/ApprenticeTrialPanelV5.tsx', { save: blooded, id: f.id });
  assert.match(html, /data-apprentice-rank-v5="blooded"/); assert.doesNotMatch(html, /Il reste Unblooded/);
});

test('deferring preserves the own proof and returns both guests to their quarters', () => {
  const { f, ready } = scenario(), assembled = assemble(f, ready), deferred = ceremony(f, assembled, 'defer');
  const personal = trial.apprenticeTrialRecordForV5(deferred, f.id);
  assert.equal(personal.status, 'awaiting-ceremony'); assert.equal(personal.ceremony, null); assert.equal(personal.assembly, null);
  assert.deepEqual(personal.receipt, trial.apprenticeTrialRecordForV5(ready, f.id).receipt);
  assert.ok(residence.companionResidencePresence(deferred, f.host).every(row => !row.ceremonyActiveV5));
  assert.equal(trial.apprenticeTrialRecordForV5(ceremony(f, assemble(f, deferred)), f.id).status, 'blooded');
});

test('a later unavailable witness cannot trap the assembly or erase the personal proof', () => {
  const { f, ready } = scenario(), assembled = assemble(f, ready);
  assembled.expeditionRoster.members.find(row => row.id === 'karhek').availability = 'missing';
  assert.notEqual(trial.apprenticeTrialCeremonyReasonV5(assembled, f.id, f.host, f.context(assembled).observation), null);
  assert.equal(trial.apprenticeTrialDeferReasonV5(assembled, f.id, f.host, f.context(assembled).observation), null);
  const deferred = ceremony(f, assembled, 'defer');
  assert.equal(trial.apprenticeTrialRecordForV5(deferred, f.id).assembly, null);
  assert.deepEqual(trial.apprenticeTrialRecordForV5(deferred, f.id).receipt, trial.apprenticeTrialRecordForV5(ready, f.id).receipt);
  assert.equal(dossier.apprenticeFieldDossierV3(deferred, f.id).rank, 'Unblooded');
  assert.ok(saves.parseSaveImport(saves.exportSave(deferred)).save);
});

test('wrong station, unavailable witness, missing installation and active sortie prevent ceremony', () => {
  const { f, ready } = scenario(), assembled = assemble(f, ready);
  for (const change of [save => { save.expeditionRoster.members.find(row => row.id === 'karhek').availability = 'missing'; },
    save => { save.companionResidence.members.find(row => row.id === 'karhek').relation = 'suspended'; },
    save => { save.companionResidence.members.find(row => row.id === 'karhek').installation = null; },
    save => { save.planetArrivalRun = clone(scenario().t.before.planetArrivalRun); }]) {
    const changed = clone(assembled); change(changed);
    assert.notEqual(trial.apprenticeTrialCeremonyReasonV5(changed, f.id, f.host, f.context(changed).observation), null);
    assert.equal(command(changed, { type: 'trial-recognize', id: f.id, kind: 'quiet', host: f.host, observation: f.context(changed).observation }).ok, false);
  }
  assert.notEqual(trial.apprenticeTrialAssemblyReasonV5(ready, f.id, f.host, f.context(ready, 'wall-armory').observation), null);
  assert.equal(command(ready, { type: 'trial-recognize', id: f.id, kind: 'quiet', host: f.host, observation: f.context(ready).observation }).ok, false);
});

test('imports cross-check personal proof, expedition and frozen intention while preserving older states', () => {
  const { f, t, ready } = scenario();
  for (const change of [save => { save.companionResidence.masteryV22 = save.companionResidence.masteryV22.filter(row => row.id !== f.id); },
    save => { save.expeditionRoster.settledRunIds = []; },
    save => { save.apprenticeMentorshipV2.records.find(row => row.id === f.id).trialV5.receipt.native.intent.ownerCreatedAt = '2026-12-02T10:00:00.000Z'; }]) {
    const changed = clone(ready); change(changed); assert.equal(saves.parseSaveImport(JSON.stringify(changed)).save, null);
  }
  for (const change of [save => { delete save.apprenticeMentorshipV2; },
    save => { save.planetArrivalRun.configuration.apprenticeTrialV5.runId += '-other'; },
    save => { save.planetArrivalRun.configuration.apprenticeTrialV5.encounterRun++; }]) {
    const changed = clone(t.before); change(changed);
    assert.equal(trial.apprenticeTrialCampaignConsistencyV5(changed).allowed, false);
    assert.equal(saves.parseSaveImport(JSON.stringify(changed)).save, null);
  }
  const future = clone(ready); future.apprenticeMentorshipV2.records.find(row => row.id === f.id).trialV5.version = 2;
  assert.equal(mentor.inspectApprenticeMentorshipV2(future.apprenticeMentorshipV2, f.owner).status, 'future-version');
  assert.equal(command(future, { type: 'release', acknowledge: true }).ok, false);
  assert.equal(dossier.apprenticeFieldDossierV3(f.trained(), f.id).rank, 'Unblooded');
});

test('native proof rejects group damage, missing own finish, changed claimant and displaced checkpoint identities', () => {
  const { t } = scenario();
  for (const change of [proof => { proof.opponent.strikes = 1; }, proof => { proof.opponent.damage = proof.opponent.maxHealth * .49; },
    proof => { proof.opponent.lethalAt = null; }, proof => { proof.opponent.witnessedAt = null; },
    proof => { proof.opponent.holdSeconds = 2.9; }]) {
    const proof = clone(t.result.apprenticeTrialV5); change(proof); assert.equal(native.inspectApprenticeTrialEvidenceV5(proof), null);
  }
  const enemies = clone(t.state.enemies); enemies[0].riteClaimantV18 = 'karhek';
  assert.equal(native.apprenticeTrialEvidenceV5(t.state.insertion.apprenticeTrialV5, enemies), null);
  const journal = clone(t.state.insertion.apprenticeTrialV5); journal.nativeRunId += '-other';
  assert.equal(native.restoreApprenticeTrialNativeV5(journal, t.state.insertion, t.state.world), null);
  assert.notEqual(t.state.insertion.runId, t.runId, 'native rite id and campaign departure are distinct authorities');
});

test('same accepted actor can pursue its own capable quarry without granting an escort-wide permission', () => {
  const { t, f } = scenario(), journal = clone(t.state.insertion.apprenticeTrialV5), enemy = clone(t.enemy);
  journal.opponents[0].lethalAt = null; journal.opponents[0].witnessedAt = null;
  enemy.alive = true; enemy.health = 4.5;
  assert.equal(native.apprenticeTrialMayPursueV5(journal, f.id, enemy), true);
  assert.equal(native.apprenticeTrialMayPursueV5(journal, 'karhek', enemy), false);
  assert.equal(native.apprenticeTrialMayPursueV5(undefined, f.id, enemy), false);
  for (const patch of [{ id: 'other-prey' }, { boss: true }, { authoredActorIdV1: 'protected-actor' }, { alive: false }, { maxHealth: 99 }])
    assert.equal(native.apprenticeTrialMayPursueV5(journal, f.id, { ...enemy, ...patch }), false);
  const human = { ...enemy, kind: 'human', archetype: 'colonial-marine' };
  journal.opponents[0].kind = human.kind; journal.opponents[0].archetype = human.archetype;
  assert.equal(native.apprenticeTrialMayPursueV5(journal, f.id, { ...human, surrendered: true }), false);
  assert.equal(native.apprenticeTrialMayPursueV5(journal, f.id, { ...human, disarmed: true }), false);
});

test('the permanent rite survives real rolling-run eviction and V22 saturation', () => {
  const { f, ready } = scenario(); let save = ceremony(f, assemble(f, ready));
  const original = clone(trial.apprenticeTrialRecordForV5(save, f.id));
  for (let index = 0; index < 130; index++) {
    const runId = `trial-v5-after-recognition-${index}`, outcome = f.nativeExtraction(runId);
    const returned = f.hunt(save, f.plan, { insertionOutcome: outcome });
    const expeditionRoster = triad.settleExpeditionOutcome(save.expeditionRoster, f.owner, runId, f.plan, f.shipId, outcome);
    assert.ok(expeditionRoster); save = { ...returned.save, expeditionRoster };
  }
  assert.equal(save.expeditionRoster.settledRunIds.length, 64);
  assert.equal(save.expeditionRoster.settledRunIds.includes(original.receipt.native.intent.runId), false);
  assert.equal(save.companionResidence.masteryV22.find(row => row.id === f.id).receipts.length, 128);
  assert.deepEqual(trial.apprenticeTrialRecordForV5(save, f.id), original);
  assert.equal(trial.apprenticeTrialCampaignConsistencyV5(save).allowed, true);
  const imported = saves.parseSaveImport(saves.exportSave(save)); assert.ok(imported.save, imported.failure);
  assert.equal(dossier.apprenticeFieldDossierV3(imported.save, f.id).rank, 'Blooded');
});
