import assert from "node:assert/strict";
import test from "node:test";
import { saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture, argos, captureOrders, command, earth, earthArgosCampaign, field, move, prepare } from "./helpers/earth-argos-fixture.mjs";

const wait = command({ kind: "tick" });
const action = kind => command({ kind });
const locker = id => command({ kind: "locker", locker: id });
const free = id => command({ kind: "free", captive: id });
const operation = campaign => campaign.replay().view.field.argos.operation;
function go(campaign, room) {
  const state = operation(campaign);
  if ((state.room === "passage" || room === "passage") && argos.earthArgosPatrolAtPassage(state) && !state.covered) {
    campaign.apply(action("hide"));
  }
  campaign.apply(command({ kind: "move", room }));
  assert.equal(operation(campaign)?.room, room);
}
function startEscape(campaign) {
  campaign.apply(action("unbind"));
  go(campaign, "passage");
}
function roof(campaign) {
  go(campaign, "control");
  campaign.apply(action("door"));
  go(campaign, "roof");
}

test("Armed Norilsk patrol fire captures at zero health, independently of surveillance", () => {
  const campaign = earthArgosCampaign();
  const denied = order => assert.equal(earth.commitEarthOkavangoV171(campaign.state, order, campaign.access).accepted, false);
  denied(wait);
  campaign.apply(prepare("T-CT-19A"));
  assert.equal(campaign.state.version, 9);
  campaign.apply(field({ kind: "withdraw" }));
  assert.equal(operation(campaign), null);
  assert.equal(campaign.replay().view.field.last.view.stage, "withdrawn");

  campaign.apply(prepare("T-CT-19A"), move("right"), move("right"), ...Array.from({ length: 14 }, () => field({ kind: "wait" })));
  assert.equal(operation(campaign), null);
  assert.equal(campaign.replay().view.field.last.view.stage, "withdrawn");
  assert.equal(campaign.replay().view.field.last.view.argosHealth, 100);
  campaign.capture();
  const { last, argos: journal, archives } = campaign.replay().view.field;
  assert.equal(last.view.argosHealth, 0);
  assert.equal(last.view.stage, "captured");
  assert.equal(journal.operation.room, "cell");
  assert.equal(journal.operation.capturedAtTurn, last.view.turn);
  assert.equal(archives["T-CT-19A"], undefined);
  denied(prepare("T-CT-05A"));
  denied(field({ kind: "extract" }));
  denied(action("exit"));
  denied(command({ kind: "move", room: "passage" }));
  assert.equal(earth.inspectEarthOkavangoV171({ ...campaign.state, version: 7 }, campaign.owner).status, "invalid");
  assert.equal(earth.inspectEarthOkavangoV171(campaign.state, "2026-11-23T01:00:00.000Z").status, "invalid");
});

test("An intact V7 Norilsk route keeps its historical withdrawal after the update", () => {
  const campaign = earthArgosCampaign();
  const w = field({ kind: "wait" });
  const historical = { ...campaign.state, orders: [...campaign.state.orders, prepare("T-CT-19A"),
    ...captureOrders(), ...Array.from({ length: 12 }, () => w)] };
  const replay = earth.inspectEarthOkavangoV171(historical, campaign.owner);
  assert.equal(replay.status, "valid");
  assert.equal(replay.view.field.last.view.stage, "withdrawn");
  assert.equal(replay.view.field.last.view.argosHealth, undefined);
  assert.equal(replay.view.field.argos.operation, null);
});

test("All three lockers, freed captives and the roof survive an owner-bound round-trip", () => {
  const campaign = earthArgosCampaign();
  campaign.capture();
  startEscape(campaign);
  go(campaign, "lockers");
  campaign.apply(locker("mask"), locker("gauntlet"), locker("arsenal"));
  go(campaign, "lab");
  campaign.apply(free("fauna"), free("hunter"));
  assert.equal(earth.commitEarthOkavangoV171(campaign.state, free("hunter"), campaign.access).accepted, false);
  campaign.apply(wait);
  assert.equal(operation(campaign).seconds, 15);
  go(campaign, "passage");
  roof(campaign);
  campaign.apply(action("exit"));
  const report = campaign.replay().view.field.argos.report;
  assert.equal(report.outcome, "escaped");
  assert.deepEqual(report.gear, ["mask", "gauntlet", "arsenal"]);
  assert.deepEqual(report.captives, ["fauna", "hunter"]);
  assert.equal(report.honorLoss, 0);
});

test("Clan comes at fifteen minutes, abandoned tech is recoverable, and the debt is assessed once", () => {
  const campaign = earthArgosCampaign();
  campaign.capture();
  campaign.apply(...Array.from({ length: 59 }, () => wait));
  assert.equal(operation(campaign).seconds, 885);
  campaign.apply(wait);
  const before = campaign.replay().view.field.argos;
  assert.equal(before.operation, null);
  assert.equal(before.report.seconds, 900);
  assert.equal(before.report.outcome, "rescued");
  assert.equal(before.honorLoss, 175);
  assert.deepEqual(before.report.abandoned, ["gauntlet", "arsenal"]);
  assert.equal(earth.commitEarthOkavangoV171(campaign.state, wait, campaign.access).accepted, false);
  assert.equal(earth.commitEarthOkavangoV171(campaign.state, prepare("T-CT-19A"), campaign.access).accepted, false);
  campaign.apply(action("recover"));
  go(campaign, "control");
  go(campaign, "passage");
  go(campaign, "lockers");
  campaign.apply(locker("gauntlet"), locker("arsenal"));
  go(campaign, "passage");
  go(campaign, "control");
  go(campaign, "roof");
  campaign.apply(action("exit"));
  const after = campaign.replay().view.field.argos;
  assert.deepEqual(argos.earthArgosRemainingGear(after.report), []);
  assert.deepEqual(after.report.recoveredLater, ["gauntlet", "arsenal"]);
  assert.equal(after.honorLoss, before.honorLoss);
  assert.equal(earth.commitEarthOkavangoV171(campaign.state, action("recover"), campaign.access).accepted, false);
});

test("The campaign write charges confirmed ARGOS losses once and retries a failed write safely", () => {
  const campaign = earthArgosCampaign({ fixture: admittedEarthArgosFixture(), admitted: true });
  campaign.capture();
  campaign.apply(...Array.from({ length: 59 }, () => wait));
  let refuse = false;
  const disk = new Map();
  const storage = {
    getItem: key => disk.get(key) ?? null,
    setItem(key, value) { if (refuse && key === saves.SAVE_STORAGE_KEY) throw Error("quota"); disk.set(key, value); },
    removeItem: key => disk.delete(key),
  };
  const checked = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state }, storage);
  assert.ok(checked.persisted, checked.failure);
  campaign.apply(wait);
  const requested = { ...checked.save, earthV171: campaign.state };
  refuse = true;
  const failed = saves.writeSaveWithStatus(requested, storage);
  assert.equal(failed.persisted, false);
  assert.equal(saves.loadSave(storage).profile.honor, checked.save.profile.honor);
  refuse = false;
  const settled = saves.writeSaveWithStatus(requested, storage);
  assert.ok(settled.persisted, settled.failure);
  assert.equal(settled.save.profile.honor, checked.save.profile.honor - 175);
  assert.deepEqual(saves.loadSave(storage).earthV171, settled.save.earthV171);
  const repeated = saves.writeSaveWithStatus(settled.save, storage);
  assert.ok(repeated.persisted, repeated.failure);
  assert.equal(repeated.save.profile.honor, settled.save.profile.honor);
});
