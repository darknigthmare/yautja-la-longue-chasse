import assert from 'node:assert/strict';
import test from 'node:test';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';
import { createLifeMemoryCasesV8, LIFE_MEMORY_MODULES_V8 } from './helpers/life-memory-v8-fixtures.mjs';

const restore = apprenticeTrialBrowserGlobalsV5(); test.after(restore);
const qa = await apprenticeTrialQaV5({ modules: LIFE_MEMORY_MODULES_V8 });
const { load } = qa, life = load('app/game/systems/lifePathsV1.ts');
const saves = load('app/game/save.ts'), residence = load('app/game/systems/companionResidence.ts');
const triad = load('app/game/systems/planetInsertion.ts'), mentor = load('app/game/systems/apprenticeMentorshipV2.ts');
const succession = load('app/game/systems/successionV6.ts');
const clone = value => JSON.parse(JSON.stringify(value));
const pupil = (save, id) => life.getLifePathViewV1(save).apprentices.find(row => row.id === id);
const render = save => qa.render('app/game/LifePathsPanelV1.tsx', {
  save, onAction() { assert.fail('rendering cannot issue a command'); }, onNavigate() {}, onClose() {},
});

// Reuse the same CPU-generated states as the browser presentation recipe.
let sample;
function recognized() {
  if (sample) return sample;
  const created = createLifeMemoryCasesV8(qa);
  sample = { ...created, f: created.fixture }; return sample;
}

test('all twenty actual preparations remain proposals, without an invented personal return', () => {
  for (const profile of load('app/game/systems/apprenticeRosterV2.ts').APPRENTICE_ROSTER_V2) {
    const f = apprenticeTrialFixtureV5(qa, { id: profile.id }), save = f.prepared(), before = JSON.stringify(save);
    const view = life.getLifePathViewV1(save), record = view.apprentices.find(row => row.id === profile.id);
    assert.equal(view.memoryWarning, null); assert.equal(record.personalRite, 'prepared');
    assert.equal(record.proof, null); assert.match(record.stage, /aucun retour personnel validé/);
    assert.equal(JSON.stringify(save), before, profile.id);
  }
});

test('the native personal return keeps Unblooded until the actual archive recognition', () => {
  const { f, returned, blooded } = recognized();
  const pending = pupil(returned, f.id), acquired = pupil(blooded, f.id);
  assert.equal(pending.personalRite, 'awaiting-ceremony'); assert.equal(pending.proof.ceremony, null);
  assert.match(pending.stage, /reconnaissance encore à accomplir/);
  assert.equal(acquired.personalRite, 'blooded'); assert.equal(acquired.proof.ceremony, 'quiet');
  assert.match(acquired.stage, /^Blooded/); assert.doesNotMatch(acquired.stage, /accord suspendu/,
    'graduating and releasing the teaching slot do not suspend an earned rite');
  assert.equal(acquired.proof.witness, 'Ka’rhek');
  assert.deepEqual(acquired.proof, { ...pending.proof, ceremony: 'quiet' });
  assert.equal(mentor.getApprenticeMentorshipViewV2(blooded).state.activeId, null);
  assert.match(render(returned), /Rang conservé : Unblooded/);
  assert.match(render(blooded), /data-personal-rite-v8="blooded"/);
  assert.doesNotMatch(render(blooded), /Rang conservé : Unblooded|Prêt pour une épreuve personnelle · rite distinct/);
});

test('the living dossier and final memorial report the same personal proof and witness', () => {
  for (const save of [recognized().returned, recognized().blooded]) {
    const view = life.getLifePathViewV1(save), memory = succession.successionReadoutV6(save);
    assert.deepEqual(view.apprentices, memory.apprentices);
    assert.match(render(save), /data-life-apprentice-proof-v8/);
    assert.match(render(save), /retour personnel enregistré le 2026-/);
    assert.match(render(save), /témoin : Ka’rhek/);
  }
  for (const sample of recognized().cases) {
    const view = life.getLifePathViewV1(sample.save), read = view.apprentices.find(row => row.id === sample.expected.apprenticeId);
    assert.equal(read.personalRite, sample.expected.personalRite, sample.id);
    assert.equal(read.proof?.witness ?? null, sample.expected.witness, sample.id);
    assert.equal(read.availability, sample.expected.availability, sample.id);
    assert.equal(Boolean(view.memoryWarning), sample.expected.warning, sample.id);
    assert.deepEqual(succession.successionReadoutV6(sample.save).apprentices, view.apprentices);
  }
});

test('current injury, disappearance or suspended agreement never removes the past rite', () => {
  const { f, blooded } = recognized(), proof = pupil(blooded, f.id).proof;
  // These are admitted valid availability states, not claimed field deaths.
  for (const [availability, label] of [['ready', /Disponible/], ['recovering', /Soins/], ['missing', /Disparu/]]) {
    const changed = clone(blooded);
    changed.expeditionRoster.members.find(row => row.id === f.id).availability = availability;
    assert.equal(triad.inspectExpeditionRoster(changed.expeditionRoster, changed.createdAt).status, 'valid');
    const read = pupil(changed, f.id);
    assert.equal(read.personalRite, 'blooded'); assert.deepEqual(read.proof, proof); assert.match(read.availability, label);
  }
  const changed = clone(blooded); changed.companionResidence.members.find(row => row.id === f.id).relation = 'suspended';
  assert.equal(residence.inspectCompanionResidence(changed.companionResidence, changed.createdAt).status, 'valid');
  assert.equal(pupil(changed, f.id).personalRite, 'blooded'); assert.match(pupil(changed, f.id).availability, /Accord suspendu/);
});

test('a later native lava casualty stays dead beside its earned rite after export and import', () => {
  const { f, blooded, deceased } = recognized();
  const read = pupil(deceased, f.id);
  assert.equal(read.personalRite, 'blooded'); assert.equal(read.availability, 'Mort consignée');
  assert.deepEqual(read.proof, pupil(blooded, f.id).proof);
  const receipt = deceased.expeditionRoster.members.find(row => row.id === f.id).deathV4;
  const world = load('app/game/systems/worldBlueprints.ts').worldBlueprintFor(receipt.missionId);
  assert.equal(world.hazards.find(row => row.id === receipt.hazardId)?.kind, 'lava');
  assert.equal(receipt.exposureSeconds, 12); assert.equal(receipt.cause, 'lava-exposure');
  const html = render(deceased);
  assert.match(html, /Mort consignée/); assert.match(html, /Blooded · reconnaissance personnelle confirmée/);
  assert.doesNotMatch(html, /Ceux que vous formez/);
});

test('old cadet histories and old saves keep their earlier teaching without a fabricated V5 rite', () => {
  for (const id of ['cadet-sable', 'cadet-cendre']) {
    const f = apprenticeTrialFixtureV5(qa, { id }), trained = f.trained();
    assert.equal(trained.apprenticeMentorshipV2.records.find(row => row.id === id).trialV5, undefined);
    const before = pupil(trained, id); assert.equal(before.personalRite, 'none'); assert.equal(before.proof, null);
    assert.ok(before.priorCourse); assert.match(before.priorCourse.stage, /Apprentissage consenti/);
    const legacy = { ...trained }; delete legacy.apprenticeMentorshipV2;
    const retained = pupil(legacy, id);
    assert.equal(retained.stage, before.priorCourse.stage); assert.equal(retained.trust, before.priorCourse.trust);
    assert.equal(retained.personalRite, 'none'); assert.equal(retained.proof, null);
    const imported = saves.parseSaveImport(saves.exportSave(legacy)); assert.ok(imported.save, imported.failure);
    assert.deepEqual(pupil(imported.save, id), retained);
  }
});

test('unreadable, foreign and future registers explain missing facts without a false live status', () => {
  const { f, blooded } = recognized();
  for (const field of ['apprenticeMentorshipV2', 'companionResidence', 'expeditionRoster']) {
    for (const mutation of [record => { record.version = 999; }, record => { record.ownerCreatedAt = 'foreign-campaign'; }]) {
      const changed = clone(blooded); mutation(changed[field]); const before = JSON.stringify(changed);
      const view = life.getLifePathViewV1(changed);
      assert.ok(view.memoryWarning, field); assert.equal(JSON.stringify(changed), before);
      const memorial = succession.successionReadoutV6(changed);
      assert.deepEqual(memorial.apprentices, view.apprentices); assert.equal(memorial.memoryWarning, view.memoryWarning);
      assert.match(render(changed), /data-life-memory-warning-v8/);
      if (field === 'expeditionRoster') {
        const read = pupil(changed, f.id);
        assert.equal(read.personalRite, 'blooded'); assert.equal(read.availability, 'État du compagnon à vérifier');
      }
      if (field === 'apprenticeMentorshipV2') assert.equal(pupil(changed, f.id), undefined,
        'the unrecognized mentorship archive cannot invent a known apprentice');
    }
  }
  const inventedRite = clone(blooded);
  inventedRite.apprenticeMentorshipV2.records.find(row => row.id === f.id).trialV5.receipt = null;
  assert.equal(mentor.inspectApprenticeMentorshipV2(inventedRite.apprenticeMentorshipV2, f.owner).status, 'invalid-save');
  assert.ok(life.getLifePathViewV1(inventedRite).memoryWarning);
  assert.equal(pupil(inventedRite, f.id), undefined, 'an orphan Blooded label supplies neither proof nor recognition');
});

test('inspection neither advances the world nor aliases a proof into the save', () => {
  const { f, blooded } = recognized(), before = JSON.stringify(blooded);
  const read = pupil(blooded, f.id); read.proof.witness = 'changed readout only';
  const reread = pupil(blooded, f.id);
  assert.equal(reread.proof.witness, 'Ka’rhek'); assert.equal(JSON.stringify(blooded), before);
  const imported = saves.parseSaveImport(saves.exportSave(blooded)); assert.ok(imported.save, imported.failure);
  assert.deepEqual(life.getLifePathViewV1(imported.save).apprentices, life.getLifePathViewV1(blooded).apprentices);
  assert.deepEqual(imported.save.spaceRoutesV159, blooded.spaceRoutesV159);
  assert.equal(imported.save.profile.rankId, blooded.profile.rankId);
});
