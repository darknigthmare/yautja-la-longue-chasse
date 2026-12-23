import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

// Graphe TypeScript réel du projet ; aucune fonction de jeu n'est simulée.
const source = homeworldSceneSsrV78();
const { defaultSave, normalizeSave, parseSaveImport, exportSave } = source.load("app/game/save.ts");
const Q = source.load("app/game/systems/queenHuntV163.ts");
const D = source.load("app/game/systems/queenDescent.ts");
const { createClanChronicle } = source.load("app/game/systems/clanChronicle.ts");

const owner = "2026-11-20T08:00:00.000Z";
const at = "2026-11-20T09:00:00.000Z";
const ship = { personalShipAvailable: true };

function eliteLegacySave() {
  const save = defaultSave(owner);
  delete save.prologue;
  save.profile = { ...save.profile, rankId: "elite", honor: 5000 };
  save.missionProgress["ice-cryostalker"] = { ...save.missionProgress["ice-cryostalker"], status: "available", attempts: 4 };
  return save;
}
function settle(state, outcome, score, eventId) {
  return Q.recordQueenHuntResultV163(state, { eventId, contractId: state.activeContract?.contractId ?? "queen-hunt-petite", outcome, score, xenoEncountered: true, at });
}

test("accès : Elite + vaisseau requis ; Blooded refusé ; campagne révisée par la chronique", () => {
  const save = eliteLegacySave();
  assert.equal(Q.evaluateQueenHuntAccessV163(save, ship).allowed, true);
  assert.equal(Q.evaluateQueenHuntAccessV163(save, { personalShipAvailable: false }).allowed, false);
  const blooded = { ...save, profile: { ...save.profile, rankId: "blooded" } };
  const refused = Q.evaluateQueenHuntAccessV163(blooded, ship);
  assert.equal(refused.allowed, false);
  assert.ok(refused.missing.some(m => m.includes("Elite")));
  const taken = Q.takeQueenHuntContractV163(null, blooded, ship, "queen-hunt-petite", at);
  assert.equal(taken.accepted, false);
  // Campagne révisée : un Youngling de la chronique n'a pas accès, même avec un profil « elite ».
  const revised = { ...save, prologue: { chronicle: createClanChronicle() } };
  assert.equal(Q.evaluateQueenHuntAccessV163(revised, ship).allowed, false);
});

test("trois tailles reprises de la Bible et Descente indépendante", () => {
  assert.deepEqual(Q.QUEEN_HUNT_CONTRACTS_V163.map(c => c.size), ["petite", "moyenne", "grande"]);
  assert.deepEqual(Q.QUEEN_HUNT_CONTRACTS_V163.map(c => c.durationMinutes), [10, 18, 25]);
  assert.deepEqual(Q.QUEEN_HUNT_CONTRACTS_V163.map(c => c.rewardHonorProposed), [400, 700, 1100]);
  assert.match(Q.QUEEN_HUNT_CONTRACTS_V163[0].content, /reine jeune/);
  assert.match(Q.QUEEN_HUNT_CONTRACTS_V163[2].queen, /reine adulte/);
  assert.equal(Q.QUEEN_HUNT_DESCENT_V163.playable, true);
  assert.equal(Q.QUEEN_HUNT_DESCENT_V163.queenEveryFloors, 5);
  const save = eliteLegacySave();
  for (const contract of Q.QUEEN_HUNT_CONTRACTS_V163) {
    const taken = Q.takeQueenHuntContractV163(null, save, ship, contract.id, at);
    assert.equal(taken.accepted, true, contract.id);
    assert.equal(taken.state.activeContract.contractId, contract.id);
    assert.equal(taken.state.activeContract.encounterRun, 4);
  }
  assert.equal(Q.takeQueenHuntContractV163(null, save, ship, "queen-hunt-descente", at).accepted, false);
});

test("résultat enregistré une seule fois, lié au contrat en cours, sans seuil de score", () => {
  const save = eliteLegacySave();
  let state = Q.takeQueenHuntContractV163(null, save, ship, "queen-hunt-moyenne", at).state;
  assert.equal(Q.takeQueenHuntContractV163(state, save, ship, "queen-hunt-petite", at).accepted, false, "un seul contrat à la fois");
  const other = Q.recordQueenHuntResultV163(state, { eventId: "run-x", contractId: "queen-hunt-petite", outcome: "reussi", score: 99, xenoEncountered: true, at });
  assert.deepEqual([other.accepted, other.changed], [false, false], "un autre contrat ne règle pas celui-ci");
  const first = settle(state, "reussi", 3, "run-a");
  assert.equal(first.changed, true);
  assert.equal(first.state.activeContract, null);
  assert.deepEqual(first.state.results.map(r => [r.eventId, r.outcome]), [["run-a", "reussi"]]);
  const again = settle(first.state, "reussi", 3, "run-a");
  assert.equal(again.changed, false);
  assert.equal(again.state.results.length, 1);
  state = Q.takeQueenHuntContractV163(first.state, save, ship, "queen-hunt-grande", at).state;
  const lost = settle(state, "echoue", 0, "run-b");
  assert.equal(lost.state.results.at(-1).outcome, "echoue");
  assert.equal(lost.state.firstQueenResolved.value, "non_resolu", "un contrat n'écrit jamais le jalon");
  const rendered = Q.abandonQueenHuntContractV163(Q.takeQueenHuntContractV163(lost.state, save, ship, "queen-hunt-petite", at).state);
  assert.equal(rendered.state.activeContract, null);
  assert.equal(rendered.state.results.length, 2, "rendre un contrat sans sortie n'enregistre rien");
});

test("firstQueenResolved : seule la reine ACTIVE de XP-Z12 l'écrit, jamais le vestige XP-Z09", () => {
  const state = Q.emptyQueenHuntV163(owner);
  const vestige = Q.recordFirstQueenV163(state, { eventId: "xp-z09", zoneId: "XP-Z09", queenState: "vestige", value: "reussi", at });
  assert.equal(vestige.accepted, false);
  assert.match(vestige.message, /XP-Z09/);
  assert.equal(Q.recordFirstQueenV163(state, { eventId: "xp-z09b", zoneId: "XP-Z09", queenState: "active", value: "reussi", at }).accepted, false);
  assert.equal(Q.recordFirstQueenV163(state, { eventId: "contract", zoneId: "queen-hunt", queenState: "active", value: "reussi", at }).accepted, false);
  const retreat = Q.recordFirstQueenV163(state, { eventId: "cradle-1", zoneId: "XP-Z12", queenState: "active", value: "replie", at });
  assert.equal(retreat.state.firstQueenResolved.value, "replie");
  assert.equal(Q.recordFirstQueenV163(retreat.state, { eventId: "cradle-1", zoneId: "XP-Z12", queenState: "active", value: "reussi", at }).changed, false,
    "événement déjà consommé");
  const win = Q.recordFirstQueenV163(retreat.state, { eventId: "cradle-2", zoneId: "XP-Z12", queenState: "active", value: "reussi", at });
  assert.equal(win.state.firstQueenResolved.value, "reussi");
  assert.equal(Q.recordFirstQueenV163(win.state, { eventId: "cradle-3", zoneId: "XP-Z12", queenState: "active", value: "replie", at }).changed, false);
  // Synchronisation depuis le Berceau enfoui (reine active existante).
  const save = eliteLegacySave();
  assert.equal(Q.syncFirstQueenFromCradleV163(state, { ...save, buriedCradle: { ownerCreatedAt: owner, status: "active", outcome: "unresolved" } }, at).changed, false);
  const synced = Q.syncFirstQueenFromCradleV163(state, { ...save, buriedCradle: { ownerCreatedAt: owner, status: "reported", outcome: "victory-without-crown" } }, at);
  assert.equal(synced.state.firstQueenResolved.value, "reussi");
  assert.equal(synced.state.firstQueenResolved.zoneId, "XP-Z12");
});

test("sauvegarde : aller-retour, ancienne forme intacte, version future et registre étranger refusés", () => {
  const save = eliteLegacySave();
  const taken = Q.takeQueenHuntContractV163(null, save, ship, "queen-hunt-petite", at).state;
  const settled = settle(taken, "reussi", 80, "run-z").state;
  const next = { ...save, queenHuntV163: settled };
  const imported = parseSaveImport(exportSave(next));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.queenHuntV163, settled);
  assert.deepEqual(normalizeSave(next).queenHuntV163, settled);
  // Ancienne sauvegarde sans le champ : rien n'est ajouté ni modifié.
  const old = defaultSave(owner);
  old.profile.hunterName = "Ancien chasseur";
  delete old.queenHuntV163;
  const oldImported = parseSaveImport(JSON.stringify(old));
  assert.equal(oldImported.failure, null);
  assert.equal(oldImported.save.queenHuntV163, undefined);
  assert.equal(oldImported.save.profile.hunterName, "Ancien chasseur");
  assert.equal(defaultSave(owner).queenHuntV163, undefined);
  // Version future et propriétaire étranger.
  assert.equal(parseSaveImport(JSON.stringify({ ...next, queenHuntV163: { ...settled, version: 2 } })).failure, "future-version");
  assert.equal(parseSaveImport(JSON.stringify({ ...next, queenHuntV163: { ...settled, ownerCreatedAt: "2020-01-01T00:00:00.000Z" } })).failure, "invalid-save");
  assert.equal(Q.inspectQueenHuntV163({ ...settled, version: 2 }, owner).status, "future-version");
  const forged = { ...settled, firstQueenResolved: { value: "reussi", eventId: "x", zoneId: "XP-Z09", at } };
  assert.equal(Q.inspectQueenHuntV163(forged, owner).status, "invalid", "un jalon attribué au vestige est rejeté");
});

test("rendu SSR du panneau et intégration au pont et au règlement de chasse", () => {
  const Panel = "app/game/QueenHuntPanelV163.tsx";
  const save = eliteLegacySave();
  const state = settle(Q.takeQueenHuntContractV163(null, save, ship, "queen-hunt-petite", at).state, "reussi", 80, "run-ssr").state;
  const html = source.render(Panel, { access: { allowed: true, missing: [] }, state, departureRefusal: null, busy: false,
    onTake() {}, onAbandon() {}, onSettle() {}, onDescent() {}, onClose() {} });
  for (const size of ["petite", "moyenne", "grande"]) assert.match(html, new RegExp(`data-queen-hunt-size="${size}"`));
  assert.match(html, /Entrer dans la ruche/);
  assert.doesNotMatch(html, /non versée|aucune reine|score d’au moins/);
  assert.match(html, /Drones et une jeune reine\. Environ 10 min/);
  assert.match(html, /1100 d’honneur, crâne de reine, plaque de crête royale/);
  assert.match(html, /data-first-queen-resolved="non_resolu"/);
  assert.match(html, /Petite ruche · réussi · score 80/);
  const locked = source.render(Panel, { access: { allowed: false, missing: ["Rang requis : Elite"] }, state: null, departureRefusal: null, busy: false, onTake() {}, onAbandon() {}, onSettle() {}, onDescent() {}, onClose() {} });
  assert.match(locked, /Rang requis : Elite/);
  assert.match(locked, /disabled=""/);
  const client = readFileSync(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
  assert.match(client, /const QueenHuntPanelV163 = React\.lazy\(\(\) => import\("\.\/QueenHuntPanelV163"\)\)/);
  assert.match(client, /data-open-queen-hunt-v163/);
  assert.match(client, /settleQueenContractV1\(saveRef\.current, report\)/);
});

test("Descente : cinq paliers, reine, reprise et extraction sans toucher au jalon ou à l’inventaire", () => {
  const save = eliteLegacySave();
  const entered = Q.playQueenDescentV163(null, save, ship, "enter", 0);
  assert.equal(entered.accepted, true);
  let state = entered.state;
  const advance = (action) => {
    const updated = Q.playQueenDescentV163(state, save, ship, action, state.descent.revision);
    assert.equal(updated.changed, true, updated.message);
    state = updated.state;
  };
  assert.equal(Q.playQueenDescentV163(state, save, ship, "advance", state.descent.revision).changed, false);
  assert.equal(Q.takeQueenHuntContractV163(state, save, ship, "queen-hunt-petite", at).accepted, false);
  assert.equal(Q.playQueenDescentV163(state, save, ship, "extract", 0).changed, false);
  for (let floor = 1; floor <= 5; floor++) {
    assert.equal(state.descent.run.floor, floor);
    for (let turn = 0; turn < 18 && state.descent.run?.enemyHealth; turn++) {
      const { lane, turn: encounterTurn } = state.descent.run;
      const pattern = D.queenDescentDanger(floor, encounterTurn);
      assert.equal(pattern.queen, floor === 5);
      advance(lane === pattern.opening ? "strike" : "guard");
    }
    assert.equal(state.descent.run?.enemyHealth, 0);
    if (floor < 5) advance("advance");
  }
  const persisted = normalizeSave({ ...save, queenHuntV163: state });
  assert.deepEqual(persisted.queenHuntV163.descent, state.descent);
  state = persisted.queenHuntV163;
  advance("extract");
  assert.deepEqual(state.descent.last, { outcome: "extracted", cleared: 5 });
  assert.equal(state.descent.bestExtracted, 5);
  assert.equal(state.descent.chitine, 5);
  assert.equal(state.descent.fragments, 1);
  assert.equal(state.firstQueenResolved.value, "non_resolu");
  assert.equal(state.results.length, 0);
  assert.deepEqual(normalizeSave({ ...save, queenHuntV163: state }).inventory, persisted.inventory);
});

test("Descente : accès, conflits de contrat et repli sans prise", () => {
  const save = eliteLegacySave();
  const taken = Q.takeQueenHuntContractV163(null, save, ship, "queen-hunt-petite", at);
  assert.equal(Q.playQueenDescentV163(taken.state, save, ship, "enter", 0).accepted, false);
  assert.equal(Q.playQueenDescentV163(null, save, { personalShipAvailable: false }, "enter", 0).accepted, false);
  const state = { ...D.emptyQueenDescent(), revision: 27, run: { floor: 5, turn: 1, lane: 1, health: 1, enemyHealth: 9 } };
  const lost = D.advanceQueenDescent(state, "guard", 27).state;
  assert.equal(lost.run, null);
  assert.deepEqual(lost.last, { outcome: "lost", cleared: 4 });
  assert.equal(lost.chitine, 0);
  assert.equal(lost.fragments, 0);
  assert.equal(D.parseQueenDescent({ ...lost, fragments: 1 }), null);
  assert.deepEqual(D.parseQueenDescent(lost), lost);
});
