import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture, earthArgosCampaign, field, prepare, norilskOrders } from "./helpers/earth-argos-fixture.mjs";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const register = qa.load("app/game/systems/earthFieldJournal.ts");
const { drayPlateStatus } = qa.load("app/game/systems/earthDrayGift.ts");
const gift = { kind: "field-gift", gift: "dray-plates" };
const id = "T-CT-07A";

test("the Congo report only yields legitimate plates after extraction; undated, spared and same-era sources cannot be transferred", () => {
  const empty = register.createEarthFieldJournal();
  const report = { ...engine.createEarthFieldView(register.earthFieldContract(id)), stage: "archived", choices: { duel: "vaincu" } };
  const status = changes => drayPlateStatus({ ...empty, archives: { [id]: { ...report, ...changes } } });
  assert.equal(drayPlateStatus(empty), "absent");
  assert.equal(status({ stage: "ready" }), "absent");
  assert.equal(status({ choices: { duel: "honore" } }), "absent");
  assert.equal(status({}), "undated");
  assert.equal(status({ departureEra: "E4" }), "same-era");
  assert.equal(status({ departureEra: "E3" }), "available");
  assert.equal(register.advanceEarthFieldJournal(empty, gift, []), null);
});

test("a dated Congo sortie transfers its one trophy to Mira and persists exactly forty honor despite a failed write, a retry and re-import", () => {
  const campaign = earthArgosCampaign({ fixture: admittedEarthArgosFixture(), admitted: true });
  const oldAdmission = campaign.access.fieldAdmission;
  campaign.access.fieldAdmission = { rank: "adjutant", era: "E1" };
  campaign.apply({ ...prepare(id), departureEra: "E4" });
  assert.equal(campaign.state.orders.at(-1).departureEra, "E1"); // Supplied dates cannot override the chronicle at departure.
  const route = solveEarthField(engine, register.earthFieldContract(id));
  for (const order of route.orders) {
    const current = campaign.replay().view.field.active.view;
    const goal = engine.earthFieldGoal(register.earthFieldContract(id), current);
    if (order.kind === "extract") assert.equal(drayPlateStatus(campaign.replay().view.field), "absent");
    campaign.apply(field(order.kind === "interact" && goal?.id === "duel" ? { ...order, choice: "vaincu" } : order));
  }
  assert.equal(drayPlateStatus(campaign.replay().view.field), "available");
  campaign.access.fieldAdmission = oldAdmission;
  campaign.apply(prepare("T-CT-19A"), ...norilskOrders());
  for (const reaction of ["dodge", "feint", "parry"]) campaign.apply(field({ kind: "hunt-act", action: reaction }), field({ kind: "hunt-act", action: "strike" }));
  const initial = campaign.replay().view.field;
  assert.equal(initial.active.view.hunt.phase, "decision");
  for (const unfit of [undefined, "E4"]) {
    const unfitJournal = { ...initial, archives: { ...initial.archives, [id]: { ...initial.archives[id], departureEra: unfit } } };
    assert.equal(register.advanceEarthFieldJournal(unfitJournal, gift, []), null);
  }
  const ordinary = register.advanceEarthFieldJournal(initial, field({ kind: "hunt-act", action: "spare" }), []);
  assert.equal(drayPlateStatus(ordinary), "available");

  const disk = new Map();
  let refuse = false;
  const storage = { getItem: k => disk.get(k) ?? null, setItem(k,v) { if (refuse && k === saves.SAVE_STORAGE_KEY) throw Error("quota"); disk.set(k,v); }, removeItem: k => disk.delete(k) };
  const before = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state }, storage);
  assert.ok(before.persisted, before.failure);
  campaign.apply(gift);
  const after = campaign.replay().view.field;
  assert.equal(drayPlateStatus(after), "given");
  assert.equal(after.active.view.drayPlatesGiven, true);
  assert.equal(after.indice, initial.indice);
  assert.equal(register.advanceEarthFieldJournal(after, gift, []), null);
  const requested = { ...before.save, earthV171: campaign.state };
  refuse = true;
  assert.equal(saves.writeSaveWithStatus(requested, storage).persisted, false);
  assert.equal(saves.loadSave(storage).profile.honor, before.save.profile.honor);
  refuse = false;
  const result = saves.writeSaveWithStatus(requested, storage);
  assert.ok(result.persisted, result.failure);
  assert.equal(result.save.profile.honor, before.save.profile.honor + 40);
  assert.equal(result.save.honorSourcesV169.entries.filter(row => row.id === "contract:earth-dray-plates").length, 1);
  assert.equal(saves.writeSaveWithStatus(requested, storage).failure, "save-conflict");
  assert.equal(saves.loadSave(storage).profile.honor, result.save.profile.honor);
  const stored = saves.writeSaveWithStatus(result.save, storage);
  assert.equal(stored.save.profile.honor, result.save.profile.honor);
  const restored = saves.parseSaveImport(saves.exportSave(stored.save));
  assert.equal(restored.failure, null);
  assert.equal(restored.save.profile.honor, result.save.profile.honor);
});
