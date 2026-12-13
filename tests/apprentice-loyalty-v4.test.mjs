import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { apprenticeLoyaltyFixtureV4, apprenticeLoyaltyStorageV4 } from './fixtures/apprentice-loyalty-v4/campaign.mjs';
import { EXPECTED_NATIVE_APPRENTICE_IDS_V3 } from './fixtures/apprentice-native-v3/identities.mjs';

const qa = await nativeApprenticeQaV3({ modules: [
  'app/game/systems/apprenticeFieldLoyaltyV4.ts', 'app/game/systems/companionLoyaltyContractsV1.ts',
  'app/game/systems/companionLoyaltyMasteryBridgeV26.ts', 'app/game/CompanionResidencePanel.tsx',
] });
const { load } = qa, saves = load('app/game/save.ts');
const loyalty = load('app/game/systems/companionLoyaltyContractsV1.ts');
const residence = load('app/game/systems/companionResidence.ts');
const roster = load('app/game/systems/apprenticeRosterV2.ts');
const native = load('app/game/systems/apprenticeNativeV3.ts');
const triad = load('app/game/systems/planetInsertion.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');
const bridge = load('app/game/systems/companionLoyaltyMasteryBridgeV26.ts');
const { MISSION_BY_ID } = load('app/game/data.ts');
const clone = value => JSON.parse(JSON.stringify(value));

test('all twenty individuals expose an actual field story while the thirty-three existing arcs remain', () => {
  assert.equal(loyalty.COMPANION_LOYALTY_CONTRACTS_V1.length, 51);
  assert.equal(loyalty.COMPANION_LOYALTY_CAPACITY_V1, 51);
  assert.equal(loyalty.COMPANION_LOYALTY_CONTRACTS_V1.filter(arc => !native.isNativeApprenticeV3(arc.id)).length, 33);
  const created = load('app/game/systems/apprenticeFieldLoyaltyV4.ts').APPRENTICE_LOYALTY_CONTRACTS_V4;
  assert.deepEqual(created.map(arc => arc.id).sort(), [...EXPECTED_NATIVE_APPRENTICE_IDS_V3].sort());
  assert.equal(new Set(loyalty.COMPANION_LOYALTY_CONTRACTS_V1.flatMap(arc => arc.chapters.map(chapter => chapter.questId))).size, 306);
  for (const profile of roster.APPRENTICE_ROSTER_V2) {
    const view = dossier.apprenticeFieldDossierV3(saves.defaultSave(), profile.id);
    assert.ok(view, profile.id); assert.equal(view.id, profile.id);
    assert.equal(view.loyaltyContract.chapters.length, 6);
    assert.equal(view.receipts.length, 0, 'catalogue presence invents no field participation');
    for (const chapter of view.loyaltyContract.chapters) assert.ok(MISSION_BY_ID[chapter.missionId], chapter.questId);
  }
});

for (const id of EXPECTED_NATIVE_APPRENTICE_IDS_V3) test(`${id}: six admitted new extractions and six personal archive decisions survive save/export/import`, () => {
  const f = apprenticeLoyaltyFixtureV4(load, { id });
  let save = f.begun();
  assert.equal(f.arc(save).receipts.length, 0, 'earlier mentor and recruitment hunts are not retroactive loyalty');
  assert.equal(f.arc(save).chapterIndex, 0);
  for (const [index, chapter] of f.contract.chapters.entries()) {
    assert.equal(f.command(save, { type: 'loyalty-respond', choiceId: 'respect' }).accepted, false, 'no debrief before a return');
    const played = f.fieldHunt(save, chapter); save = played.save;
    assert.equal(f.arc(save).status, 'awaiting-debrief');
    assert.equal(f.arc(save).receipts.length, index + 1);
    assert.equal(f.arc(save).receipts[index].missionId, chapter.missionId);
    assert.ok(played.outcome.extracted.includes(id), 'native boarding boundary extracts this individual');
    assert.ok(save.companionResidence.masteryV22.find(record => record.id === id).receipts.some(row => row.runId === played.outcome.runId));
    const duplicate = residence.settleCompanionResidenceMission(played.before, save, played.result, played.session);
    assert.equal(duplicate.accepted, true);
    assert.deepEqual(duplicate.state, save.companionResidence, 'settlement is idempotent');
    const refusal = chapter.choiceOptions.find(choice => !choice.accepted);
    if (refusal) {
      const refused = f.command(save, { type: 'loyalty-respond', choiceId: refusal.id });
      assert.equal(refused.accepted, false); assert.equal(refused.changed, false);
      assert.match(refused.message, new RegExp(f.profile.name));
      assert.equal(f.arc(save).status, 'awaiting-debrief');
    }
    assert.equal(f.command(save, { type: 'loyalty-respond', choiceId: chapter.choiceOptions[0].id }, 'training-arena').accepted, false);
    const xpBefore = loyalty.loyaltyExperienceV1(f.arc(save));
    save = f.perform(save, { type: 'loyalty-respond', id, choiceId: chapter.choiceOptions[0].id });
    assert.equal(f.arc(save).chapterIndex, index + 1);
    assert.equal(loyalty.loyaltyExperienceV1(f.arc(save)), xpBefore, 'conversation does not duplicate hunt XP');
    const imported = saves.parseSaveImport(saves.exportSave(save)); assert.ok(imported.save, imported.failure);
    save = imported.save;
    assert.equal(f.arc(save).chapterIndex, index + 1);
    assert.equal(f.arc(save).receipts.length, index + 1);
  }
  assert.equal(f.arc(save).status, 'pledged');
  assert.equal(save.profile.rankId, 'blooded', 'the player rank is unchanged by a loyalty ending');
  assert.equal(bridge.loyaltyMasteryReadoutV26(f.arc(save)).confirmedChapters, 6);
  assert.equal(f.command(save, { type: 'begin-loyalty' }).changed, false, 'reopening never duplicates the story');
});

test('a different route, solo win, weak score, insufficient observations or missing living return cannot complete Kaïra’s chapter', () => {
  const f = apprenticeLoyaltyFixtureV4(load), base = f.begun(), chapter = f.contract.chapters[0];
  const cases = [
    { missionId: 'jungle-vey' },
    { plan: { version: 1, method: 'ship', team: 'solo' } },
    { result: { score: chapter.requiredScore - 1 } },
    { result: { scans: chapter.requiredScans - 1 } },
    { leftBehind: f.id },
    { sessionRunId: 'another-run-with-the-same-map' },
    { result: { outcome: 'failed' } },
  ];
  for (const options of cases) {
    const after = f.fieldHunt(base, chapter, options).save;
    assert.equal(f.arc(after).status, 'active', JSON.stringify(options));
    assert.equal(f.arc(after).receipts.length, 0);
  }
  const old = f.fieldHunt(f.ready(), chapter);
  const started = f.perform(old.save, { type: 'begin-loyalty', id: f.id });
  assert.equal(f.arc(started).receipts.length, 0);
  const replay = residence.settleCompanionResidenceMission(started, started, old.result, old.session);
  assert.equal(replay.state.loyalty[0].receipts.length, 0, 'a hunt completed before acceptance is not replayed into the story');
});

test('a personal agreement, living availability and the actual archive station are required', () => {
  const f = apprenticeLoyaltyFixtureV4(load), base = f.begun(), pending = f.fieldHunt(base).save;
  const released = f.teach(pending, { type: 'release', acknowledge: true });
  assert.equal(f.command(released, { type: 'loyalty-respond', choiceId: 'respect' }).accepted, false);
  for (const availability of ['recovering', 'missing']) {
    const altered = { ...pending, expeditionRoster: { ...pending.expeditionRoster,
      members: pending.expeditionRoster.members.map(row => row.id === f.id ? { ...row, availability } : row) } };
    assert.equal(f.command(altered, { type: 'loyalty-respond', choiceId: 'respect' }).accepted, false);
  }
  assert.equal(f.command(pending, { type: 'loyalty-respond', choiceId: 'respect' }, 'clan-archives', { active: false }).accepted, false);
  const wrongRevision = residence.actCompanionResidence({ type: 'loyalty-respond', id: f.id, choiceId: 'respect',
    ownerCreatedAt: f.owner, expectedRevision: pending.companionResidence.revision - 1 }, f.context(pending));
  assert.equal(wrongRevision.accepted, false);
  assert.equal(f.arc(pending).chapterIndex, 0);
});

test('choosing an independent route retains all six returns and prevents later triad deployment', () => {
  const f = apprenticeLoyaltyFixtureV4(load, { id: 'apprentice-velka' });
  let save = f.begun();
  for (const chapter of f.contract.chapters) {
    save = f.fieldHunt(save, chapter).save;
    save = f.perform(save, { type: 'loyalty-respond', id: f.id,
      choiceId: chapter.chapter === 6 ? 'independent' : 'respect' });
  }
  const imported = saves.parseSaveImport(saves.exportSave(save)); assert.ok(imported.save);
  assert.equal(f.arc(imported.save).status, 'independent');
  assert.equal(f.arc(imported.save).receipts.length, 6);
  const view = dossier.apprenticeFieldDossierV3(imported.save, f.id);
  assert.equal(view.availability, 'ready', 'medical availability stays separate from a free choice to leave');
  assert.match(view.gate, /hors de la triade/);
  const binding = residence.bindCompanionResidenceMission(imported.save, { ownerCreatedAt: f.owner,
    missionId: f.profile.missionId, encounterRun: imported.save.missionProgress[f.profile.missionId].attempts,
    shipId: f.shipId, insertion: f.plan });
  assert.equal(binding.accepted, false);
  assert.equal(bridge.loyaltyMasteryReadoutV26(f.arc(imported.save)).damageCandidate, 0);
});

test('a refused disk write leaves the visible pending conversation and its saved receipts unchanged', () => {
  const f = apprenticeLoyaltyFixtureV4(load), pending = f.fieldHunt(f.begun()).save;
  const disk = apprenticeLoyaltyStorageV4();
  const first = saves.writeSaveWithStatus(pending, disk); assert.equal(first.persisted, true, first.failure);
  const before = disk.data.get(saves.SAVE_STORAGE_KEY), stateBefore = clone(pending.companionResidence);
  const candidate = f.perform(pending, { type: 'loyalty-respond', id: f.id, choiceId: 'respect' });
  disk.fail = true;
  const denied = saves.writeSaveWithStatus(candidate, disk); assert.equal(denied.persisted, false);
  assert.equal(disk.data.get(saves.SAVE_STORAGE_KEY), before);
  assert.deepEqual(pending.companionResidence, stateBefore, 'reducer candidate did not mutate the visible save');
  const restored = saves.parseSaveImport(before); assert.ok(restored.save);
  assert.equal(f.arc(restored.save).status, 'awaiting-debrief'); assert.equal(f.arc(restored.save).chapterIndex, 0);
  disk.fail = false;
  const retry = saves.writeSaveWithStatus(candidate, disk); assert.equal(retry.persisted, true, retry.failure);
  assert.equal(f.arc(retry.save).chapterIndex, 1);
});

test('death preserves prior conversations, blocks further agreement and exposes a memorial without a successor', () => {
  const f = apprenticeLoyaltyFixtureV4(load, { id: 'apprentice-narek' }), pending = f.fieldHunt(f.begun()).save;
  const receipt = { version: 1, memberId: f.id, runId: 'loyalty-memorial-fixture', missionId: 'volcano-bad-blood',
    encounterRun: pending.missionProgress['volcano-bad-blood'].attempts, cause: 'lava-exposure',
    hazardId: 'lava-fixture', exposureSeconds: 12, atSeconds: 18, x: 300, y: 200 };
  // The actual continuous-lava producer and durable campaign transaction have
  // their own V4 native/campaign suites. This test begins with their receipt.
  const expeditionRoster = triad.recordExpeditionDeathsV4(pending.expeditionRoster, f.owner, receipt.runId, f.plan, f.shipId, [receipt]);
  assert.ok(expeditionRoster);
  const dead = { ...pending, expeditionRoster };
  const view = dossier.apprenticeFieldDossierV3(dead, f.id);
  assert.equal(view.availability, 'dead'); assert.equal(view.death.memberId, f.id);
  assert.equal(f.command(dead, { type: 'loyalty-respond', choiceId: 'respect' }).accepted, false);
  assert.deepEqual(view.loyalty, f.arc(pending));
  assert.equal(dead.expeditionRoster.members.length, pending.expeditionRoster.members.length);
  const html = qa.render('app/game/ApprenticeMentorshipPanelV2.tsx', { save: dead, onAction: () => false,
    onPrepareHunt: () => true, onOpenCompanions: () => {} });
  assert.match(html, /data-apprentice-memorial="apprentice-narek"/);
  assert.match(html, /L’histoire s’arrête aux retours réellement vécus/);
});

test('future and damaged residence histories are read-only and never replaced by a fresh arc', () => {
  const f = apprenticeLoyaltyFixtureV4(load), base = f.begun();
  for (const broken of [{ ...base.companionResidence, version: 999 },
    { ...base.companionResidence, loyalty: [{ ...f.arc(base), chapterIndex: 5 }] }]) {
    const save = { ...base, companionResidence: broken };
    assert.equal(f.command(save, { type: 'begin-loyalty' }).accepted, false);
    assert.equal(dossier.apprenticeFieldDossierV3(save, f.id).protected, true);
    assert.deepEqual(save.companionResidence, broken);
  }
});
