import test from "node:test";
import assert from "node:assert/strict";
import { bloodedTempleAdmissionV174, qa } from "./helpers/blooded-temple-fixture-v174.mjs";
const temple = qa.load("app/game/systems/bloodedTempleV174.ts");
const saves = qa.load("app/game/save.ts");
const chronicles = qa.load("app/game/systems/clanChronicle.ts");

test("V211 L-03 : présenter le crâne aux Anciens masqués consigne la cérémonie et fait du Young Blood un membre adulte", () => {
  const save = bloodedTempleAdmissionV174();
  assert.equal(chronicles.chronicleRankLabelV211(save.prologue.chronicle), "Young Blood · Aspirant");
  const r = temple.advanceBloodedTempleV174(save, { action: "present", expectedRevision: 0 }, Date.parse(save.createdAt) + 86400000);
  assert.ok(r.ok);
  const next = { ...save, ...r.update };
  assert.ok(chronicles.hasMaskCeremonyL03V211(next.prologue.chronicle));
  assert.equal(chronicles.chronicleRankLabelV211(next.prologue.chronicle), "Young Blood · Membre adulte du clan");
  assert.equal(saves.parseSaveImport(JSON.stringify(next)).failure, null, "la sauvegarde reste valide");
  assert.equal(chronicles.getChronicleRank(next.prologue.chronicle), "young-blood", "aucun autre rang n'est donné");
});

test("V211 L-03 : une preuve de cérémonie sans présentation du crâne au journal est refusée à l'import", () => {
  const save = bloodedTempleAdmissionV174();
  const forged = structuredClone(save);
  const proof = chronicles.CHRONICLE_EVIDENCE.find(e => e.id === "mask-ceremony-l03");
  forged.prologue.chronicle.evidence.push({ id: proof.id, sourceId: proof.sourceId });
  assert.equal(saves.parseSaveImport(JSON.stringify(forged)).failure, "invalid-save");
});
