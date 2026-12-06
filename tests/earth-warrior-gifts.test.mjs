import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture, earthArgosCampaign, field, norilskOrders, prepare } from "./helpers/earth-argos-fixture.mjs";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const register = qa.load("app/game/systems/earthFieldJournal.ts");
const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const { EARTH_GIFT_IDS, EARTH_WARRIOR_GIFTS, earthWarriorGiftStatus } = qa.load("app/game/systems/earthWarriorGifts.ts");
const otherGifts = EARTH_GIFT_IDS.filter(id => id !== "dray-plates");

function finish(campaign, id, giftId) {
  const contract = register.earthFieldContract(id);
  assert.ok(contract, id);
  if (contract.prerequisite && !campaign.replay().view.field.archives[contract.prerequisite]) finish(campaign, contract.prerequisite);
  const gift = giftId && EARTH_WARRIOR_GIFTS[giftId];
  const route = solveEarthField(engine, contract);
  assert.ok(route, id);
  campaign.apply(prepare(id));
  for (const act of route.orders) {
    const before = campaign.replay().view.field;
    if (giftId) assert.equal(earthWarriorGiftStatus(before, giftId), "absent", "No ownership before extraction");
    const goal = engine.earthFieldGoal(contract, before.active.view);
    const claiming = gift && act.kind === "interact" && goal?.id === gift.goal;
    if (claiming && giftId === "lund-notebook") {
      campaign.apply(field(act));
      const offered = campaign.replay().view.field.active.view;
      assert.ok(engine.earthLundNotebookOffered(contract, offered));
      assert.equal(engine.earthLundNotebookOffered(contract, { ...offered, x: contract.start.x }), false);
      campaign.apply(field({ kind: "accept-lund-notebook" }));
      assert.equal(engine.earthLundNotebookOffered(contract, campaign.replay().view.field.active.view), false);
    } else {
      campaign.apply(field(claiming ? { ...act, choice: gift.choice } : act));
    }
  }
}

test("only a named physical handover in the sealed source report can feed the gift menu", () => {
  const empty = register.createEarthFieldJournal();
  for (const id of otherGifts) {
    const gift = EARTH_WARRIOR_GIFTS[id];
    const contract = register.earthFieldContract(gift.source);
    const goal = contract?.goals.find(g => g.id === gift.goal);
    assert.ok(goal, id);
    if (id === "lund-notebook") assert.equal(goal.choices, undefined, "L’effacement historique reste sans choix");
    else assert.ok(goal.choices.some(c => c.id === gift.choice), id);
    const source = { ...engine.createEarthFieldView(contract), stage: "archived", choices: { [gift.goal]: gift.choice } };
    const status = fields => earthWarriorGiftStatus({ ...empty, archives: { [gift.source]: { ...source, ...fields } } }, id);
    assert.equal(status({ choices: {} }), "absent"); // historical generic cargo, notes read, mark only
    assert.equal(status({ stage: "withdrawn" }), "absent");
    assert.equal(status({ stage: "ready" }), "absent");
    assert.equal(status({}), "undated"); // never infer the date from current rank
    assert.equal(status({ departureEra: "E4" }), "same-era");
    for (const departureEra of ["E1", "E3"]) assert.equal(status({ departureEra }), "available");
  }
  assert.equal(register.readEarthFieldOrder({ kind: "field-gift", gift: "adolini-1715" }), null);
  assert.equal(register.readEarthFieldOrder({ kind: "field-gift", gift: "__proto__" }), null);
});

test("each of the four genuine acquisitions can leave the hall for Mira; the alternatives survive and honor settles exactly once", () => {
  const campaign = earthArgosCampaign({ fixture: admittedEarthArgosFixture(), admitted: true });
  const original = campaign.access.fieldAdmission;
  campaign.access.fieldAdmission = { rank: "elite", era: "E3" };
  for (const id of otherGifts) {
    finish(campaign, EARTH_WARRIOR_GIFTS[id].source, id);
    assert.equal(earthWarriorGiftStatus(campaign.replay().view.field, id), "available", id);
  }
  campaign.access.fieldAdmission = original;
  campaign.apply(prepare("T-CT-19A"), ...norilskOrders());
  for (const reaction of ["dodge", "feint", "parry"]) {
    campaign.apply(field({ kind: "hunt-act", action: reaction }), field({ kind: "hunt-act", action: "strike" }));
  }
  const decision = campaign.state;
  const initial = campaign.replay().view.field;
  assert.equal(initial.active.view.hunt.phase, "decision");
  for (const id of otherGifts) {
    campaign.restore(decision);
    const disk = new Map();
    const storage = { getItem: k => disk.get(k) ?? null, setItem: (k,v) => disk.set(k,v), removeItem: k => disk.delete(k) };
    const before = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state }, storage);
    assert.ok(before.persisted, before.failure);
    campaign.apply({ kind: "field-gift", gift: id });
    const after = campaign.replay().view.field;
    assert.equal(after.active.view.hunt.phase, "honored");
    assert.equal(after.indice, initial.indice);
    assert.equal(earthWarriorGiftStatus(after, id), "given");
    assert.equal(after.active.view.giftToMira, id);
    for (const other of otherGifts.filter(x => x !== id)) {
      assert.equal(earthWarriorGiftStatus(after, other), "available");
      // Even after evacuation and a second successful duel, Mira cannot earn another gift.
      assert.equal(register.advanceEarthFieldJournal({ ...initial, miraGift: id }, { kind: "field-gift", gift: other }, []), null);
    }
    const afterSave = saves.writeSaveWithStatus({ ...before.save, earthV171: campaign.state }, storage);
    assert.ok(afterSave.persisted, afterSave.failure);
    assert.equal(afterSave.save.profile.honor - before.save.profile.honor, 40);
    assert.equal(afterSave.save.honorSourcesV169.entries.filter(entry => entry.id === "contract:earth-" + id).length, 1);
    assert.equal(saves.writeSaveWithStatus(afterSave.save, storage).save.profile.honor, afterSave.save.profile.honor);
    const imported = saves.parseSaveImport(saves.exportSave(afterSave.save));
    assert.equal(imported.failure, null);
    assert.equal(earth.inspectEarthOkavangoV171(imported.save.earthV171, campaign.owner).view.field.miraGift, id);
  }
});
