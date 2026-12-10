import assert from "node:assert/strict";
import test from "node:test";
import { beginAssaultV241 } from "../scripts/qa-clan-war-assault-v241.mjs";
import { loadAssaultV242, runAssaultV242, runCrossingRecoveryV242 } from "../scripts/qa-clan-war-assault-v242.mjs";
const api = await loadAssaultV242(), rules = api.DEFAULT_WAR_RULES_V6;
const save = state => { const result = api.readWarOperationsV115(JSON.stringify(state), rules); assert(result, "native reader"); return result; };
const apply = update => { assert(update.accepted, update.message); return save(update.state); };
let liaisonRoute, crossingRoute, recoveryRoute;
const liaison = () => liaisonRoute ??= runAssaultV242(api, "CW120-A-OR-015");
const crossing = () => crossingRoute ??= runAssaultV242(api, "CW120-A-OR-009");
const recovery = () => recoveryRoute ??= runCrossingRecoveryV242(api);
function begin(id = "CW120-A-OR-015", units = ["W3-U01", "W3-U20", "W3-U07"]) {
  return beginAssaultV241(api, id, units).state;
}
// Reducer boundary fixtures only. Native routes above do not alter these fields.
function atNode(state, id, nodeId) {
  state = structuredClone(state); const arena = state.active.assault, map = api.warAssaultLayoutV238(arena.mapV238.layoutId);
  const actor = arena.actors.find(actor => actor.id === id), position = api.warAssaultNodePositionV238(map, nodeId);
  actor.assaultPositionV238 = position; actor.x = api.warAssaultPointV238(map, position).x; return save(state);
}
function atTick(state, tick) {
  state = structuredClone(state); state.clock += tick - state.active.tick; state.active.tick = tick; state.active.assault.mapV238.elapsedV239 = tick; return save(state);
}
function deployed() {
  let state = begin(); state.active.assault.ap = 100;
  for (const id of state.active.teamIds) { state = apply(api.deployAssaultUnitV115(state, id, rules)); state = atNode(state, id, "approach"); }
  state.active.assault.ap = 100; return save(state);
}

test("source contracts add two separate maps and require real liaison roles without local recruitment", () => {
  assert.match(api.warAssaultScenarioV238("CW120-A-OR-015").operation.missionType, /poste isolé/);
  assert.match(api.warAssaultScenarioV238("CW120-A-OR-009").operation.missionType, /Dernière traversée/);
  const state = begin(), arena = state.active.assault, local = api.warAssaultLocalActorsV242(arena)[0];
  assert(local && local.teamId === null && local.unitId === "W3-U05");
  assert.equal(arena.actors.length, 0); assert(!state.teams.some(team => team.id === local.id));
  assert.equal(arena.mapV238.liaisonV242.memberIds.length, rules.units.find(unit => unit.id === "W3-U05").fullMembers);
  const initial = api.createWarOperationsV115(rules), site = rules.territories.find(site => site.id !== initial.baseId);
  initial.teams = [api.createWarTeamV6("W3-U20", "artisan-only", rules)];
  assert.match(api.warAssaultScenarioIssueV238(initial, site.id, ["artisan-only"], "CW120-A-OR-015", rules), /U01|U05|U28/);
});

test("a missing source U05 rejects liaison creation, launch and saved-field validation without inventing occupants", () => {
  const started = beginAssaultV241(api, "CW120-A-OR-015", ["W3-U01", "W3-U20", "W3-U07"]);
  const incompleteRules = { ...rules, units: rules.units.filter(unit => unit.id !== "W3-U05") };
  assert.equal(api.createWarAssaultLiaisonV242(incompleteRules), null);
  const update = api.beginWarOperationV115(started.initial, "assault", started.target, started.ids, incompleteRules, 0, "recon", null, undefined, "CW120-A-OR-015");
  assert.equal(update.accepted, false); assert.match(update.message, /source U05 manque/); assert.equal(update.state, started.initial);
  const arena = started.state.active.assault;
  assert.equal(api.validWarAssaultLiaisonV242(arena.mapV238, started.state, incompleteRules, arena), false);
  assert.equal(api.readWarOperationsV115(JSON.stringify(started.state), incompleteRules), null);
});

test("garrison contact needs the correct visible role at the actual post and two uninterrupted exchanges", () => {
  let state = deployed(), [scout, artisan] = state.active.teamIds;
  assert(!api.commandWarAssaultPostV238(state, scout, "contact-guet", rules).accepted);
  state = atNode(state, artisan, "garrison"); assert(!api.commandWarAssaultPostV238(state, artisan, "contact-guet", rules).accepted);
  state = atNode(state, artisan, "approach"); state = atNode(state, scout, "garrison");
  const ap = state.active.assault.ap;
  state = apply(api.commandWarAssaultPostV238(state, scout, "contact-guet", rules)); assert.equal(state.active.assault.ap, ap - 4);
  state = apply(api.stepAssaultV115(state, rules)); assert.equal(state.active.assault.mapV238.liaisonV242.contactedAtElapsed, null);
  state = apply(api.stepAssaultV115(state, rules));
  assert.equal(state.active.assault.mapV238.liaisonV242.contactedAtElapsed, 2);
  assert.equal(state.active.assault.mapV238.liaisonV242.contactedByTeamId, scout);
  assert.equal(state.teams.length, 3);
});

test("a past contact never exposes current garrison health or activity through opaque terrain", () => {
  let state = structuredClone(liaison().snapshots.find(state => state.active.tick === 45));
  assert(state.active.assault.mapV238.liaisonV242.contactedAtElapsed !== null);
  for (const id of state.active.teamIds) state = atNode(state, id, "entry");
  assert.equal(api.warAssaultLocalVisibleV242(state.active.assault, rules), false);
  state = atNode(state, state.active.teamIds[1], "guet");
  assert.equal(api.warAssaultLocalVisibleV242(state.active.assault, rules), true);
  state.active.assault.mapV238.liaisonV242.hp = 0; // Visibility fixture only; a real death settles the mission below.
  assert.equal(api.warAssaultLocalVisibleV242(state.active.assault, rules), true);
  assert.deepEqual(api.warAssaultLocalActorsV242(state.active.assault), []);
});

test("emission, propagation and reception are separate; an operator must wait at the receiving relay", () => {
  let state = structuredClone(liaison().snapshots.find(state => state.active.tick === 45));
  state = atTick(state, 40); const scout = state.active.teamIds[1]; state = atNode(state, scout, "receiver");
  const refused = api.commandWarAssaultPostV238(state, scout, "receive-link", rules); assert(!refused.accepted); assert.match(refused.message, /propagation/);
  state = apply(api.stepAssaultV115(state, rules)); assert(!api.commandWarAssaultPostV238(state, scout, "receive-link", rules).accepted);
  state = apply(api.stepAssaultV115(state, rules));
  state = apply(api.commandWarAssaultPostV238(state, scout, "receive-link", rules));
  state = apply(api.stepAssaultV115(state, rules)); assert.equal(state.active.assault.mapV238.liaisonV242.receivedAtElapsed, null);
  state = apply(api.stepAssaultV115(state, rules)); assert.equal(state.active.assault.mapV238.liaisonV242.receivedAtElapsed, 44);
});

test("the local garrison exchanges real damage and its loss settles once without a new owned patient or replacement", () => {
  let state = structuredClone(liaison().snapshots.find(state => state.active.tick === 15));
  const rival = state.active.assault.actors.find(actor => actor.side === "rival"); assert(rival);
  state = atNode(state, rival.id, "garrison"); state.active.assault.mapV238.liaisonV242.hp = 1; state = save(state);
  const beforeTeams = state.teams.length, update = api.stepAssaultV115(state, rules); assert(update.accepted);
  const localId = "or015-local-guet";
  assert(update.assaultStep.shots.some(shot => shot.attackerId === localId));
  assert(update.assaultStep.shots.some(shot => shot.targetId === localId && shot.damage > 0));
  state = save(update.state); assert.equal(state.active, null); assert.equal(state.reports.at(-1).outcome, "defeat");
  assert.equal(state.teams.length, beforeTeams); assert.equal(state.strandedAssaultSitesV238[0].liaisonV242.hp, 0);
  assert(!state.strandedPatientsV237.some(patient => patient.teamId === localId));
  assert(!api.stepAssaultV115(state, rules).accepted); assert.equal(state.reports.length, 1);
});

test("the frost closes the upper span while the six-PC annular tunnel remains a real route", () => {
  let state = deployed(); state = atTick(state, 44); state = apply(api.stepAssaultV115(state, rules));
  const arena = state.active.assault, map = api.warAssaultLayoutV238(arena.mapV238.layoutId), edge = map.edges.find(edge => edge.id === "frost-bridge");
  assert(api.warAssaultEdgeBlockedV239(arena.mapV238, edge));
  const actor = arena.actors.find(actor => actor.unitId === "W3-U20"), route = api.warAssaultRouteV238(arena.mapV238, actor, api.warAssaultNodePositionV238(map, "guet"), rules);
  assert(route); assert(route.legs.some(leg => leg.edgeId.startsWith("tunnel-"))); assert(!route.legs.some(leg => leg.edgeId === "frost-bridge"));
});

test("the last crossing requires each assigned formation to muster and cannot open from reserves", () => {
  const state = begin("CW120-A-OR-009", ["W3-U07", "W3-U07"]), field = state.active.assault.mapV238;
  assert.deepEqual(field.crossingV242.requiredTeamIds, state.active.teamIds);
  assert.match(api.warAssaultPostIssueV242(field, "open-window", state.active.assault), /regroupement|rejoindre/);
  assert(api.warAssaultEdgeBlockedV239(field, api.warAssaultLayoutV238(field.layoutId).edges.find(edge => edge.id === "return-grid")));
  assert.match(api.warAssaultPostIssueV242(field, "open-maintenance-exit", state.active.assault), /secours/);
});

test("a single window opens the return grid, closes initial access and cannot be rearmed", () => {
  const state = crossing().snapshots.find(state => state.active.tick === 45), arena = state.active.assault, field = arena.mapV238, map = api.warAssaultLayoutV238(field.layoutId);
  assert.equal(field.crossingV242.openedAtElapsed, 39);
  assert(!api.warAssaultEdgeBlockedV239(field, map.edges.find(edge => edge.id === "return-grid")));
  assert(api.warAssaultEdgeBlockedV239(field, map.edges.find(edge => edge.id === "upper-ascent")));
  assert.match(api.warAssaultPostIssueV242(field, "open-window", arena), /réarmée/);
});

test("a closed grid preserves an occupant and allows approach or withdrawal only on its actual side", () => {
  // Geometry boundary fixture: the clock and occupied offsets below isolate
  // the exact closure case; native timed defeat/recovery is tested separately.
  const state = structuredClone(crossing().snapshots.find(state => state.active.tick === 45)), arena = state.active.assault;
  const field = arena.mapV238, map = api.warAssaultLayoutV238(field.layoutId), source = arena.actors.find(actor => actor.side === "ally");
  field.elapsedV239 = 93; field.crossingV242.closedAtElapsed = 93;
  const actorAt = offset => ({ ...source, x: 30 + offset, assaultPositionV238: { edgeId: "return-grid", offset } });
  const route = (actor, goal) => api.warAssaultRouteV238(field, actor, goal, rules);
  for (const [offset, own, other, endpoint] of [[4, "entry", "filters", "west-gate"], [10, "filters", "entry", "east-gate"]]) {
    const occupant = actorAt(offset), ownGoal = api.warAssaultNodePositionV238(map, own), otherGoal = api.warAssaultNodePositionV238(map, other);
    assert(route(occupant, ownGoal), "withdraw on the occupied side");
    assert.equal(route(occupant, otherGoal), null, "never cross the closed grid");
    const position = api.warAssaultNodePositionV238(map, endpoint), rescuer = { ...source, x: api.warAssaultPointV238(map, position).x, assaultPositionV238: position };
    assert(route(rescuer, occupant.assaultPositionV238), "approach the same retained position from its side");
    assert.equal(route(occupant, actorAt(14 - offset).assaultPositionV238), null);
  }
  assert.equal(field.crossingV242.openedAtElapsed, 39); assert.equal(field.crossingV242.closedAtElapsed, 93);
});

test("the reader rejects invented local identities, future messages, fabricated musters and premature closure", () => {
  const a = liaison().snapshots.find(state => state.active.tick === 45);
  for (const mutate of [state => delete state.active.assault.mapV238.liaisonV242,
    state => state.active.assault.mapV238.liaisonV242.memberIds.push("invented-person"),
    state => state.active.assault.mapV238.liaisonV242.hp = 999,
    state => state.active.assault.mapV238.liaisonV242.contactedByTeamId = "unknown-team",
    state => state.active.assault.mapV238.liaisonV242.contactedByTeamId = state.active.teamIds[0],
    state => state.active.assault.mapV238.liaisonV242.emittedAtElapsed = 99]) {
    const bad = structuredClone(a); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
  const b = crossing().snapshots.find(state => state.active.tick === 45);
  for (const mutate of [state => delete state.active.assault.mapV238.crossingV242,
    state => state.active.assault.mapV238.crossingV242.requiredTeamIds.pop(),
    state => state.active.assault.mapV238.crossingV242.musteredTeamIds.push("unknown-team"),
    state => state.active.assault.mapV238.crossingV242.closedAtElapsed = 93,
    state => state.active.assault.mapV238.crossingV242.openedAtElapsed = 99]) {
    const bad = structuredClone(b); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
});

test("OR015 native commands return the same detachment after contact, transmission and received acknowledgement", () => {
  const route = liaison(); assert.equal(route.report.outcome, "victory"); assert(route.replayVerified);
  assert.equal(route.state.teams.length, route.initial.teams.length);
  assert.deepEqual(route.state.pressure, route.initial.pressure, "a liaison mandate grants no military pressure");
  assert(route.finalField.liaisonV242.contactedAtElapsed < route.finalField.liaisonV242.emittedAtElapsed);
  assert(route.finalField.liaisonV242.emittedAtElapsed + 3 < route.finalField.liaisonV242.receivedAtElapsed);
  assert(route.shots.some(shot => shot.targetId.startsWith("rival-") && shot.damage > 0));
  assert(route.snapshots.some(state => state.active.assault.actors.some(actor => actor.side === "rival")));
});

test("OR009 native commands return both mustered formations before the one deadline", () => {
  const route = crossing(); assert.equal(route.report.outcome, "victory"); assert(route.replayVerified);
  assert.deepEqual(route.state.pressure, route.initial.pressure, "returning survivors grants no military pressure");
  assert.equal(route.finalField.crossingV242.requiredTeamIds.length, 2); assert.equal(route.finalField.crossingV242.musteredTeamIds.length, 2);
  assert(route.exchanges < route.finalField.crossingV242.openedAtElapsed + 54); assert.equal(route.finalField.crossingV242.closedAtElapsed, null);
});

test("a real missed window saves its terminal site; OR019 opens maintenance and returns the same people without rewriting defeat", () => {
  const route = recovery(); assert(route.replaysVerified); assert.equal(route.firstExchanges, 93); assert.equal(route.rescueExchanges, 77);
  assert.deepEqual(route.reports[0], route.originalReport); assert.equal(route.reports[0].outcome, "defeat"); assert.equal(route.reports[1].outcome, "victory");
  for (const id of route.originalReport.teamIds) assert(route.reports[1].teamIds.includes(id));
  assert.equal(route.savedSite.crossingV242.closedAtElapsed, 93);
  assert(route.rescueCommands.some(command => command[0] === "post" && command[2] === "open-maintenance-exit"));
  assert.equal(route.rescueCommands.filter(command => command[0] === "rendezvous").length, 2);
});
