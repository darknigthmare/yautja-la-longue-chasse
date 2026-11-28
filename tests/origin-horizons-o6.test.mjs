import assert from "node:assert/strict";
import test from "node:test";
import { qa } from "./helpers/elite-recognition-played-v175.mjs";
import { applyHorizonO6, horizonCheckpointO6, horizons, horizonsAdmissionO6, terrain } from "./helpers/origin-horizons-o6.mjs";

const copy = value => structuredClone(value);
const receipt = save => save.originV151.horizonsO6;
const prepare = horizon => ({ kind: "prepare", horizon });
const choose = horizon => ({ kind: "choose", horizon });
const listen = { kind: "listen" };

test("un témoin Elite et un poste réellement accessible précèdent les préparatifs", () => {
  const save = horizonsAdmissionO6();
  const at = horizonCheckpointO6(save, "saar");
  const step = (state, point) => horizons.recordHorizonsO6(state, listen, point);
  assert.ok(step(save, at));
  assert.equal(step({ ...save, eliteRecognitionV174: null }, at), null);
  assert.equal(step({ ...save, originV151: { ...save.originV151, source: "legacy-default" } }, at), null);
  assert.equal(step(save, { ...at, levelId: "0" }), null);
  assert.equal(step(save, { ...at, exterior: { x: 2, y: 2 } }), null);
  assert.equal(step(save, { ...at, ownerCreatedAt: "autre" }), null);
  assert.equal(horizons.recordHorizonsO6(save, prepare("teaching"), horizonCheckpointO6(save, "teaching")), null);
});

test("les trois visites et la responsabilité choisie reprennent sans modifier la fin de voie", () => {
  const opening = horizonsAdmissionO6();
  let save = opening;
  const disk = new Map();
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) };
  assert.ok(terrain.replaceSaveWithStatus(save, storage).persisted);
  for (const order of [listen, prepare("circle"), prepare("exploration"), prepare("teaching"), choose("exploration")]) {
    const next = applyHorizonO6(save, order);
    if (order.kind === "listen") {
      assert.equal(horizons.recordHorizonsO6(next, order, horizonCheckpointO6(save, "saar")), null);
      assert.equal(horizons.recordHorizonsO6(next, choose("circle"), horizonCheckpointO6(save, "saar")), null);
    }
    const saved = terrain.writeSaveWithStatus(next, storage);
    assert.ok(saved.persisted, saved.failure);
    save = terrain.parseSaveImport(terrain.exportSave(saved.save)).save;
    assert.deepEqual(receipt(save), receipt(next));
    assert.deepEqual(save.homeworld.locationV77, receipt(save).journal.at(-1).at);
  }
  assert.deepEqual(horizons.horizonSitesO6(save), []);
  assert.equal(receipt(save).journal.at(-1).horizon, "exploration");
  assert.equal(save.originV151.ending, opening.originV151.ending);
  assert.deepEqual(save.originV151.relations, opening.originV151.relations);
  assert.deepEqual(save.originV151.consumed, opening.originV151.consumed);
  assert.deepEqual(save.prologue.chronicle, opening.prologue.chronicle);
  assert.deepEqual(save.residenceV149, opening.residenceV149);
  assert.deepEqual(save.trophies, opening.trophies);
  assert.equal(terrain.writeSaveWithStatus(opening, storage).failure, "save-conflict");

  const forged = copy(save);
  forged.originV151.horizonsO6.journal[2].at.levelId = "0";
  assert.equal(terrain.parseSaveImport(JSON.stringify(forged)).failure, "invalid-save");
  const future = copy(save);
  future.originV151.horizonsO6.version = 2;
  assert.equal(terrain.parseSaveImport(JSON.stringify(future)).failure, "future-version");
});

test("un projet réduit reste réalisable et résiste à la substitution de ses moyens", () => {
  let save = applyHorizonO6(horizonsAdmissionO6(false), listen);
  save = applyHorizonO6(save, prepare("teaching"));
  assert.equal(receipt(save).journal.at(-1).reduced, true);
  assert.equal(horizons.recordHorizonsO6(save, prepare("teaching"), horizonCheckpointO6(save, "teaching")), null);
  const forged = copy(save);
  forged.originV151.horizonsO6.journal.at(-1).reduced = false;
  assert.equal(terrain.parseSaveImport(JSON.stringify(forged)).failure, "invalid-save");
  const wrongLocation = applyHorizonO6(save, prepare("circle"));
  wrongLocation.homeworld.locationV77 = save.homeworld.locationV77;
  assert.equal(horizons.keepsHorizonsO6(save, wrongLocation), false);
  save = applyHorizonO6(save, prepare("exploration"));
  save = applyHorizonO6(save, prepare("circle"));
  save = applyHorizonO6(save, choose("teaching"));
  assert.equal(terrain.parseSaveImport(terrain.exportSave(save)).failure, null);
  assert.equal(receipt(save).journal.at(-1).horizon, "teaching");
});

test("le rite Elite conduit à la terrasse avant le choix de M29, avec reprise des anciennes visites", () => {
  const admitted = horizonsAdmissionO6(false);
  const endings = qa.load("app/game/systems/originEndingsV170.ts");
  const recognition = qa.load("app/game/EliteRecognition.tsx").default;
  const panel = qa.load("app/game/OriginEndingPanelV170.tsx").default;
  const workshop = { rankId: "elite", atWorkshop: true };
  const service = save => qa.render(panel, { ...workshop, origin: save.originV151, disabled: false });
  assert.match(qa.render(recognition, { save: admitted }), /data-o6-m27-handoff/);
  assert.equal(horizons.horizonMissionStageO6(admitted), "approach");
  assert.match(service(admitted), /O6-M28 reste ouverte/);
  assert.equal(endings.examineEndingV170(admitted.originV151, "O6-E1", workshop).ok, false);
  let save = applyHorizonO6(admitted, listen);
  assert.equal(horizons.horizonMissionStageO6(save), "preparations");
  for (const horizon of ["circle", "exploration", "teaching"]) save = applyHorizonO6(save, prepare(horizon));
  assert.equal(endings.examineEndingV170(save.originV151, "O6-E1", workshop).ok, false);
  const forged = structuredClone(save);
  forged.originV151.horizonsO6.journal = [{ kind: "choose", horizon: "teaching", at: horizonCheckpointO6(save, "saar") }];
  assert.equal(endings.examineEndingV170(forged.originV151, "O6-E1", workshop).ok, false);

  save = applyHorizonO6(save, choose("teaching"));
  assert.equal(horizons.horizonMissionStageO6(save), "workshop");
  assert.match(service(save), /data-o6-ending-horizon="teaching"/);
  const examined = endings.examineEndingV170(save.originV151, "O6-E3", workshop);
  assert.ok(examined.ok, examined.reason);
  assert.equal(examined.state.ending.originEndingId, null);
  const restored = terrain.parseSaveImport(terrain.exportSave({ ...save, originV151: examined.state })).save;
  const selected = endings.confirmEndingV170(restored.originV151, "O6-E3", "O6-E3", workshop);
  assert.ok(selected.ok, selected.reason);
  assert.equal(selected.state.ending.originEndingId, "O6-E3");
  assert.deepEqual(selected.state.horizonsO6, save.originV151.horizonsO6);
  assert.equal(horizons.horizonMissionStageO6({ ...save, originV151: selected.state }), null);

  const previous = { ...admitted.originV151, ending: examined.state.ending,
    consumed: [...admitted.originV151.consumed, "O6-M29:visited"] };
  const previousArchive = terrain.parseSaveImport(terrain.exportSave({ ...admitted, originV151: previous })).save;
  assert.ok(previousArchive);
  assert.ok(endings.confirmEndingV170(previousArchive.originV151, "O6-E1", "O6-E1", workshop).ok);
});
