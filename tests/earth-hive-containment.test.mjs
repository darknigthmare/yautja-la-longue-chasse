import test from "node:test";
import assert from "node:assert/strict";
import { OWNER, SHIP, okavangoAdmissionV171, qa } from "./helpers/earth-okavango-fixture-v171.mjs";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const field = qa.load("app/game/systems/earthFieldContracts.ts");
const { EARTH_HIVE_CONTRACT: contract, earthHiveGrowth } = qa.load("app/game/systems/earthHiveContainment.ts");
const { createEarthFieldJournal, advanceEarthFieldJournal, readEarthFieldOrder, earthFieldAdmissionBlocker, earthFieldProgressBlocker }
  = qa.load("app/game/systems/earthFieldJournal.ts");
const open = { kind: "field-prepare", contractId: contract.id };
const act = command => ({ kind: "field-act", command });
const wait = act({ kind: "wait" });

function run(orders, start = createEarthFieldJournal()) {
  let journal = start;
  for (const raw of JSON.parse(JSON.stringify(orders))) {
    const order = readEarthFieldOrder(raw);
    assert.ok(order);
    journal = advanceEarthFieldJournal(journal, order, []);
    assert.ok(journal);
  }
  return journal;
}

test("Le Cleaner en Iakoutie suit une propagation mesurée et endigue la mine avant l’extraction", () => {
  assert.ok(earthFieldAdmissionBlocker(contract, {rank:"adjutant", era:"E1"}));
  assert.equal(earthFieldAdmissionBlocker(contract, {rank:"elite", era:"E1"}), null);
  const route = solveEarthField(field, contract);
  assert.ok(route);
  let view = field.createEarthFieldView(contract);
  for (const order of route.orders) {
    const before = view;
    view = field.advanceEarthField(contract, view, order);
    assert.ok(view);
    const expected = before.hivePressure + (view.turn - before.turn) * earthHiveGrowth(view.completed);
    assert.equal(view.hivePressure, expected);
  }
  const orders = [open, ...route.orders.map(act)];
  const journal = run(orders);
  assert.equal(view.stage, "archived");
  assert.equal(earthHiveGrowth(view.completed), 0);
  assert.deepEqual(journal.archives[contract.id].completed, contract.goals.map(goal => goal.id));
  assert.equal(journal.indice, 0);
  assert.equal(run(orders, { ...createEarthFieldJournal(), indice: 26 }).indice, 14);
  assert.equal(journal.archives[contract.id].hivePressure, view.hivePressure);
});

test("Le seuil déclenche une seule propagation de +30 et conserve la mine atteinte dans le Registre", () => {
  const orders = [open, ...Array.from({length:24},()=>wait)];
  const almost = run(orders);
  assert.equal(almost.active.view.hivePressure, 96);
  assert.equal(almost.indice, 0);
  const failed = run([wait],almost);
  assert.equal(failed.last.view.hivePressure,100);
  assert.equal(failed.last.view.stage,"withdrawn");
  assert.equal(failed.indice,30);
  assert.equal(failed.yakutiaMineInfested,true);
  assert.equal(failed.archives[contract.id],undefined);
  assert.ok(earthFieldProgressBlocker(failed,contract,[]));
  assert.equal(advanceEarthFieldJournal(failed,open,[]),null);
  assert.deepEqual(run([...orders,wait]),failed);
  assert.equal(run([wait],{...almost,indice:94}).indice,100);
});

test("Un repli conserve les objectifs précédents et la pression, une manœuvre refusée ou un changement de vision ne consomme aucun tour", () => {
  const route = solveEarthField(field,contract);
  const first = route.orders.findIndex(order=>order.kind==="interact");
  const before = run([open,...route.orders.slice(0,first+1).map(act)]);
  const resume = run([act({kind:"withdraw"}),open],before);
  assert.deepEqual(resume.active.view.completed,before.active.view.completed);
  assert.equal(resume.active.view.hivePressure,before.active.view.hivePressure);
  assert.equal(advanceEarthFieldJournal(resume,act({kind:"interact"}),[]),null);
  assert.equal(run([act({kind:"mode",mode:"thermal"})],resume).active.view.hivePressure,resume.active.view.hivePressure);
});

test("Le journal Terre de campagne conserve le confinement et le seuil lors du rechargement", () => {
  const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
  const { save } = okavangoAdmissionV171();
  const access = { ...earth.earthOkavangoAccessV171(save, SHIP), fieldAdmission: { rank: "elite", era: "E1" } };
  let state = null;
  for (const order of [open, ...Array.from({ length: 25 }, () => wait)]) {
    const next = earth.commitEarthOkavangoV171(state, order, access);
    assert.ok(next.accepted, next.reason);
    assert.ok(earth.earthOkavangoSuccessorV171(state, next.state, access.fieldAdmission));
    state = JSON.parse(JSON.stringify(next.state));
  }
  const restored = earth.inspectEarthOkavangoV171(state, OWNER).view.field;
  assert.equal(restored.indice, 30);
  assert.equal(restored.yakutiaMineInfested, true);
  assert.equal(restored.last.view.hivePressure, 100);
});

test("A Cleaner who withdrew with the final survey cannot seal that lost report from the insertion point", () => {
  const route = solveEarthField(field, contract);
  let journal = run([open], {...createEarthFieldJournal(),indice:40});
  for (const command of route.orders) {
    if (journal.active.view.stage === "ready") break;
    journal = run([act(command)],journal);
  }
  assert.equal(field.earthFieldCanExtract(contract,journal.active.view),false);
  journal=run([act({kind:"withdraw"}),open],journal);
  assert.equal(journal.active.view.completed.includes("cocons"),true);
  assert.equal(earthHiveGrowth(journal.active.view.completed),0);
  assert.equal(field.earthFieldGoal(contract,journal.active.view)?.id,"nettoyage");
  assert.equal(advanceEarthFieldJournal(journal,act({kind:"extract"}),[]),null);
  assert.equal(journal.indice,40);
});
