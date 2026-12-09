import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/systems/clanWarOperationsV115';",
  "export * from './app/game/systems/clanWarBibleV6';",
  "export * from './app/game/systems/clanWarAssaultTacticsV235';",
  "export * from './app/game/systems/clanWarOpenBacklogV140';",
  "export * from './app/game/systems/clanWarParallelModesV136';",
].join("\n"), resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules = api.DEFAULT_WAR_RULES_V6;
function begin(count = 2) {
  const initial = api.createWarOperationsV115(rules);
  for (const territory of rules.territories) for (let index = 0; index <= initial.teams.length - count; index++) {
    const ids = initial.teams.slice(index, index + count).map(team => team.id);
    if (api.warMissionEligibleV115(initial, rules, territory.id, ids)) continue;
    const result = api.beginWarOperationV115(initial, "assault", territory.id, ids, rules, 1000);
    assert.equal(result.accepted, true, result.message);
    return result.state;
  }
  throw new Error("No genuine affordable assault fixture");
}
const withArena = (state, patch) => ({ ...state, active: { ...state.active, assault: { ...state.active.assault, ...patch } } });

test("queued reserves spend AP once at their actual admission, never when planned", () => {
  let state = withArena(begin(), { ap: 0 });
  const id = state.active.teamIds[0], team = state.teams.find(team => team.id === id);
  const cost = api.warAssaultDeploymentCostV235(rules.units.find(unit => unit.id === team.unitId).commandPoints);
  const before = structuredClone(state), queued = api.queueWarAssaultDeploymentV235(state, id, rules);
  assert.equal(queued.accepted, true, queued.message);
  assert.equal(queued.state.active.assault.ap, 0);
  assert.equal(queued.state.rav, before.rav);
  assert.deepEqual(state, before, "planning is immutable");
  state = queued.state;
  let deployments = 0;
  for (let n = 0; n < 10 && !state.active.assault.launched.includes(id); n++) {
    const availableAp = state.active.assault.ap;
    const stepped = api.stepAssaultV115(state, rules);
    assert.equal(stepped.accepted, true, stepped.message);
    if (availableAp < cost) {
      assert.equal(stepped.state.active.assault.launched.includes(id), false);
      assert.equal(stepped.state.active.assault.ap, availableAp + 9);
    } else {
      assert.deepEqual(stepped.assaultStep.deployedTeamIds, [id]);
      assert.equal(stepped.state.active.assault.ap, availableAp - cost + 9);
      deployments++;
    }
    state = stepped.state;
  }
  assert.equal(deployments, 1);
  assert.equal(state.active.assault.actors.filter(actor => actor.teamId === id).length, 1);
  assert.deepEqual(state.active.assault.deploymentQueue, []);
  assert.equal(api.deployAssaultUnitV115(state, id, rules).accepted, false);
  assert.equal(state.rav, before.rav);
});

test("a held arrival lane delays the next squad without charging it or overtaking the queue", () => {
  let state = withArena(begin(), { ap: 100 });
  const [first, second] = state.active.teamIds;
  state = api.deployAssaultUnitV115(state, first, rules).state;
  assert.equal(api.deployAssaultUnitV115(state, second, rules).accepted, false, "manual deployment cannot stack at x=5");
  state = api.orderWarAssaultHoldV136(state, first, rules).state;
  state = api.queueWarAssaultDeploymentV235(state, second, rules).state;
  assert.equal(api.warAssaultArrivalClearV235(state.active.assault), false);
  const ap = state.active.assault.ap;
  const waiting = api.stepAssaultV115(state, rules);
  assert.deepEqual(waiting.assaultStep.deployedTeamIds, []);
  assert.equal(waiting.state.active.assault.ap, Math.min(100, ap + 9));
  assert.deepEqual(waiting.state.active.assault.deploymentQueue, [second]);
  state = waiting.state;
  for (let n = 0; n < 6 && !state.active.assault.launched.includes(second); n++) state = api.stepAssaultV115(state, rules).state;
  assert(state.active.assault.launched.includes(second));
  const actors = state.active.assault.actors.filter(actor => actor.side === "ally");
  assert.equal(actors.length, 2);
  assert.notEqual(actors[0].x, actors[1].x);
});

test("deployment queue round-trips, rejects forged reservations and cancels without a refund", () => {
  const initial = begin(), [first, second] = initial.active.teamIds;
  const queued = api.queueWarAssaultDeploymentV235(initial, first, rules).state;
  const twice = api.queueWarAssaultDeploymentV235(queued, second, rules).state;
  assert.deepEqual(twice.active.assault.deploymentQueue, [first, second]);
  assert.equal(api.deployAssaultUnitV115(withArena(twice, { ap: 100 }), second, rules).accepted, false);
  assert.equal(api.queueWarAssaultDeploymentV235(twice, first, rules).accepted, false);
  assert.equal(api.queueWarAssaultDeploymentV235(twice, "foreign-team", rules).accepted, false);
  const restored = api.readWarOperationsV115(JSON.stringify(twice), rules);
  assert(restored);
  assert.deepEqual(restored.active.assault.deploymentQueue, [first, second]);
  const cancelled = api.cancelWarAssaultDeploymentV235(restored, first, rules);
  assert.equal(cancelled.accepted, true);
  assert.equal(cancelled.state.active.assault.ap, restored.active.assault.ap);
  assert.equal(cancelled.state.rav, restored.rav);
  assert.deepEqual(cancelled.state.active.assault.deploymentQueue, [second]);
  assert.equal(api.cancelWarAssaultDeploymentV235(cancelled.state, first, rules).accepted, false);
  for (const deploymentQueue of [[first, first], ["foreign-team"], "invalid"]) {
    assert.equal(api.readWarOperationsV115(JSON.stringify(withArena(twice, { deploymentQueue })), rules), null);
  }
  const deployed = api.deployAssaultUnitV115(withArena(initial, { ap: 100 }), first, rules).state;
  assert.equal(api.readWarOperationsV115(JSON.stringify(withArena(deployed, { deploymentQueue: [first] })), rules), null);
  assert(api.readWarOperationsV115(JSON.stringify(initial), rules), "older battles without a queue remain readable");
});

test("wave forecast follows the finite source budget, delayed entry and historical admission floor", () => {
  const state = begin();
  const plan = api.planWarAssaultWavesV140(state.active.targetId, rules);
  assert(plan.length);
  const initial = api.warAssaultBriefV235(state.active, rules);
  assert.equal(initial.exchangesRemaining, 95);
  assert.equal(initial.waves.total, Math.min(plan.length, api.warAssaultWaveProfileV140(state.active.targetId, rules).maximumWaves));
  const blocked = { ...state.active, tick: plan[0].turn, assault: { ...state.active.assault,
    reinforcementsSinceTick: 1, actors: [{ id: "waiting", side: "rival", teamId: null, unitId: plan[0].unitId, x: 95, hp: 10 }] } };
  const brief = api.warAssaultBriefV235(blocked, rules);
  assert.equal(brief.waves.waiting, true);
  assert.equal(brief.waves.next.id, plan[0].id);
  const step = api.stepAssaultV115({ ...state, active: blocked }, rules);
  assert.equal(step.state.active.assault.wavesIssued, 0);
  assert.equal(api.warAssaultBriefV235(step.state.active, rules).waves.next.id, plan[0].id);
  const legacy = { ...blocked, tick: 40, assault: { ...blocked.assault, actors: [], reinforcementsSinceTick: undefined } };
  assert(api.warAssaultBriefV235(legacy, rules).waves.remaining.every(wave => wave.turn > 40));
  const last = { ...state.active, tick: 94, assault: { ...state.active.assault, reinforcementsSinceTick: 95 } };
  assert.equal(api.warAssaultBriefV235(last, rules).urgency, "critical");
  assert.equal(api.warAssaultBriefV235(last, rules).exchangesRemaining, 1);
  assert.equal(api.warAssaultBriefV235(last, rules).waves.total, 0);
  const finished = api.stepAssaultV115({ ...state, active: last }, rules);
  assert.equal(finished.state.active, null);
  assert.equal(finished.state.reports[0].outcome, "defeat", "no victory merely for having no remaining wave");
});

test("direct concentrated fire carries the real damage receipt for visual effects", () => {
  let state = withArena(begin(1), { ap: 100 });
  const id = state.active.teamIds[0];
  state = api.deployAssaultUnitV115(state, id, rules).state;
  const ally = state.active.assault.actors[0];
  const target = { id: "real-target", teamId: null, unitId: ally.unitId, side: "rival", x: ally.x + 3, hp: 40 };
  state = withArena(state, { actors: [ally, target] });
  const result = api.issueWarAssaultSpecialV117(state, id, rules);
  assert.equal(result.accepted, true, result.message);
  const after = result.state.active.assault.actors.find(actor => actor.id === target.id);
  assert.deepEqual(result.assaultStep.shots, [{ attackerId: ally.id, targetId: target.id, damage: target.hp - after.hp }]);
  assert.equal(result.state.active.assault.ap, state.active.assault.ap - 20);
  assert.equal(result.state.active.tick, state.active.tick, "visual receipt never invents an extra exchange");
  assert.equal(api.issueWarAssaultSpecialV117(result.state, id, rules).accepted, false);
});

test("retreat preserves real casualties and releases queued identities without rewarding them", () => {
  let state = withArena(begin(), { ap: 100 });
  const [first, second] = state.active.teamIds;
  state = api.deployAssaultUnitV115(state, first, rules).state;
  const ally = { ...state.active.assault.actors[0], x: 50, hp: 1 };
  const enemy = { id: "actual-enemy", teamId: null, unitId: ally.unitId, side: "rival", x: 53, hp: 40 };
  state = api.queueWarAssaultDeploymentV235(withArena(state, { actors: [ally, enemy], ap: 0 }), second, rules).state;
  const untouchedReserve = structuredClone(state.teams.find(team => team.id === second));
  const advanced = api.stepAssaultV115(state, rules);
  assert(advanced.state.active.assault.fallen.includes(first));
  assert(!advanced.state.active.assault.launched.includes(second));
  const retreat = api.leaveWarOperationV115(advanced.state, rules);
  assert.equal(retreat.accepted, true);
  assert.equal(retreat.state.active, null);
  assert.equal(retreat.state.reports[0].outcome, "retreat");
  assert.equal(retreat.state.reports[0].woundedIds.length, 1);
  assert(retreat.state.teams.find(team => team.id === first).members.some(member => member.status === "wounded"));
  assert.deepEqual(retreat.state.teams.find(team => team.id === second), untouchedReserve);
  assert.equal(retreat.state.rav, state.rav);
  assert.equal(retreat.state.assignments[second], undefined);
  assert.equal(api.leaveWarOperationV115(retreat.state, rules).accepted, false);
});

test("base-impact effects report the clipped loss of real fortification hit points", () => {
  const initial = begin(1);
  const enemy = { id: "bastion-attacker", teamId: null, unitId: initial.teams[0].unitId, side: "rival", x: 6, hp: 30 };
  const state = withArena(initial, { ownBase: 2, actors: [enemy] });
  const result = api.stepAssaultV115(state, rules);
  assert.equal(result.state.active, null);
  assert.deepEqual(result.assaultStep.baseDamage, { own: 2, rival: 0 });
  assert.equal(result.assaultStep.field.assault.ownBase, 0);
});

test("pause and single-step keys respect control focus, modifiers and the paused state", () => {
  const key = (key, options = {}) => api.warAssaultKeyboardV235({ key, paused: false, ...options });
  assert.equal(key(" "), "pause");
  assert.equal(key("n"), null);
  assert.equal(key("n", { paused: true }), "step");
  assert.equal(key("4"), 3);
  for (const flag of ["editing", "blocked", "repeat", "isComposing", "ctrlKey", "altKey", "metaKey"]) {
    assert.equal(key(" ", { [flag]: true }), null, flag);
    assert.equal(key("n", { paused: true, [flag]: true }), null, flag);
  }
});
