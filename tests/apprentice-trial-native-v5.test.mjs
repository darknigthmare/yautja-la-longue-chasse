import assert from 'node:assert/strict';
import test from 'node:test';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';

/** Real HuntCanvas companion movement, enemy AI, strikes, extraction and
 * campaign settlement. Scene admission removes unrelated route obstacles and
 * admits objective/trophy completion only at extraction. High-health prey
 * have an explicit player-attributed prior wound, with original max health;
 * the apprentice then earns the remaining55% through real attacks.
 * No complete authored-map traversal or manual player combat is claimed. */
const restore = apprenticeTrialBrowserGlobalsV5(); test.after(restore);
const qa = await apprenticeTrialQaV5(), { load } = qa;
const native = load('app/game/systems/apprenticeTrialNativeV5.ts');
const trial = load('app/game/systems/apprenticeTrialV5.ts');
const profiles = load('app/game/systems/apprenticeTrialProfilesV5.ts');
const saves = load('app/game/save.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');

for (const id of ['apprentice-narek', 'apprentice-kaira', 'apprentice-velka', 'apprentice-orrak', 'apprentice-mahka',
  'apprentice-selka', 'cadet-sable', 'cadet-cendre']) test(`${id}: native family gesture, own majority, witness, paired extraction and explicit rank`, () => {
  const f = apprenticeTrialFixtureV5(qa, { id }), t = f.admitted();
  const nativeMaxHealth = t.enemy.maxHealth;
  assert.ok(Math.abs(t.enemy.health - nativeMaxHealth * (t.assistedStart ? .55 : 1)) < 1e-8);
  assert.equal(t.state.insertion.apprenticeTrialV5.opponents.length, 0, 'admitted player wound does not manufacture an apprentice action');
  const ownProof = f.performNativeTrial(t), family = profiles.apprenticeTrialProfileV5(id).family;
  const row = ownProof.opponent;
  assert.equal(t.enemy.maxHealth, nativeMaxHealth, 'opponent max health is never inflated to make multiple hits easier');
  assert.ok(row.strikes >= 2); assert.ok(row.damage >= nativeMaxHealth / 2);
  assert.equal(row.enemyId, t.enemy.id); assert.equal(row.lethalAt, t.enemy.riteDefeatedAt);
  assert.equal(row.witnessedAt, row.lethalAt); assert.equal(t.enemy.riteClaimantV18, id);
  if (family === 'approach') assert.ok(row.approachDistance >= 280);
  if (family === 'hold') assert.ok(row.holdSeconds >= 3);
  if (family === 'observe') assert.ok(row.observedBeforeStrike >= 2);
  if (family === 'regroup') { assert.ok(row.regroupDistance >= 160); assert.equal(row.regrouped, true); }
  assert.equal(native.apprenticeTrialNativeReadoutV5(t.state.insertion.apprenticeTrialV5).ready, true);
  const result = f.extract(t); assert.deepEqual(result.apprenticeTrialV5.intent, ownProof.intent);
  assert.equal(result.apprenticeTrialV5.opponent.enemyId, ownProof.opponent.enemyId);
  assert.equal(result.apprenticeTrialV5.opponent.damage, ownProof.opponent.damage);
  assert.equal(result.apprenticeTrialV5.opponent.lethalAt, ownProof.opponent.lethalAt);
  assert.ok(result.apprenticeTrialV5.completedAtSeconds >= ownProof.completedAtSeconds);
  const returned = f.settle(t, result), ready = f.heal(returned.after);
  assert.equal(dossier.apprenticeFieldDossierV3(ready, id).rank, 'Unblooded');
  const assembled = f.teach(ready, { type: 'trial-assemble', id, host: f.host, observation: f.context(ready).observation });
  const blooded = f.teach(assembled, { type: 'trial-recognize', id, kind: 'quiet', host: f.host, observation: f.context(assembled).observation });
  assert.equal(trial.apprenticeTrialRecordForV5(blooded, id).status, 'blooded');
  assert.equal(dossier.apprenticeFieldDossierV3(blooded, id).rank, 'Blooded');
  const reloaded = saves.parseSaveImport(saves.exportSave(blooded)); assert.ok(reloaded.save, reloaded.failure);
  assert.deepEqual(reloaded.save.apprenticeMentorshipV2, blooded.apprenticeMentorshipV2);
  assert.deepEqual(reloaded.save.companionResidence, blooded.companionResidence);
});

test('a displaced body, suspended interval and duplicate time cannot supply approach credit', () => {
  const f = apprenticeTrialFixtureV5(qa, { id: 'apprentice-kaira' }), t = f.admitted();
  qa.canvas.commandHuntCompanion(t.state, f.id, 'hold'); t.frame();
  const journal = t.state.insertion.apprenticeTrialV5, before = journal.opponents[0].approachDistance;
  t.pupil.x += 300; t.frame();
  assert.equal(journal.opponents[0].approachDistance, before);
  const frame = { elapsed: t.state.elapsed + 10, delta: .1, player: t.state.player, enemies: t.state.enemies, world: t.state.world };
  t.pupil.x += 50; native.stepApprenticeTrialNativeV5(journal, t.state.insertion, frame);
  assert.equal(journal.opponents[0].approachDistance, before);
  t.pupil.x += 10; native.stepApprenticeTrialNativeV5(journal, t.state.insertion, frame);
  assert.equal(journal.opponents[0].approachDistance, before);
});

test('looking through a solid wall supplies no observation credit', () => {
  const f = apprenticeTrialFixtureV5(qa, { id: 'apprentice-velka' }), t = f.admitted();
  t.state.world.platforms = [{ id: 'test-opaque-wall', x: 700, y: 0, width: 80, height: t.state.world.floorY, collision: 'solid', kind: 'stone' }];
  for (let frame = 0; frame < 130; frame++) t.frame();
  const journal = t.state.insertion.apprenticeTrialV5;
  assert.equal(journal.opponents.some(row => row.observedBeforeStrike >= 2), false);
  assert.equal(native.apprenticeTrialEvidenceV5(journal, t.state.enemies), null);
});
