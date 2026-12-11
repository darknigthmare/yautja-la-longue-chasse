import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apprenticeTrialQaV5, apprenticeTrialFixtureV5, apprenticeTrialBrowserGlobalsV5 } from './helpers/apprentice-trial-v5-fixture.mjs';
import { apprenticeTwentyFixtureV7, APPRENTICE_SPAWN_SEED_V7, withApprenticeSpawnSeedV7 } from './helpers/apprentice-twenty-v7.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sourceFiles = ['tests/apprentice-twenty-v7.test.mjs', 'tests/helpers/apprentice-twenty-v7.mjs',
  'tests/helpers/apprentice-trial-v5-fixture.mjs', 'tests/helpers/apprentice-native-v3.mjs',
  'tests/fixtures/apprentice-native-v3/campaign.mjs',
  'app/game/HuntCanvas.tsx', 'app/game/systems/huntInsertion.ts',
  'app/game/systems/apprenticeTrialNativeV5.ts', 'app/game/systems/apprenticeTrialV5.ts',
  'app/game/systems/apprenticeTrialProfilesV5.ts', 'app/game/systems/apprenticeRosterV2.ts',
  'app/game/systems/companionCloseCombatV27.ts', 'app/game/systems/huntTacticalOrdersV25.ts',
  'app/game/systems/companionResidence.ts', 'app/game/save.ts'];
const fingerprintSources = async () => Object.fromEntries(await Promise.all(sourceFiles.map(async file =>
  [file, createHash('sha256').update(await readFile(resolve(root, file))).digest('hex')])));
const sourceHashes = await fingerprintSources();
const restore = apprenticeTrialBrowserGlobalsV5();
const qa = await apprenticeTrialQaV5(), { load } = qa;
const roster = load('app/game/systems/apprenticeRosterV2.ts').APPRENTICE_ROSTER_V2;
const native = load('app/game/systems/apprenticeTrialNativeV5.ts');
const trial = load('app/game/systems/apprenticeTrialV5.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');
const saves = load('app/game/save.ts');
const outcomes = [], initialFailures = [];

test.after(async () => {
  restore();
  const afterSources = await fingerprintSources();
  const changedSources = sourceFiles.filter(file => sourceHashes[file] !== afterSources[file]);
  if (!process.env.APPRENTICE_TWENTY_QA_REPORT) {
    assert.deepEqual(changedSources, [], 'qualification sources must not change during the run');
    return;
  }
  const output = resolve(process.env.APPRENTICE_TWENTY_QA_REPORT);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify({ version: 1, passedProfiles: outcomes.length,
    requiredProfiles: roster.length, status: outcomes.length === roster.length && !changedSources.length ? 'passed' : 'incomplete',
    nativeSpawnSeed: APPRENTICE_SPAWN_SEED_V7,
    scope: 'CPU HuntCanvas: admitted native fights, real paired extraction, campaign recognition and save round-trip. No full authored-map traversal or browser rendering.',
    admissions: ['V5 formation, recruitment and lesson fixture retained', 'Existing clear arena and spawn positions admitted once',
      'Original native opponent and maximum health retained', '45 percent player-attributed prior wound only when the V5 helper already requires it',
      'Mission objectives and Apex trophy admitted at the extraction boundary', 'No assignment of health, position, AI, statistics or trial counters during the control plans'],
    initialFailures, outcomes, sources: sourceHashes, changedSources }, null, 2) + '\n');
  assert.deepEqual(changedSources, [], 'qualification sources must not change during the run');
});

for (const id of ['apprentice-korr', 'apprentice-rhaak']) test(`${id}: preserve the failed uniform V5 control plan as a bounded diagnostic`, () => withApprenticeSpawnSeedV7(() => {
  const f = apprenticeTrialFixtureV5(qa, { id }), t = f.admitted();
  assert.throws(() => f.performNativeTrial(t), /native (regroup|approach) engagement failed/);
  const readout = native.apprenticeTrialNativeReadoutV5(t.state.insertion.apprenticeTrialV5);
  assert.equal(readout.ready, false);
  initialFailures.push({ id, elapsed: t.state.elapsed, readout,
    apprentice: { x: t.pupil.x, health: t.pupil.health, status: t.pupil.status },
    mentor: { x: t.state.player.x, health: t.state.player.health, medicomps: t.state.player.medicomps },
    opponent: { id: t.enemy.id, archetype: t.enemy.archetype, health: t.enemy.health, maxHealth: t.enemy.maxHealth },
    conclusion: id === 'apprentice-korr' ? 'The uniform mentor placement keeps the ranged opponent outside the first engagement. No engine defect is inferred.'
      : 'The uniform plan consumes all three companion treatments before the same strong opponent is defeated. No stat increase is inferred.' });
}));

for (const profile of roster) test(`${profile.id}: personal native proof, living witness, recognition and persistent Blooded memory`, () => withApprenticeSpawnSeedV7(() => {
  const f = apprenticeTwentyFixtureV7(qa, profile.id), t = f.admitted();
  const maxHealth = t.enemy.maxHealth, initialHealth = t.enemy.health;
  const proof = f.perform(t), combatElapsed = t.state.elapsed;
  assert.equal(t.enemy.maxHealth, maxHealth);
  assert.ok(proof.opponent.strikes >= 2);
  assert.ok(proof.opponent.damage >= maxHealth / 2);
  assert.ok(proof.opponent.damage <= initialHealth + 1e-8, 'damage attributed to the apprentice never includes the admitted prior wound');
  assert.equal(proof.opponent.lethalAt, t.enemy.riteDefeatedAt);
  assert.equal(proof.opponent.witnessedAt, proof.opponent.lethalAt);
  assert.equal(t.enemy.riteClaimantV18, profile.id);
  assert.ok(t.pupil.health > 0 && t.witness.health > 0 && t.state.player.health > 0);
  const result = f.extract(t), returned = f.settle(t, result), healed = f.heal(returned.after);
  assert.equal(dossier.apprenticeFieldDossierV3(healed, profile.id).rank, 'Unblooded');
  const assembled = f.teach(healed, { type: 'trial-assemble', id: profile.id, host: f.host, observation: f.context(healed).observation });
  const blooded = f.teach(assembled, { type: 'trial-recognize', id: profile.id, kind: 'quiet', host: f.host, observation: f.context(assembled).observation });
  assert.equal(trial.apprenticeTrialRecordForV5(blooded, profile.id).status, 'blooded');
  assert.equal(dossier.apprenticeFieldDossierV3(blooded, profile.id).rank, 'Blooded');
  const parsed = saves.parseSaveImport(saves.exportSave(blooded));
  assert.ok(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.apprenticeMentorshipV2, blooded.apprenticeMentorshipV2);
  assert.deepEqual(parsed.save.companionResidence, blooded.companionResidence);
  if (profile.id === 'apprentice-korr') assert.ok(proof.opponent.regroupDistance >= 160 && proof.opponent.regrouped);
  if (profile.id === 'apprentice-rhaak') {
    assert.ok(f.trace.some(row => row.command === 'mentor-retreat-for-treatment'));
    assert.ok(f.trace.some(row => row.command === 'mentor-medicomp' && row.phase !== null));
    assert.equal(t.state.player.medicomps, 0, 'the scenario consumes the three original charges, without refill');
  }
  outcomes.push({ id: profile.id, family: f.family, combatElapsed, totalElapsed: t.state.elapsed,
    opponent: { id: t.enemy.id, archetype: t.enemy.archetype, maxHealth, initialHealth },
    alliedDamageAfterAdmission: Math.max(0, initialHealth - proof.opponent.damage),
    proof: proof.opponent, survivors: { apprenticeHealth: t.pupil.health, witnessHealth: t.witness.health,
      mentorHealth: t.state.player.health, medicomps: t.state.player.medicomps },
    extracted: result.insertionOutcome.extracted, blooded: true, saveRoundTrip: true, controlTrace: f.trace });
}));
