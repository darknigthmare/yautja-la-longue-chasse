// Bible order of the rites (BIBLE_DE_CAMPAGNE.md, « Campagne révisée lore 1:1 », L-02/L-03;
// user decision of 5 December 2026): cohort without rank → thresholds → trio preparation →
// Quatza-Rij in trio → mask ceremony (Young Blood) → temple → Blooded.
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { cohortCampaignRoute } from './helpers/solo-v68-played-route.mjs';
import { thresholdsCampaignRoute } from './helpers/solo-v69-played-route.mjs';
import { templeCampaignRoute } from './helpers/solo-v70-played-route.mjs';
import { formationCampaignRoute } from './helpers/solo-v90-played-route.mjs';
import { playQuatzaHunt } from './helpers/quatza-triage-route.mjs';

const qa = homeworldSceneSsrV78();
const engine = qa.load('app/game/systems/quatzaRij.ts');
const ceremony = qa.load('app/game/systems/quatzaMaskCeremonyL03.ts');
const chronicles = qa.load('app/game/systems/clanChronicle.ts');
const temple = qa.load('app/game/systems/campaignSoloV70.ts');
const saves = qa.load('app/game/save.ts');

function commit(save, command) {
  const result = engine.commitQuatzaRij(save, command);
  assert(result.ok, result.message);
  return { ...save, quatzaRij: result.state };
}
function roundTrip(save, stage) {
  const loaded = saves.parseSaveImport(saves.exportSave(save));
  assert(loaded.save, stage + ': ' + loaded.failure);
  return loaded.save;
}
/** Walks the hall one step at a time and performs each gesture at its post. */
function ceremonyGestures() {
  const gestures = [];
  let state = ceremony.createQuatzaMaskCeremonyState();
  for (let next = ceremony.nextQuatzaMaskCeremonyAction(state); next; next = ceremony.nextQuatzaMaskCeremonyAction(state)) {
    for (let guard = 0; !ceremony.quatzaMaskCeremonyActionInReach(state); guard++) {
      assert(guard < 60, 'post out of reach');
      const gesture = { type: 'walk', direction: 1 };
      state = ceremony.stepQuatzaMaskCeremony(state, gesture); gestures.push(gesture);
    }
    const gesture = { type: 'act', action: next };
    state = ceremony.stepQuatzaMaskCeremony(state, gesture); assert(state); gestures.push(gesture);
  }
  return gestures;
}

let cached;
/** Bible-order journey played to the witnessed trio return (both presentations). */
function presentedTrio() {
  if (cached) return structuredClone(cached);
  const cohort = cohortCampaignRoute({ riteOrder: 'bible' }).save;
  const thresholds = thresholdsCampaignRoute({ origin: cohort }).save;
  const formation = formationCampaignRoute({ origin: thresholds }).save;
  assert.equal(formation.soloV90.status, 'completed');
  assert.equal(formation.soloV70 ?? null, null, 'the trio preparation precedes the temple');
  assert.equal(chronicles.getChronicleRank(formation.prologue.chronicle), 'unblooded');
  assert.equal(engine.canEnterQuatza(formation, 'triad'), true);
  assert.equal(temple.canStartSoloV70(formation), false, 'the temple waits for the Quatza-Rij');
  let save = commit(roundTrip(formation, 'formation'), { type: 'begin', mode: 'triad', expectedAttempts: 0 });
  const played = playQuatzaHunt(engine, 'triad');
  played.prepare(); played.fight(); played.gatherAndReturn();
  for (let offset = 0; offset < played.input.length; offset += 64) {
    save = commit(save, { type: 'advance', mode: 'triad', expectedAttempts: 1, expectedTick: offset, input: played.input.slice(offset, offset + 64) });
  }
  assert.equal(ceremony.quatzaMaskCeremonyReadyL03(save), false, 'the witness must hear the return first');
  for (const [index, subject] of ['companions', 'trophy'].entries()) {
    save = commit(save, { type: 'present-return', mode: 'triad', expectedAttempts: 1, expectedPresentations: index, subject });
  }
  cached = roundTrip(save, 'presented trio');
  return structuredClone(cached);
}

test('Bible order: the Unblooded trio kills the Quatza-Rij before the temple, then the mask ceremony grants Young Blood', () => {
  // Arrange
  const save = presentedTrio();
  assert.equal(chronicles.getChronicleRank(save.prologue.chronicle), 'unblooded');
  assert.equal(ceremony.quatzaMaskCeremonyReadyL03(save), true);
  // Act
  const outcome = ceremony.completeQuatzaMaskCeremonyL03(save, ceremonyGestures());
  // Assert
  assert(outcome.ok, outcome.message);
  const named = roundTrip({ ...save, prologue: outcome.prologue }, 'mask ceremony');
  assert.equal(chronicles.getChronicleRank(named.prologue.chronicle), 'young-blood');
  assert.deepEqual(named.prologue.chronicle.rites.map(rite => rite.id), ['nursery-recognition', 'quatza-rij-mask-ceremony']);
  assert(named.prologue.chronicle.evidence.some(proof => proof.id === 'quatza-rij-triad-hunt'));
  assert.equal(ceremony.quatzaMaskCeremonyHeldL03(named), true);
  assert.equal(ceremony.quatzaMaskCeremonyReadyL03(named), false, 'the ceremony is held once');
  assert.equal(engine.canEnterQuatza(named, 'triad'), false);
  assert.equal(temple.canStartSoloV70(named), true, 'the pyramid follows the Quatza-Rij');
  assert.deepEqual(named.profile, save.profile);
  assert.deepEqual(named.inventory, save.inventory);
});

test('Bible order: the fifteen-room Temple reports to the city and only opens the Blooded trial', () => {
  const witnessed = presentedTrio();
  const outcome = ceremony.completeQuatzaMaskCeremonyL03(witnessed, ceremonyGestures());
  assert(outcome.ok, outcome.message);
  const named = roundTrip({
    ...witnessed, prologue: { ...outcome.prologue, templeTriadFirstM017: true },
  }, 'mask and prepared triad');
  const rite = qa.load('app/game/systems/bloodedTempleV174.ts');
  assert.equal(rite.templeAvailableV174(named), false);

  const run = templeCampaignRoute({ origin: named, restoreEvery: 53 });
  const pending = run.commits.find(commit => commit.state.phase === 'recognition').after;
  assert(pending.soloV70.checkpoint.depthsM017.huntThreshold);
  assert.equal(rite.templeAvailableV174(roundTrip(pending, 'pending attestation')), false);

  const reported = roundTrip(run.save, 'opening attested');
  assert.equal(reported.soloV70.receipts.length, 15);
  assert.equal(reported.soloV70.checkpoint.visited.filter(Boolean).length, 15);
  assert.deepEqual(reported.soloV90, named.soloV90);
  assert.deepEqual(reported.quatzaRij, named.quatzaRij);
  assert.deepEqual(reported.prologue.chronicle, named.prologue.chronicle);
  assert.equal(chronicles.getChronicleRank(reported.prologue.chronicle), 'young-blood');
  assert.equal(engine.canEnterQuatza(reported, 'triad'), false);
  assert.equal(rite.templeAvailableV174(reported), true);
  assert.equal(reported.bloodedTempleV174 ?? null, null);

  const scene = qa.render('app/game/FirstHuntSoloV70.tsx', {
    checkpoint: reported.soloV70.checkpoint, bindings: reported.settings.controlBindings, continueTriad: false,
  });
  assert.match(scene, /Revenir dans la cité/);
  assert.match(scene, /dossier de campagne/);
  assert.doesNotMatch(scene, /Quatza-Rij|Reprendre l’exercice de triade/);
});

test('the mask ceremony refuses skipped, reordered or out-of-reach gestures and grants nothing on failure', () => {
  const save = presentedTrio();
  const full = ceremonyGestures();
  const acts = full.filter(gesture => gesture.type === 'act');
  for (const gestures of [[], full.slice(0, -1), [...full.slice(0, -1), acts[0]], acts,
    full.filter(gesture => !(gesture.type === 'act' && gesture.action === 'hear-naming'))]) {
    const outcome = ceremony.completeQuatzaMaskCeremonyL03(save, gestures);
    assert.equal(outcome.ok, false);
  }
  assert.equal(ceremony.stepQuatzaMaskCeremony(ceremony.createQuatzaMaskCeremonyState(), { type: 'act', action: 'receive-circles' }), null);
  // A forged rite without the witnessed return is not a valid save.
  const forged = structuredClone(save);
  delete forged.quatzaRij.expeditions.triad.presentations;
  assert.equal(ceremony.completeQuatzaMaskCeremonyL03(forged, full).ok, false);
  const imported = structuredClone(save);
  const outcome = ceremony.completeQuatzaMaskCeremonyL03(save, full);
  imported.prologue = outcome.prologue;
  delete imported.quatzaRij.expeditions.triad.presentations;
  assert.equal(saves.parseSaveImport(JSON.stringify(imported)).failure, 'invalid-save');
});

test('a legacy-order save keeps its Young Blood and never receives the ceremony', () => {
  const legacy = cohortCampaignRoute().save;
  assert.equal(chronicles.chronicleUsesLegacyRiteOrder(legacy.prologue.chronicle), true);
  assert.equal(chronicles.getChronicleRank(legacy.prologue.chronicle), 'young-blood');
  assert.equal(ceremony.quatzaMaskCeremonyReadyL03(legacy), false);
  assert(roundTrip(legacy, 'legacy cohort'));
});
