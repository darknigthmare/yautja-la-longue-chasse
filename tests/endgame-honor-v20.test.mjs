import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves, endgame, campaign, memory, succession, endgameHonorFixtureV20, endgameActV20 } from "./helpers/endgame-honor-fixture-v20.mjs";

const stages = endgameHonorFixtureV20();
const withHonor = (save, honor) => ({ ...structuredClone(save), profile: { ...save.profile, honor } });
function roundTrip(save) {
  const parsed = saves.parseSaveImport(saves.exportSave(save));
  assert.equal(parsed.failure, null);
  assert.deepEqual(parsed.save.endgameV213, save.endgameV213);
  assert.equal(parsed.save.profile.honor, save.profile.honor);
  return parsed.save;
}
function refuse(save, command, pattern) {
  const before = JSON.stringify(save);
  const result = endgame.actEndgameV213(save.endgameV213, command, campaign.endgameContextFromSaveV213(save));
  assert.equal(result.ok, false, "must refuse " + command.type);
  assert.match(result.message, pattern);
  assert.equal(JSON.stringify(save), before);
}

test("V20 : le contexte de fin de jeu transmet l’honneur réel et les accomplissements effectifs", () => {
  const initial = campaign.endgameContextFromSaveV213(stages.adjudicator);
  assert.equal(initial.honor, 25_000);
  assert.equal(initial.successor, true);
  assert.equal(initial.longMemory, false);
  assert.equal(memory.inspectLongMemory(stages.memoryStarted.clanShipOperations.longMemory), true);
  assert.equal(stages.memoryStarted.clanShipOperations.longMemory.longMemorySuccess, false);
  assert.equal(campaign.endgameContextFromSaveV213(stages.memoryStarted).longMemory, false);
  assert.equal(campaign.endgameContextFromSaveV213(stages.memoryReady).longMemory, true);
  const incomplete = structuredClone(stages.adjudicator);
  const plan = incomplete.clanShipOperations.successorTrial;
  const first = succession.successorTrialView(plan, []).options[0];
  incomplete.clanShipOperations.successorTrial = succession.applySuccessorTrial(undefined, plan, first.id, first.point);
  assert.equal(incomplete.clanShipOperations.successorTrial.transmissionTrialObserved, false);
  assert.equal(campaign.endgameContextFromSaveV213(incomplete).successor, false);
});

test("V20 : toutes les étapes d’Adjudicator attendent 18 000 puis reprennent sans effacer les progrès", () => {
  const hive = endgame.ADJUDICATOR_HIVES_V213[0].id;
  for (const [name, command] of [
    ["warlord", { type: "hive", hiveId: hive, action: "enter", revision: 0 }],
    ["hive", { type: "hive", hiveId: hive, action: "guard", revision: stages.hive.endgameV213.hives[hive].descent.revision }],
    ["landing", { type: "qm-landing", allocation: [2, 2, 2] }],
    ["front", { type: "qm-front", action: "parry" }],
    ["descent", { type: "qm-descent", action: "enter", revision: stages.descent.endgameV213.queenMother.descent.revision }],
    ["beforeExtract", { type: "qm-descent", action: "extract", revision: stages.beforeExtract.endgameV213.queenMother.descent.revision }],
  ]) {
    const paused = roundTrip(withHonor(stages[name], 17_999));
    refuse(paused, command, /Honneur : 17999 \/ 18000/);
    const resumed = endgameActV20(withHonor(paused, 18_000), command);
    assert.deepEqual(resumed.clanLeaderV212, paused.clanLeaderV212);
    assert.deepEqual(resumed.endgameV213.held, paused.endgameV213.held);
    roundTrip(resumed);
  }
});

test("V20 : Philosopher exige 25 000 et une longue mémoire réellement remise", () => {
  refuse(roundTrip(stages.memoryStarted), { type: "philosopher-vision" }, /longue mémoire/);
  refuse(roundTrip(withHonor(stages.memoryReady, 24_999)), { type: "philosopher-vision" }, /Honneur : 24999 \/ 25000/);
  const succeeded = endgameActV20(roundTrip(withHonor(stages.memoryReady, 25_000)), { type: "philosopher-vision" });
  assert.equal(succeeded.endgameV213.philosopher, true);
  roundTrip(succeeded);
});

test("V20 : un drapeau vrai sans le parcours correspondant ne fabrique pas la transmission", () => {
  const forged = structuredClone(stages.memoryStarted);
  forged.clanShipOperations.longMemory.longMemorySuccess = true;
  assert.equal(campaign.endgameContextFromSaveV213(forged).longMemory, false);
  const successor = forged.clanShipOperations.successorTrial;
  successor.orders = successor.orders.slice(0, 1);
  assert.equal(campaign.endgameContextFromSaveV213(forged).successor, false);
  refuse(forged, { type: "philosopher-vision" }, /longue mémoire|successeur/);
});

test("V20 : les titres déjà acquis restent dans les anciennes archives à zéro honneur, sans nouveau témoin", () => {
  const achieved = endgameActV20(stages.memoryReady, { type: "philosopher-vision" });
  const legacy = { ...saves.defaultSave(achieved.createdAt), clanLeaderV212: achieved.clanLeaderV212, endgameV213: achieved.endgameV213 };
  const imported = roundTrip(legacy);
  assert.deepEqual(endgame.endgameTitlesV213(imported.endgameV213), ["Warlord", "Adjudicator", "Philosopher"]);
  assert.equal(imported.clanShipOperations, undefined);
  assert.equal(imported.profile.honor, 0);
  const defended = endgameActV20(imported, { type: "defend-start", territory: "roche-voilee" });
  assert.ok(defended.endgameV213.intrusion, "ordinary reserve defense is not a suspended rank trial");
  assert.equal(defended.endgameV213.adjudicator, true);
  assert.equal(defended.endgameV213.philosopher, true);
});

test("V20 : le panneau explique les seuils et la transmission attendue avant tout nouveau geste", () => {
  const render = save => qa.render("app/game/EndgamePanelV213.tsx", { state: save.endgameV213,
    ctx: campaign.endgameContextFromSaveV213(save), disabled: false, onCommand: () => ({ ok: false, message: "SSR only" }) });
  const paused = render(withHonor(stages.landing, 17_999));
  assert.match(paused, /Épreuve Adjudicator suspendue/);
  assert.match(paused, /Honneur : 17999 \/ 18000/);
  assert.match(paused, /<button type="button" disabled="">Poser les vaisseaux/);
  const incomplete = render(stages.memoryStarted);
  assert.match(incomplete, /longue mémoire/);
  assert.match(incomplete, /<button type="button" disabled="">Recevoir la vision du Philosopher/);
  assert.doesNotMatch(render(stages.memoryReady), /<button type="button" disabled="">Recevoir la vision du Philosopher/);
});
