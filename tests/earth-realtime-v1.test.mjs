import assert from "node:assert/strict";
import test from "node:test";
import { okavangoAdmissionV171, OWNER, qa, SHIP } from "./helpers/earth-okavango-fixture-v171.mjs";
import { argos, command, earthArgosCampaign, field, prepare } from "./helpers/earth-argos-fixture.mjs";

/**
 * Earth missions played in real time (V1): levels, hunt result → receipt, and
 * receipt → the SAME orders the button versions write into `save.earthV171`.
 */
const rt = qa.load("app/game/systems/earthRealtimeV1.ts");
const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const journal = qa.load("app/game/systems/earthFieldJournal.ts");

const DEATH = { id: rt.EARTH_REALTIME_DATA_V1.deathHonourEventId, label: "Défaite", value: -15, kind: "violation" };
const ids = (level, ...kinds) => level.mission.objectives.filter((objective) => kinds.includes(objective.kind)).map((objective) => objective.id);
const result = (outcome, completedObjectiveIds = [], honorEvents = [], elapsedSeconds = 60) =>
  ({ outcome, completedObjectiveIds, honorEvents, elapsedSeconds });

/** Commit orders one by one through the real commit, checking each is a valid successor. */
function play(state, orders, access) {
  for (const order of orders) {
    const step = earth.commitEarthOkavangoV171(state, order, access);
    assert.ok(step.accepted, JSON.stringify(order) + " · " + step.reason);
    assert.ok(earth.earthOkavangoSuccessorV171(state, step.state, access.fieldAdmission));
    state = step.state;
  }
  return state;
}
const viewOf = (state, owner) => earth.inspectEarthOkavangoV171(state, owner).view;

test("every Earth level validates in the hunt runtime and is stable for the same request", () => {
  const levels = [rt.createEarthOkavangoActionV1("papyrus"), rt.createEarthOkavangoActionV1("bank"), rt.createEarthArgosActionV1(),
    ...journal.EARTH_FIELD_ROUTES.map((contract) => rt.createEarthContractActionV1(contract.id))];
  assert.equal(levels.length, 3 + journal.EARTH_FIELD_ROUTES.length);
  for (const level of levels) assert.deepEqual(level.errors, [], level.level.id);
  assert.equal(new Set(levels.map((level) => level.level.id)).size, levels.length);
  assert.equal(rt.createEarthArgosActionV1(), rt.createEarthArgosActionV1());
  // Contracts keep their goals (scan nodes) and their target (boss name).
  const pilot = rt.createEarthContractActionV1("T-CT-04A");
  const contract = journal.earthFieldContract("T-CT-04A");
  assert.equal(pilot.mission.objectives.find((objective) => objective.kind === "scan").targetCount, contract.goals.length);
  assert.equal(pilot.mission.boss.name, rt.earthContractTargetV1(contract));
  assert.equal(pilot.mission.targetName, pilot.mission.boss.name, "le message de mise à mort nomme la cible terrestre");
  const okavango = rt.createEarthOkavangoActionV1("bank").mission;
  assert.equal(okavango.targetName, okavango.boss.name);
  assert.doesNotMatch(okavango.targetName, /Hydre/);
  assert.equal(okavango.trophy.targetName, okavango.boss.name);
  assert.equal(rt.createEarthOkavangoActionV1("bank").mission.objectives.find((objective) => objective.kind === "scan").targetCount, 3);
  assert.equal(rt.createEarthArgosActionV1().mission.objectives.find((objective) => objective.kind === "recover").targetCount, 3);
  assert.equal(rt.createEarthContractActionV1("T-CT-01B-chasse").level.roster.bossSpecies, "earth--black-maned-lion");
  assert.equal(rt.createEarthContractActionV1("nope"), null);
});

test("hunt results reduce to the button receipts", () => {
  const okavango = rt.createEarthOkavangoActionV1("papyrus");
  const scan = ids(okavango, "scan");
  assert.equal(rt.earthOkavangoActionOutcomeV1(result("success", scan), "papyrus").outcome, "returned");
  assert.equal(rt.earthOkavangoActionOutcomeV1(result("abandoned", scan), "papyrus").outcome, "returned");
  assert.equal(rt.earthOkavangoActionOutcomeV1(result("abandoned", scan, [DEATH]), "papyrus").outcome, "aborted");
  assert.equal(rt.earthOkavangoActionOutcomeV1(result("abandoned", []), "papyrus").outcome, "aborted");
  assert.equal(rt.earthOkavangoActionOutcomeV1(null, "bank").outcome, "aborted");

  const base = rt.createEarthArgosActionV1();
  const all = ids(base, "scan", "recover", "boss", "extract");
  assert.deepEqual(rt.earthArgosActionOutcomeV1(result("success", all, [], 100)),
    { mission: "argos", outcome: "escaped", gear: ["mask", "gauntlet", "arsenal"], captives: ["fauna", "hunter"], ticks: 6 });
  assert.deepEqual(rt.earthArgosActionOutcomeV1(result("success", ids(base, "boss"), [], 30)),
    { mission: "argos", outcome: "escaped", gear: [], captives: [], ticks: 2 });
  assert.equal(rt.earthArgosActionOutcomeV1(result("success", all, [], 900)).outcome, "rescued");
  assert.equal(rt.earthArgosActionOutcomeV1(result("success", all, [], 880), 30).outcome, "rescued");
  const fell = rt.earthArgosActionOutcomeV1(result("failed", ids(base, "scan"), [DEATH], 200), 15);
  assert.deepEqual(fell, { mission: "argos", outcome: "rescued", gear: [], captives: ["fauna", "hunter"], ticks: 59 });

  assert.deepEqual(rt.earthContractActionOutcomeV1(result("success"), "T-CT-04A", { surrender: "spared" }),
    { mission: "contract", contractId: "T-CT-04A", stage: "archived", choices: { surrender: "spared" } });
  assert.equal(rt.earthContractActionOutcomeV1(result("failed", [], [DEATH]), "T-CT-04A").stage, "withdrawn");
  assert.equal(rt.earthContractActionOutcomeV1(result("abandoned"), "T-CT-04A").stage, "withdrawn");
  assert.equal(rt.earthContractActionOutcomeV1(result("failed", [], [DEATH]), "T-CT-19A").stage, "captured");
  assert.equal(rt.earthContractActionOutcomeV1(result("abandoned"), "T-CT-19A").stage, "withdrawn");
});

test("Okavango: a real-time survey writes the button survey (same zone, traces, return)", () => {
  const { save } = okavangoAdmissionV171();
  const access = earth.earthOkavangoAccessV171(save, SHIP);
  assert.ok(access.allowed);
  for (const zone of ["papyrus", "bank"]) {
    const view = viewOf(null, OWNER);
    assert.equal(rt.earthOkavangoActionAvailableV1(view), true);
    const settled = rt.settleEarthRealtimeV1(null, access, { mission: "okavango", outcome: "returned", zone });
    assert.ok(settled.accepted, settled.message);
    assert.equal(earth.inspectEarthOkavangoV171(settled.state, OWNER).status, "valid");
    const after = viewOf(settled.state, OWNER);
    assert.equal(after.phase, "returned");
    assert.equal(after.zone, zone);
    assert.deepEqual([...after.traces].sort(), ["carcass", "cases", "tyres"]);
    // The button regime's landing deposit is where the survey ends, exactly as by hand.
    assert.deepEqual({ x: after.x, lane: after.lane }, { x: earth.OKAVANGO_ZONES_V171[zone].x, lane: earth.OKAVANGO_ZONES_V171[zone].lane });
    assert.equal(after.orbit, null);
    // Replaying the orders one by one is accepted by the history guard.
    play(null, earth.inspectEarthOkavangoV171(settled.state, OWNER).state.orders, access);
    // Once returned, the real-time survey is no longer offered (the buttons offer no second descent either).
    assert.equal(rt.earthOkavangoActionAvailableV1(after), false);
  }
  // With a zone already chosen by the buttons (orbit phase), the real-time survey is still offered and skips the choice.
  const chosen = play(null, [{ kind: "choose-zone", zone: "bank" }], access);
  assert.equal(rt.earthOkavangoActionAvailableV1(viewOf(chosen, OWNER)), true);
  const fromOrbit = rt.settleEarthRealtimeV1(chosen, access, { mission: "okavango", outcome: "returned", zone: "bank" });
  assert.ok(fromOrbit.accepted, fromOrbit.message);
  assert.equal(viewOf(fromOrbit.state, OWNER).phase, "returned");
  const aborted = rt.settleEarthRealtimeV1(null, access, { mission: "okavango", outcome: "aborted", zone: "bank" });
  assert.deepEqual([aborted.accepted, aborted.changed, aborted.state], [true, false, null]);
});

test("ARGOS escape: real-time receipts write the same report as the buttons", () => {
  // By hand (the existing button route): all lockers, both captives, one confirmed tick, roof.
  const hand = earthArgosCampaign();
  hand.capture();
  const op = () => hand.replay().view.field.argos.operation;
  const go = (room) => {
    const state = op();
    if ((state.room === "passage" || room === "passage") && argos.earthArgosPatrolAtPassage(state) && !state.covered) hand.apply(command({ kind: "hide" }));
    hand.apply(command({ kind: "move", room }));
  };
  hand.apply(command({ kind: "tick" }), command({ kind: "unbind" }));
  go("passage"); go("lockers");
  hand.apply(...["mask", "gauntlet", "arsenal"].map((locker) => command({ kind: "locker", locker })));
  go("lab");
  hand.apply(command({ kind: "free", captive: "fauna" }), command({ kind: "free", captive: "hunter" }));
  go("passage"); go("control"); hand.apply(command({ kind: "door" })); go("roof"); hand.apply(command({ kind: "exit" }));
  const handReport = hand.replay().view.field.argos;

  const live = earthArgosCampaign();
  live.capture();
  const before = live.replay().view;
  assert.equal(rt.earthArgosActionAvailableV1(before), true);
  const receipt = rt.earthArgosActionOutcomeV1(result("success", ids(rt.createEarthArgosActionV1(), "scan", "recover", "boss", "extract"), [], 20));
  const settled = rt.settleEarthRealtimeV1(live.state, live.access, receipt);
  assert.ok(settled.accepted, settled.message);
  live.restore(settled.state);
  const liveReport = live.replay().view.field.argos;
  assert.deepEqual(liveReport.report, handReport.report);
  assert.equal(liveReport.honorLoss, handReport.honorLoss);
  assert.equal(liveReport.operation, null);

  // Rescue: the clan's clock runs out; nothing taken back, captives freed, as with 60 button ticks.
  const rescueHand = earthArgosCampaign();
  rescueHand.capture();
  rescueHand.apply(command({ kind: "unbind" }), command({ kind: "move", room: "passage" }));
  const opr = rescueHand.replay().view.field.argos.operation;
  if (opr.room !== "passage") rescueHand.apply(command({ kind: "hide" }), command({ kind: "move", room: "passage" }));
  rescueHand.apply(command({ kind: "move", room: "lab" }), command({ kind: "free", captive: "fauna" }), command({ kind: "free", captive: "hunter" }),
    ...Array.from({ length: 60 }, () => command({ kind: "tick" })));
  const rescueLive = earthArgosCampaign();
  rescueLive.capture();
  const fell = rt.earthArgosActionOutcomeV1(result("failed", ids(rt.createEarthArgosActionV1(), "scan"), [DEATH], 300));
  const rescued = rt.settleEarthRealtimeV1(rescueLive.state, rescueLive.access, fell);
  assert.ok(rescued.accepted, rescued.message);
  rescueLive.restore(rescued.state);
  assert.deepEqual(rescueLive.replay().view.field.argos.report, rescueHand.replay().view.field.argos.report);
  assert.equal(rescueLive.replay().view.field.argos.report.outcome, "rescued");
  assert.equal(rescueLive.replay().view.field.argos.report.honorLoss, 175);
});

test("contracts: withdrawal, archive with choices, the ARGOS duel and its capture are the button results", () => {
  const campaign = earthArgosCampaign();
  // Withdrawal equals the buttons' prepare + withdraw.
  const withdrawn = rt.settleEarthRealtimeV1(campaign.state, campaign.access,
    rt.earthContractActionOutcomeV1(result("abandoned"), "T-CT-04A"));
  assert.ok(withdrawn.accepted, withdrawn.message);
  const byHand = play(campaign.state, [prepare("T-CT-04A"), field({ kind: "withdraw" })], campaign.access);
  assert.deepEqual(withdrawn.state, byHand);

  // Archive: every goal, the briefing choice, extraction at a contract exit, no alert raised.
  assert.deepEqual(rt.earthContractChoicesV1("T-CT-04A").map((choice) => choice.goalId), ["surrender"]);
  const archived = rt.settleEarthRealtimeV1(campaign.state, campaign.access,
    rt.earthContractActionOutcomeV1(result("success"), "T-CT-04A", { surrender: "spared" }));
  assert.ok(archived.accepted, archived.message);
  const record = viewOf(archived.state, campaign.owner).field.archives["T-CT-04A"];
  const contract = journal.earthFieldContract("T-CT-04A");
  assert.equal(record.stage, "archived");
  assert.deepEqual(record.completed, contract.goals.map((goal) => goal.id));
  assert.deepEqual(record.choices, { surrender: "spared" });
  assert.equal(record.alert, 0);
  assert.equal(rt.earthContractActionAvailableV1(viewOf(archived.state, campaign.owner), "T-CT-04A"), false);

  // ARGOS duel honoured: the hunt ends « honored », the issue is recorded as by the duel buttons.
  const honoured = rt.settleEarthRealtimeV1(campaign.state, campaign.access,
    rt.earthContractActionOutcomeV1(result("success"), "T-CT-19A", { "issue-duel": "honorer" }));
  assert.ok(honoured.accepted, honoured.message);
  const duel = viewOf(honoured.state, campaign.owner).field.archives["T-CT-19A"];
  assert.equal(duel.hunt.phase, "honored");
  assert.equal(duel.choices["issue-duel"], "honorer");
  assert.equal(honoured.state.version, 9);

  // Death in the duel contract is the buttons' capture: the escape starts in the cell.
  const captured = rt.settleEarthRealtimeV1(campaign.state, campaign.access,
    rt.earthContractActionOutcomeV1(result("failed", [], [DEATH]), "T-CT-19A"));
  assert.ok(captured.accepted, captured.message);
  const cell = viewOf(captured.state, campaign.owner).field.argos.operation;
  assert.equal(cell.kind, "escape");
  assert.equal(cell.room, "cell");
  assert.equal(cell.freed, false);

  // Refusals leave the register untouched.
  const refused = rt.settleEarthRealtimeV1(archived.state, campaign.access,
    rt.earthContractActionOutcomeV1(result("success"), "T-CT-04A", { surrender: "spared" }));
  assert.equal(refused.accepted, false);
  assert.equal(refused.state, archived.state);
  // A corrupt register is never overwritten (the buttons refuse it too).
  const corrupt = rt.settleEarthRealtimeV1({ version: 7, owner: campaign.owner, orders: "x" }, campaign.access,
    rt.earthContractActionOutcomeV1(result("abandoned"), "T-CT-05A"));
  assert.equal(corrupt.accepted, false);
});
