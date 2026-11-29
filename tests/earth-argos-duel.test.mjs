import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture, earth, earthArgosCampaign, field, move, norilskOrders, prepare } from "./helpers/earth-argos-fixture.mjs";

const register = qa.load("app/game/systems/earthFieldJournal.ts");
const hunts = qa.load("app/game/systems/earthFieldHunts.ts");
const id = "T-CT-19A";
const approach = norilskOrders();
const duel = action => field({ kind: "hunt-act", action });
const extract = field({ kind: "extract" });
const visit = campaign => campaign.replay().view.field;
const trophies = campaign => hunts.earthFieldHuntTrophies(visit(campaign).archives);
const denied = (campaign, order) => assert.equal(earth.commitEarthOkavangoV171(campaign.state, order, campaign.access).accepted, false);

function openDuel({ admitted = false } = {}) {
  const campaign = admitted ? earthArgosCampaign({ fixture: admittedEarthArgosFixture(), admitted }) : earthArgosCampaign();
  const old = campaign.state;
  campaign.apply(prepare(id));
  assert.deepEqual(campaign.state.orders.slice(0, -1), old.orders);
  assert.equal(campaign.state.version, 9);
  assert.deepEqual(campaign.state.orders.at(-1), { ...prepare(id), argosCapture: true, argosDuel: true });
  campaign.apply(...approach);
  assert.equal(visit(campaign).active.view.hunt.phase, "duel");
  assert.ok(visit(campaign).active.view.argosHealth > 0);
  return campaign;
}

function breakGuard(campaign) {
  const hunt = register.earthFieldContract(id, true).hunt;
  for (const [reaction, cue] of [["dodge", /fusil multispectral/], ["feint", /derrière son fusil/], ["parry", /couteau/]]) {
    assert.match(hunts.earthHuntCue(hunt, visit(campaign).active.view.hunt), cue);
    campaign.apply(duel(reaction), duel("strike"));
  }
  assert.equal(visit(campaign).active.view.hunt.phase, "decision");
}

test("The staged Norilsk duel only grants Mira's genuine trophy at extraction", () => {
  const campaign = openDuel({ admitted: true });
  denied(campaign, duel("harvest"));
  denied(campaign, duel("spare"));
  denied(campaign, field({ kind: "interact", choice: "conclure" }));
  denied(campaign, extract);
  breakGuard(campaign);
  assert.deepEqual(trophies(campaign), []);
  campaign.apply(duel("finish"), duel("identify"), duel("harvest"));
  assert.deepEqual(trophies(campaign), []);
  denied(campaign, prepare("T-CT-20A"));
  campaign.apply(move("right"), extract);
  const archived = visit(campaign).archives[id];
  assert.equal(archived.choices["issue-duel"], "conclure");
  assert.deepEqual(trophies(campaign), [{
    id, sourceId: id, region: "Norilsk", target: "Mira Varga-Echeverría", title: "Insigne de Mira Varga-Echeverría",
  }]);
  denied(campaign, prepare(id));
  denied(campaign, prepare("T-CT-20A"));
  assert.equal(earth.inspectEarthOkavangoV171({ ...campaign.state, version: 8 }, campaign.owner).status, "invalid");
  const restored = saves.parseSaveImport(saves.exportSave({ ...campaign.save, earthV171: campaign.state }));
  assert.equal(restored.failure, null);
  assert.deepEqual(earth.inspectEarthOkavangoV171(restored.save.earthV171, campaign.owner).view.field.archives[id], archived);
  assert.deepEqual(restored.save.trophies, campaign.save.trophies);
});

test("Sparing Mira records honor and opens La disciple from the extracted report", () => {
  const campaign = openDuel();
  breakGuard(campaign);
  campaign.apply(duel("spare"));
  denied(campaign, duel("identify"));
  denied(campaign, duel("harvest"));
  denied(campaign, prepare("T-CT-20A"));
  campaign.apply(move("right"), extract);
  const report = visit(campaign).archives[id];
  assert.equal(report.hunt.phase, "honored");
  assert.equal(report.choices["issue-duel"], "honorer");
  assert.deepEqual(trophies(campaign), []);
  campaign.apply(prepare("T-CT-20A"));
  assert.equal(visit(campaign).active.contractId, "T-CT-20A");
});

test("The defeat leads to the existing cell and retreat leaves no outcome or trophy", () => {
  const campaign = openDuel();
  campaign.apply(duel("strike"), duel("strike"), duel("strike"));
  const lost = visit(campaign);
  assert.equal(lost.argos.operation.room, "cell");
  assert.equal(lost.argos.operation.capturedAtTurn, lost.last.view.turn);
  assert.equal(lost.last.view.hunt.phase, "defeated");
  assert.equal(lost.archives[id], undefined);
  assert.deepEqual(trophies(campaign), []);

  const withdrawn = openDuel();
  breakGuard(withdrawn);
  withdrawn.apply(duel("finish"), duel("identify"), duel("harvest"), field({ kind: "withdraw" }));
  const fieldView = visit(withdrawn);
  assert.equal(fieldView.last.view.stage, "withdrawn");
  assert.equal(fieldView.argos.operation, null);
  assert.equal(fieldView.archives[id], undefined);
  assert.deepEqual(trophies(withdrawn), []);
  withdrawn.apply(prepare(id));
});

test("A sealed V8 dossier retains its honor branch without an invented trophy or replay", () => {
  for (const choice of ["honorer", "conclure"]) {
    const campaign = earthArgosCampaign();
    const before = campaign.state;
    campaign.restore({
      ...before, version: 8, orders: [...before.orders, { ...prepare(id), argosCapture: true }, ...norilskOrders(choice)],
    });
    const report = visit(campaign).archives[id];
    assert.equal(campaign.state.version, 8);
    assert.equal(report.choices["issue-duel"], choice);
    assert.equal(report.argosDuel, undefined);
    assert.equal(report.hunt, undefined);
    assert.deepEqual(trophies(campaign), []);
    denied(campaign, prepare(id));
    if (choice === "honorer") campaign.apply(prepare("T-CT-20A"));
    else denied(campaign, prepare("T-CT-20A"));
    assert.equal(campaign.state.version, 8);
  }
});

test("A V9 journal cannot replace the actual duel with the previous abstract outcome", () => {
  const campaign = openDuel();
  campaign.apply(field({ kind: "withdraw" }));
  const forged = { ...campaign.state, orders: [
    ...campaign.state.orders, { ...prepare(id), argosCapture: true }, ...norilskOrders("conclure"),
  ] };
  assert.equal(earth.inspectEarthOkavangoV171(forged, campaign.owner).status, "invalid");
  const noCapture = { ...campaign.state, orders: campaign.state.orders.map(order =>
    order.argosDuel ? { ...prepare(id), argosDuel: true } : order) };
  assert.equal(earth.inspectEarthOkavangoV171(noCapture, campaign.owner).status, "invalid");
});
