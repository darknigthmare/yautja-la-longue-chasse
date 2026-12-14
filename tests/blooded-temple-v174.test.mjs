import assert from "node:assert/strict";
import { test } from "node:test";
import { playShipAcquisitionV161 } from "./helpers/ship-receipt-v161.mjs";
import { bloodedTempleAdmissionV174, qa } from "./helpers/blooded-temple-fixture-v174.mjs";

const temple = qa.load("app/game/systems/bloodedTempleV174.ts");
const saves = qa.load("app/game/save.ts");
const chronicles = qa.load("app/game/systems/clanChronicle.ts");
const ship = qa.load("app/game/systems/shipReceiptV161.ts");
const { rankCampaignReceiptsV168: rankReceipts } = qa.load("app/game/systems/rankRiteDossierV168.ts");

function storage() {
  const memory = new Map();
  return { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value),
    removeItem: key => memory.delete(key) };
}

test("original upper temple, trio and both depositions are required", () => {
  const save = bloodedTempleAdmissionV174();
  assert.equal(temple.templeAvailableV174(save), true);
  assert.equal(temple.templeAvailableV174({ ...save, soloV70: null }), false);
  const missing = structuredClone(save);
  missing.quatzaRij.expeditions.triad.presentations.pop();
  assert.equal(temple.templeAvailableV174(missing), false);
  const outside = temple.advanceBloodedTempleV174(save, { action: "interact", expectedRevision: 0 }, Date.now());
  assert.equal(outside.ok, false);
});

test("six rooms, three hunter proofs and two matching marks produce one durable Blooded rite", () => {
  let save = bloodedTempleAdmissionV174();
  const disk = storage();
  assert.equal(saves.replaceSaveWithStatus(save, disk).persisted, true);
  let time = Date.parse(save.createdAt) + 86400000;
  const view = () => temple.inspectBloodedTempleV174(save.bloodedTempleV174, save.createdAt).view;
  const command = action => ({ action, expectedRevision: save.bloodedTempleV174?.events.length ?? 0 });
  const raw = action => temple.advanceBloodedTempleV174(save, command(action), time += 100);
  function play(action) {
    const result = raw(action);
    assert.ok(result.ok, result.notice + " while " + JSON.stringify(action) + " in room " + view().room);
    const saved = saves.writeSaveWithStatus({ ...save, ...result.update }, disk);
    assert.equal(saved.persisted, true, saved.failure);
    save = saved.save;
  }
  assert.equal(rankReceipts(save)[0].status, "ready");
  assert.equal(temple.bloodedHuntRecordM017(save), null);
  play("present");
  assert.equal(save.bloodedTempleV174.version, 2);
  assert.deepEqual(temple.bloodedHuntRecordM017(save).hunts.map(hunt => [hunt.hunter, hunt.confirmed]), [
    [save.profile.hunterName.trim() || "Ton chasseur", false], ["Saar", false], ["Vek", false],
  ]);
  assert.equal(rankReceipts(save)[0].status, "in-progress");
  const old = save;
  assert.equal(temple.advanceBloodedTempleV174(save, { action: "right", expectedRevision: 0 }, time).ok, false);
  for (const [index, room] of temple.BLOODED_ROOMS.entries()) {
    assert.equal(view().room, index);
    if (room.lane) play("lane");
    play("right"); play("right");
    assert.equal(raw("right").ok, false);
    play("interact");
    if (index === 0) {
      assert.equal(raw("right").ok, false);
      play("interact");
      assert.equal(temple.templePassageLaneV174(view()), 0);
      assert.equal(raw("right").ok, false);
      play("lane");
    }
    play("right");
    if ("hunter" in room) {
      assert.equal(raw("next").ok, false);
      const matchesRoom = hunt => hunt.site === room.name;
      assert.equal(raw("signal").ok, false);
      if (index === 1) {
        play("strike");
        assert.equal(view().vitality, 2);
        play("dodge");
        assert.equal(view().vitality, 1);
        assert.equal(view().guarded, false);
        play("guard"); play("signal"); play("left"); play("right");
        assert.equal(view().supportReady, false);
      }
      for (const [wave, attack] of room.attacks.entries()) {
        assert.equal(temple.bloodedEncounterV174(view()).attack, attack);
        play(attack === "charge" ? "guard" : "dodge");
        play("signal");
        assert.equal(view().supportReady, true);
        assert.equal(raw("signal").ok, false);
        save = saves.loadSaveWithStatus(disk).save;
        assert.equal(view().supportReady, true);
        play("strike");
        const hunt = temple.bloodedHuntRecordM017(save).hunts.find(matchesRoom);
        assert.equal(hunt.confirmed, wave === 1);
        const support = temple.bloodedHuntRecordM017(save).hunts.find(entry => entry.role === room.support);
        assert.equal(hunt.supportedBy, wave === 1 ? support.hunter : null);
      }
      assert.equal(temple.bloodedHuntRecordM017(save).hunts.filter(hunt => hunt.confirmed).length, index);
    } else if (index === 4) {
      play("interact");
      const when = view().deadline;
      save = saves.loadSaveWithStatus(disk).save;
      assert.equal(view().deadline, when);
      time = when;
      assert.equal(raw("right").ok, false);
      play("retry");
      assert.equal(view().room, 4);
      assert.equal(view().proofs.length, 3);
      play("lane"); play("right"); play("right"); play("interact"); play("right"); play("interact");
    }
    play("right"); play("right"); play("next");
  }
  assert.equal(view().carriesWounded, true);
  assert.deepEqual(view().proofs, ["joueur", "pisteur", "garde"]);
  const receipts = temple.bloodedHuntRecordM017(save);
  assert.equal(receipts.witnessed, false);
  assert.deepEqual(receipts.hunts.map(({ site }) => site), ["Galerie des Coques", "Puits de Résine", "Chambre de Confinement"]);
  const missingTrio = { ...save, quatzaRij: null };
  assert.equal(temple.bloodedHuntRecordM017(missingTrio), null);
  // Replaying the alternate roster preserves the rooms and resolves names from the actual returned attempt.
  const alternate = structuredClone(save);
  alternate.quatzaRij.expeditions.triad.attempts.at(-1).roster = "yena-tov";
  const alternativeRecord = temple.bloodedHuntRecordM017(alternate);
  assert.deepEqual(alternativeRecord.hunts.slice(1).map(({ hunter }) => hunter), ["Yena", "Tov"]);
  assert.equal(chronicles.getChronicleRank(save.prologue.chronicle), "young-blood");
  assert.equal(raw("return-tools").ok, false);
  for (const mark of [0, 1, 4, 7]) play({ mark });
  play("seal-mark");
  assert.equal(raw({ mark: 2 }).ok, false);
  for (const mark of [0, 1, 4, 7]) play({ mark });
  play("seal-mark");
  play("return-tools");
  assert.equal(view().stage, "complete");
  assert.equal(chronicles.getChronicleRank(save.prologue.chronicle), "blooded");
  assert.ok(ship.shipAcquisitionAuthorityV161(save));
  assert.equal(raw("return-tools").ok, false);
  assert.equal(raw("greet-witness").ok, false);
  assert.equal(raw("present-hunt-record").ok, false);
  const recognized = structuredClone(save.prologue.chronicle);
  play("visit-quietly");
  assert.equal(raw("celebrate-cohort").ok, false);
  play("right");
  assert.equal(raw("greet-witness").ok, false);
  save = saves.loadSaveWithStatus(disk).save;
  assert.equal(view().courtPosition, 1);
  play("right");
  play("greet-witness");
  assert.equal(view().ceremony, "quiet");
  assert.equal(view().witnessGreeted, true);
  save = saves.loadSaveWithStatus(disk).save;
  assert.deepEqual(temple.bloodedHuntRecordM017(save), receipts, "The older salute does not file a new record");
  play("present-hunt-record");
  assert.equal(raw("present-hunt-record").ok, false);
  assert.deepEqual(temple.bloodedHuntRecordM017(save), { ...receipts, witnessed: true });
  assert.equal(raw("greet-witness").ok, false);
  assert.deepEqual(save.prologue.chronicle, recognized);
  for (const key of ["soloV66", "soloV67", "soloV68", "soloV69", "soloV70", "soloV90"]) assert.deepEqual(save[key], old[key]);
  assert.equal(saves.writeSaveWithStatus(old, disk).failure, "save-conflict");
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...save, bloodedTempleV174: null })).failure, "invalid-save");
  const snapshot = JSON.stringify(save);
  assert.equal(rankReceipts(save)[0].status, "recognized");
  assert.equal(JSON.stringify(save), snapshot, "Reading the dossier cannot update the campaign");
  assert.equal(rankReceipts({ ...save, soloV70: null })[0].status, "locked");
  const portable = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(portable.save, portable.failure);
  assert.deepEqual(temple.bloodedHuntRecordM017(portable.save), { ...receipts, witnessed: true });
  assert.equal(chronicles.getChronicleRank(portable.save.prologue.chronicle), "blooded");

  const fake = chronicles.recordChronicleEvidence(save.prologue.chronicle, {
    id: "queen-mission-briefing", sourceId: "chronicle.queen-briefing.completed",
  });
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...save, prologue: { ...save.prologue, chronicle: fake.state } })).failure, "invalid-save");
  const voyager = playShipAcquisitionV161(qa, structuredClone(save));
  for (const mission of qa.load("app/game/data.ts").MISSIONS) {
    Object.assign(voyager.missionProgress[mission.id], { status: "completed", attempts: 1, completions: 1 });
  }
  const cradle = qa.load("app/game/systems/buriedCradleCampaign.ts");
  const result = cradle.actBuriedCradleCampaign(voyager, { type: "prepare" },
    { personalShipId: "classic-predator-spaceship", ownedShipIds: ["classic-predator-spaceship"] });
  assert.equal(result.accepted, true, result.message);
  const prepared = { ...voyager, prologue: result.prologue, buriedCradle: result.state };
  assert.ok(saves.parseSaveImport(saves.exportSave(prepared)).save);
  const forgery = chronicles.recordChronicleEvidence(prepared.prologue.chronicle, {
    id: "first-queen-hunt", sourceId: "chronicle.first-queen.completed",
  });
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...prepared, prologue: { ...prepared.prologue, chronicle: forgery.state } })).failure, "invalid-save");
});

test("M017 live challenge is lane-bound, replayable, interruptible and never awards a proof", () => {
  let save = bloodedTempleAdmissionV174();
  let at = Date.parse(save.createdAt) + 100;
  const view = () => temple.inspectBloodedTempleV174(save.bloodedTempleV174, save.createdAt).view;
  const revision = () => save.bloodedTempleV174?.events.length ?? 0;
  const attempt = (action, expectedRevision = revision()) =>
    temple.advanceBloodedTempleV174(save, { action, expectedRevision }, at);
  function play(action) {
    const result = attempt(action);
    assert.ok(result.ok, result.notice);
    save = { ...save, ...result.update };
  }
  for (const action of ["present", "lane", "right", "right", "interact", "interact", "lane",
    "right", "right", "right", "next", "right", "right", "interact", "right"]) play(action);
  const delay = temple.bloodedAttackDelayM017(view(), 2);
  assert.equal(delay, 6000);
  assert.equal(temple.bloodedAttackDelayM017(view(), 1), null);
  assert.equal(temple.bloodedAttackDelayM017({ ...view(), lane: 1 }, 2), null);
  at += delay - 1;
  assert.equal(attempt("xeno-impact").ok, false);
  const journal = save.bloodedTempleV174;
  const endedAt = time => ({ ...journal, events: [...journal.events, { action: "xeno-impact", at: time }] });
  assert.equal(temple.inspectBloodedTempleV174(endedAt(at), save.createdAt).status, "invalid-save");
  at++;
  assert.equal(temple.inspectBloodedTempleV174({ ...endedAt(at), version: 1 }, save.createdAt).status, "invalid-save");
  const before = revision();
  play("xeno-impact");
  assert.equal(attempt("xeno-impact").ok, false, "same time");
  assert.equal(view().vitality, 2);
  const imported = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(imported.save, imported.failure);
  save = imported.save;
  at += delay * 3;
  assert.equal(attempt("xeno-impact", before).ok, false, "stale warning");
  assert.equal(view().vitality, 2, "closing the Temple does no offline damage");
  play("left");
  at += delay;
  assert.equal(attempt("xeno-impact").ok, false);
  play("right");
  play("guard");
  at += delay;
  assert.equal(attempt("xeno-impact").ok, false);
  play("signal");
  at += delay;
  assert.equal(attempt("xeno-impact").ok, false);
  play("strike");
  assert.equal(temple.bloodedEncounterV174(view()).attack, "sweep");
  assert.equal(attempt("xeno-impact").ok, false);
  for (let i = 0; i < 2; i++) {
    at += delay;
    play("xeno-impact");
  }
  assert.equal(view().vitality, 0);
  assert.deepEqual(view().proofs, []);
  at += delay;
  assert.equal(attempt("xeno-impact").ok, false);
  play("retry");
  assert.equal(view().room, 1);
  assert.equal(view().vitality, 3);
  assert.equal(view().column, 0);
  assert.equal(view().enemy, 2);
  assert.equal(temple.bloodedAttackDelayM017(view(), 2), null);
});

test("a legacy journal resumes its original combat and cannot acquire a coordinated proof by import", () => {
  const seed = bloodedTempleAdmissionV174();
  const route = ["present", "lane", "right", "right", "interact", "interact", "lane",
    "right", "right", "right", "next", "right", "right", "interact", "right", "guard", "strike"];
  const start = Date.parse(seed.createdAt) + 100;
  const events = route.map((action, index) => ({ action, at: start + index * 100 }));
  const legacy = { version: 1, owner: seed.createdAt, events };
  const imported = saves.parseSaveImport(JSON.stringify({ ...seed, bloodedTempleV174: legacy }));
  assert.ok(imported.save, imported.failure);
  const disk = storage();
  assert.equal(saves.replaceSaveWithStatus(imported.save, disk).persisted, true);
  let save = saves.loadSaveWithStatus(disk).save;
  const play = (action, at) => temple.advanceBloodedTempleV174(save,
    { action, expectedRevision: save.bloodedTempleV174.events.length }, at);
  assert.equal(play("signal", start + 1700).ok, false);
  const guard = play("guard", start + 1700);
  assert.ok(guard.ok, guard.notice);
  save = saves.writeSaveWithStatus({ ...save, ...guard.update }, disk).save;
  const strike = play("strike", start + 1800);
  assert.ok(strike.ok, strike.notice);
  const persisted = saves.writeSaveWithStatus({ ...save, ...strike.update }, disk);
  assert.equal(persisted.persisted, true, persisted.failure);
  save = persisted.save;
  assert.equal(save.bloodedTempleV174.version, 1);
  const proof = temple.bloodedHuntRecordM017(save).hunts[0];
  assert.equal(proof.confirmed, true);
  assert.equal(proof.supportedBy, null);

  const replayed = { ...save.bloodedTempleV174, version: 2 };
  assert.deepEqual(temple.inspectBloodedTempleV174(replayed, save.createdAt).view.proofs, []);
  assert.equal(temple.templeJournalSuccessorV174(legacy, { ...legacy, version: 2, events: [...events, guard.update.bloodedTempleV174.events.at(-1)] }), false);
  assert.equal(temple.inspectBloodedTempleV174({ ...legacy, version: 3 }, save.createdAt).status, "future-version");
});
