import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { solveEarthField } from "./helpers/earth-field-route.mjs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const field = qa.load("app/game/systems/earthFieldContracts.ts");
const journal = qa.load("app/game/systems/earthFieldJournal.ts");
const { PATIENT_PAGES, patientPageRecovered } = qa.load("app/game/systems/earthPatientDossier.ts");
const prepare = contractId => ({ kind: "field-prepare", contractId });
const act = command => ({ kind: "field-act", command });
const step = (state, order) => journal.advanceEarthFieldJournal(state, order, []);

test("Eight stolen folios require eight distinct sites and an extraction; the last seals one Indice reward", () => {
  assert.equal(new Set(PATIENT_PAGES.map(page => page.region)).size, 8);
  let state = { ...journal.createEarthFieldJournal(), indice: 48 };
  const pristine = state;
  assert.equal(step(state, prepare(PATIENT_PAGES[1].id)), null);
  for (const id of ["T-CT-09A", ...PATIENT_PAGES.map(page => page.id)]) {
    const contract = journal.earthFieldContract(id);
    const route = solveEarthField(field, contract);
    assert.ok(route, id);
    state = step(state, prepare(id));
    assert.ok(state, id);
    const exit = route.orders.at(-1);
    assert.equal(exit.kind, "extract");
    for (const command of route.orders.slice(0, -1)) state = step(state, act(command));
    assert.equal(patientPageRecovered(state.archives, id), false);
    assert.equal(patientPageRecovered(step(state, act({ kind: "withdraw" })).archives, id), false);
    const beforeExtract = state.indice;
    const before = state;
    state = step(state, act(exit));
    const page = PATIENT_PAGES.find(entry => entry.id === id);
    if (!page) continue;
    assert.ok(patientPageRecovered(state.archives, id));
    assert.equal(readFileSync("public" + page.image).toString("ascii", 8, 12), "WEBP");
    assert.equal(state.indice, beforeExtract - (id === PATIENT_PAGES.at(-1).id ? 10 : 0));
    assert.equal(step(state, prepare(id)), null);
    if (id === PATIENT_PAGES.at(-1).id) {
      assert.equal(state.archives[id].exitIndice, 38);
      assert.equal(step({ ...before, indice: 5 }, act(exit)).indice, 0);
      assert.match(journal.earthFieldProgressBlocker(state, journal.earthFieldContract("T-CT-20C"), []), /40/);
    }
  }
  assert.equal(pristine.indice, 48);
  assert.deepEqual(Object.keys(pristine.archives), []);
  assert.match(qa.render("app/game/EarthArchiveReadersV211.tsx", {journal: state}), /8 feuillets rapportés sur 8/);
});

test("The new archival sorties retain the era and rank of their terrain and pass the saved-order parser", () => {
  for (const page of PATIENT_PAGES.slice(1)) {
    const route = journal.earthFieldContract(page.id);
    assert.equal(route.region, page.region);
    assert.deepEqual(journal.readEarthFieldOrder(prepare(page.id)), prepare(page.id));
    assert.ok(journal.earthFieldAdmissionBlocker(route, { rank: "elder", era: "E1" }));
    assert.equal(journal.earthFieldAdmissionBlocker(route, { rank: "elder", era: "E4" }), null);
  }
});

test("The Earth save replays a copied folio in transit, then keeps all eight after import", async () => {
  const { SHIP, saves } = await import("./helpers/earth-okavango-fixture-v171.mjs");
  const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
  const { admittedEarthArgosFixture } = await import("./helpers/earth-argos-fixture.mjs");
  const {save} = admittedEarthArgosFixture();
  const access = earth.earthOkavangoAccessV171(save, SHIP);
  assert.deepEqual(access.fieldAdmission, {rank: "elder", era: "E4"});
  let record = null;
  const play = order => {
    const result = earth.commitEarthOkavangoV171(record, order, access);
    assert.ok(result.accepted, result.reason);
    record = result.state;
  };
  const reload = () => {
    const restored = saves.parseSaveImport(JSON.stringify({ ...save, earthV171: record }));
    assert.equal(restored.failure, null);
    record = restored.save.earthV171;
    return earth.inspectEarthOkavangoV171(record, save.createdAt).view.field;
  };
  for (const id of ["T-CT-09A", ...PATIENT_PAGES.map(page => page.id)]) {
    const path = solveEarthField(field, journal.earthFieldContract(id));
    play(prepare(id));
    for (const command of path.orders.slice(0, -1)) play(act(command));
    if (id === "T-AN-32-08") {
      const underway = reload();
      assert.equal(underway.active.view.stage, "ready");
      assert.equal(patientPageRecovered(underway.archives, id), false);
    }
    play(act(path.orders.at(-1)));
  }
  const final = reload();
  assert.ok(PATIENT_PAGES.every(page => patientPageRecovered(final.archives, page.id)));
  assert.equal(final.indice, 0);
});
