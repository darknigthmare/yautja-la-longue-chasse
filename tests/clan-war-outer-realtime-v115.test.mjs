import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

/**
 * V115 Outer Ops led in person (2026-12-06): a sortie played in the hunt engine
 * replaces the timed resolution of that one order — exactly once, timer stopped.
 */
const bundle = await build({
  stdin: {
    contents: "export * from './app/game/systems/clanWarOuterRealtimeV115'; export * from './app/game/systems/clanWarOperationsV115'; export * from './app/game/systems/clanWarBibleV6';",
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
  loader: { ".json": "json" },
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules = api.DEFAULT_WAR_RULES_V6;
const START = 50000;

function dispatched(focus) {
  const state = api.createWarOperationsV115(rules);
  const ids = [state.teams[0].id];
  const target = rules.territories.find((t) => t.id !== state.baseId && !api.warMissionEligibleV115(state, rules, t.id, ids))?.id;
  assert.ok(target);
  const opened = api.beginWarOperationV115(state, "outer", target, ids, rules, START, focus);
  assert.equal(opened.accepted, true, opened.message);
  return { live: opened.state, order: opened.state.outer[0], ids, target };
}
const RESULT = (outcome, dishonour = 0) => ({ outcome, dishonour });

test("each outer focus maps to the field kind named in the data file", () => {
  for (const focus of ["recon", "intercept", "escort"]) {
    const { order } = dispatched(focus);
    const choice = api.clanWarOuterRealtimeChoiceV115(order, START + 1);
    assert.deepEqual(choice, { via: "field", kind: api.CLAN_WAR_OUTER_REALTIME_DATA_V115.kindByFocus[focus] });
  }
});

test("a recalled or already due order cannot be led in person", () => {
  const { live, order } = dispatched("recon");
  assert.equal(api.clanWarOuterRealtimeChoiceV115(order, order.dueAt), null);
  const recalled = api.recallWarOuterMissionV116(live, order.id, START + 1000, rules);
  assert.equal(recalled.accepted, true, recalled.message);
  assert.equal(api.clanWarOuterRealtimeChoiceV115(recalled.state.outer[0], START + 2000), null);
  const refused = api.settleWarOuterRealtimeV115(recalled.state, rules, order.id, RESULT("victory"), START + 2000);
  assert.equal(refused.accepted, false);
  assert.equal(refused.state, recalled.state);
});

test("a victory closes the order once, stops the timer and applies the focus effect", () => {
  const { live, order, ids, target } = dispatched("recon");
  const done = api.settleWarOuterRealtimeV115(live, rules, order.id, RESULT("victory"), START + 5000);
  assert.equal(done.accepted, true, done.message);
  assert.equal(done.state.outer.length, 0, "timer stopped: the order left the outer queue");
  assert.equal(done.state.assignments[ids[0]], undefined);
  assert.ok(done.state.intelIds.includes(target));
  const report = done.state.reports.at(-1);
  assert.equal(report.id, order.id);
  assert.equal(report.mode, "outer");
  assert.equal(report.focus, "recon");
  assert.equal(report.outcome, "victory");
  assert.ok(report.sourceIds.includes(api.CLAN_WAR_OUTER_REALTIME_DATA_V115.sourceId));
  // Second settle and the timed settle both find nothing.
  assert.equal(api.settleWarOuterRealtimeV115(done.state, rules, order.id, RESULT("victory"), START + 6000).accepted, false);
  assert.equal(api.settleWarOuterOpsV115(done.state, order.dueAt + 1, rules).accepted, false);
  assert.equal(done.state.reports.filter((item) => item.id === order.id).length, 1);
  assert.deepEqual(api.readWarOperationsV115(JSON.stringify(done.state), rules), done.state);
});

test("a defeat wounds one identified fighter; a retreat gives no XP and no wound", () => {
  const lost = dispatched("intercept");
  const defeat = api.settleWarOuterRealtimeV115(lost.live, rules, lost.order.id, RESULT("defeat", 2), START + 5000);
  assert.equal(defeat.accepted, true);
  assert.equal(defeat.state.reports.at(-1).woundedIds.length, 1);
  assert.equal(defeat.state.pressure[lost.target] ?? 0, lost.live.pressure[lost.target] ?? 0);
  assert.ok(defeat.state.reports.at(-1).engagementLog.some((line) => line.includes("2")));

  const back = dispatched("escort");
  const retreat = api.settleWarOuterRealtimeV115(back.live, rules, back.order.id, RESULT("retreat"), START + 5000);
  assert.equal(retreat.accepted, true);
  const report = retreat.state.reports.at(-1);
  assert.equal(report.outcome, "retreat");
  assert.equal(report.woundedIds.length, 0);
  assert.deepEqual(retreat.state.teams.find((t) => t.id === back.ids[0]), back.live.teams.find((t) => t.id === back.ids[0]));
  assert.equal(retreat.state.escortedIds.includes(back.target), false);
});

test("unknown orders, bad results and bad clocks are rejected without change", () => {
  const { live, order } = dispatched("escort");
  for (const [id, result, now] of [["MADE-UP", RESULT("victory"), START + 1], [order.id, RESULT("win"), START + 1],
    [order.id, RESULT("victory"), -1], [order.id, RESULT("victory"), order.dueAt]]) {
    const out = api.settleWarOuterRealtimeV115(live, rules, id, result, now);
    assert.equal(out.accepted, false);
    assert.equal(out.state, live);
  }
});
