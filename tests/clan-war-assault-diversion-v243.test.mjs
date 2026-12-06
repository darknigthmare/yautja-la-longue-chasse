import assert from "node:assert/strict";
import test from "node:test";
import { beginAssaultV241 } from "../scripts/qa-clan-war-assault-v241.mjs";
import { loadAssaultV243, runAssaultV243, runArsenalRecoveryV243 } from "../scripts/qa-clan-war-assault-v243.mjs";
const api = await loadAssaultV243(), rules = api.DEFAULT_WAR_RULES_V6;
const save = state => { const result = api.readWarOperationsV115(JSON.stringify(state), rules); assert(result, "V243 reader accepts coherent fixture"); return result; };
const apply = update => { assert(update.accepted, update.message); return save(update.state); };
let diversionRoute, arsenalRoute, recoveryRoute;
const diversion = () => diversionRoute ??= runAssaultV243(api, "CW120-A-OR-003");
const arsenal = () => arsenalRoute ??= runAssaultV243(api, "CW120-A-OR-024");
const recovery = () => recoveryRoute ??= runArsenalRecoveryV243(api);
// These explicitly altered AP, clock, position or HP fixtures isolate reducer
// boundaries. The three public route functions above never alter those fields.
function atNode(state, id, nodeId) {
  state = structuredClone(state); const arena = state.active.assault, map = api.warAssaultLayoutV238(arena.mapV238.layoutId);
  const actor = arena.actors.find(actor => actor.id === id), position = api.warAssaultNodePositionV238(map, nodeId);
  actor.assaultPositionV238 = position; actor.x = api.warAssaultPointV238(map, position).x; return save(state);
}
function atTick(state, tick) {
  state = structuredClone(state); state.clock += tick - state.active.tick; state.active.tick = tick; state.active.assault.mapV238.elapsedV239 = tick; return save(state);
}
function deployed(scenario = "CW120-A-OR-024", units = ["W3-U07", "W3-U01", "W3-U20"], count = units.length) {
  let state = beginAssaultV241(api, scenario, units).state; state.active.assault.ap = 100;
  for (const id of state.active.teamIds.slice(0, count)) { state = apply(api.deployAssaultUnitV115(state, id, rules)); state = atNode(state, id, "approach"); }
  state.active.assault.ap = 100; return save(state);
}
function setActorNode(arena, actorId, nodeId) {
  const map = api.warAssaultLayoutV238(arena.mapV238.layoutId), actor = arena.actors.find(actor => actor.id === actorId);
  actor.assaultPositionV238 = api.warAssaultNodePositionV238(map, nodeId); actor.x = api.warAssaultPointV238(map, actor.assaultPositionV238).x;
}

test("OR003 and OR024 retain their exact V120 situation, source environment and original-fiction status", () => {
  const a = api.warAssaultScenarioV238("CW120-A-OR-003"), b = api.warAssaultScenarioV238("CW120-A-OR-024");
  assert.equal(a.operation.missionType, "Détourner les éclaireurs"); assert.match(a.operation.primaryObjective, /sans sacrifier d'équipe/);
  assert.equal(a.environment.layout, "marais à îlots mobiles"); assert.equal(a.environment.environmentalHazard, "crue dans une faille");
  assert.equal(b.operation.missionType, "Contrôle de l'arsenal"); assert.equal(b.operation.gameplayHook, "une équipe a le droit de couper seulement la distribution");
  assert.equal(b.environment.layout, "îles de sel entre chenaux alternés"); assert.equal(b.environment.environmentalHazard, "pluie d'eau salée");
  for (const source of [a, b]) { assert.equal(source.canonClaim, false); assert.equal(source.family, "original"); assert.equal(api.warAssaultLayoutV238(source.id).sourceLayout, source.environment.layout); }
  assert.equal(api.WAR_ASSAULT_SCENARIOS_V238.length, 13);
});

test("roles are actual assigned teams; optional bracing does not require an invented artisan for OR003", () => {
  const started = beginAssaultV241(api, "CW120-A-OR-003", ["W3-U01", "W3-U07"]);
  assert.equal(started.state.active.teamIds.length, 2);
  const onlyGuard = started.ids.filter(id => started.initial.teams.find(team => team.id === id).unitId === "W3-U07");
  assert.match(api.warAssaultScenarioIssueV238(started.initial, started.target, onlyGuard, "CW120-A-OR-003", rules), /U01/);
  assert.match(api.warAssaultScenarioIssueV238(started.initial, started.target, started.ids, "CW120-A-OR-024", rules), /U20/);
  assert.match(api.warAssaultScenarioIssueV238(started.initial, started.target, onlyGuard, "CW120-A-OR-024", rules), /U01|U05/);
});

test("placing the false trail needs a visible U01 at contact, four AP and three uninterrupted exchanges", () => {
  let state = deployed("CW120-A-OR-003", ["W3-U01", "W3-U07"]); const [scout, guard] = state.active.teamIds;
  assert(!api.commandWarAssaultPostV238(state, scout, "lay-trail", rules).accepted);
  state = atNode(state, guard, "decoy"); assert(!api.commandWarAssaultPostV238(state, guard, "lay-trail", rules).accepted);
  state = atNode(state, guard, "entry"); state = atNode(state, scout, "decoy");
  const ap = state.active.assault.ap; state = apply(api.commandWarAssaultPostV238(state, scout, "lay-trail", rules)); assert.equal(state.active.assault.ap, ap - 4);
  for (let i = 1; i < 3; i++) { state = apply(api.stepAssaultV115(state, rules)); assert.equal(state.active.assault.mapV238.diversionV243.placedAtElapsed, null); }
  state = apply(api.stepAssaultV115(state, rules)); const trail = state.active.assault.mapV238.diversionV243;
  assert.equal(trail.placedAtElapsed, 3); assert.equal(trail.placedByTeamId, scout); assert.equal(trail.noticedAtElapsed, null); assert.equal(trail.observedDisplacement, null);
});

test("patrol perception and movement outside player vision never unlock the watch or expose a live counter", () => {
  const state = diversion().snapshots.find(state => state.active.tick === 45), arena = state.active.assault, field = arena.mapV238;
  assert.equal(field.diversionV243.noticedAtElapsed, 42); assert.equal(field.diversionV243.displacedAtElapsed, 45); assert.equal(field.diversionV243.observedDisplacement, null);
  const patrol = arena.actors.find(actor => actor.id === field.diversionV243.patrolId);
  assert.equal(api.warAssaultMapActorVisibleV238(arena, patrol, rules), false);
  assert.match(api.warAssaultPostIssueV243(field, "silence-watch"), /voir la patrouille/);
  assert.match(api.warAssaultTerrainStatusV239(field), /Aucun déplacement adverse encore constaté/);
  assert.doesNotMatch(api.warAssaultTerrainStatusV239(field), /42|45|rival-8|W3-U10/);
});

test("a lure displacement must approach the discovered trail; a distant unrelated march does not count", () => {
  const state = structuredClone(diversion().snapshots.find(state => state.active.tick === 45)), before = state.active.assault;
  before.mapV238.diversionV243.displacedAtElapsed = null; before.mapV238.diversionV243.observedDisplacement = null;
  const after = structuredClone(before); setActorNode(after, after.mapV238.diversionV243.patrolId, "entry");
  const field = structuredClone(after.mapV238); field.elapsedV239 = 46;
  const result = api.stepWarAssaultDiversionV243(before, after, field, [], rules);
  assert.equal(result.field.diversionV243.displacedAtElapsed, null); assert.equal(result.field.diversionV243.observedDisplacement, null);
});

test("seeing the actual maker before displacement causes one failure and leaves the same survivors on site", () => {
  let state = structuredClone(diversion().snapshots.find(state => state.active.tick === 15)); const maker = state.active.teamIds[0], patrol = state.active.assault.mapV238.diversionV243.patrolId;
  state = atNode(state, maker, "decoy"); state = atNode(state, patrol, "lookout");
  state = apply(api.commandWarAssaultPostV238(state, maker, "lay-trail", rules));
  const update = api.stepAssaultV115(state, rules); state = apply(update);
  assert.equal(state.active, null); assert.equal(state.reports.length, 1); assert.equal(state.reports[0].outcome, "defeat");
  assert(update.assaultStep.mapEventsV238.some(event => event.kind === "lure-exposed" && event.actorId === maker));
  const site = state.strandedAssaultSitesV238[0]; assert.equal(site.diversionV243.exposedAtElapsed, 16); assert.equal(site.diversionV243.patrolId, patrol);
  assert.equal(site.diversionV243.observedDisplacement, null); assert(!api.stepAssaultV115(state, rules).accepted);
  assert(state.strandedFormationsV238.some(record => record.actor.teamId === maker));
});

test("a source patrol lost during its first exchange is recorded as lost and is never replaced by a new lure target", () => {
  const state = deployed("CW120-A-OR-003", ["W3-U01", "W3-U07"]), before = state.active.assault, after = structuredClone(before);
  const field = structuredClone(before.mapV238); field.elapsedV239 = 8;
  const casualty = { id: "rival-8", teamId: null, unitId: "W3-U10", side: "rival", x: 95, hp: 0, assaultPositionV238: api.warAssaultNodePositionV238(api.warAssaultLayoutV238(field.layoutId), "rival") };
  const result = api.stepWarAssaultDiversionV243(before, after, field, [], rules, [casualty]);
  assert.equal(result.field.diversionV243.patrolId, casualty.id); assert.equal(after.actors.length, before.actors.length);
  assert.match(api.warAssaultFailureV243({ ...after, mapV238: result.field }), /neutralisée avant son détournement/);
});

test("the fjord flood closes the actual lower bridge while the upper islets retain a route", () => {
  let state = atTick(diversion().snapshots.find(state => state.active.tick === 60), 76);
  state = atNode(state, state.active.teamIds[1], "upper-west");
  const arena = state.active.assault, map = api.warAssaultLayoutV238(arena.mapV238.layoutId), actor = arena.actors.find(actor => actor.teamId === state.active.teamIds[1]);
  assert(api.warAssaultEdgeBlockedV239(arena.mapV238, map.edges.find(edge => edge.id === "flood-crossing")));
  const route = api.warAssaultRouteV238(arena.mapV238, actor, api.warAssaultNodePositionV238(map, "watch"), rules);
  assert(route); assert(route.legs.some(leg => leg.edgeId === "islet-spine")); assert(!route.legs.some(leg => leg.edgeId === "flood-crossing"));
});

test("arsenal inspection and distribution require the source roles, ordered prerequisites and real work time", () => {
  let state = deployed(); const [guard, scout, artisan] = state.active.teamIds;
  assert(!api.commandWarAssaultPostV238(state, scout, "inspect-rack", rules).accepted);
  state = atNode(state, artisan, "distribution"); assert(!api.commandWarAssaultPostV238(state, artisan, "cut-distribution", rules).accepted);
  state = atNode(state, scout, "service"); state = atNode(state, guard, "guard");
  assert(!api.commandWarAssaultPostV238(state, guard, "inspect-rack", rules).accepted);
  state = apply(api.commandWarAssaultPostV238(state, scout, "inspect-rack", rules));
  for (let i = 0; i < 3; i++) state = apply(api.stepAssaultV115(state, rules));
  assert.equal(state.active.assault.mapV238.arsenalV243.inspectedAtElapsed, 3);
  state = atNode(state, artisan, "distribution"); state = apply(api.commandWarAssaultPostV238(state, artisan, "cut-distribution", rules));
  for (let i = 0; i < 3; i++) { state = apply(api.stepAssaultV115(state, rules)); assert.equal(state.active.assault.mapV238.arsenalV243.distributionStoppedAtElapsed, null); }
  state = apply(api.stepAssaultV115(state, rules));
  assert.equal(state.active.assault.mapV238.arsenalV243.distributionStoppedAtElapsed, 7); assert.equal(state.active.assault.mapV238.arsenalV243.cutByTeamId, artisan);
  assert.equal(state.active.assault.mapV238.arsenalV243.guardedAtElapsed, null); assert.equal(state.active.assault.mapV238.objectiveDone, false);
});

function openDispatchFixture() {
  let state = structuredClone(arsenal().snapshots.find(state => state.active.tick === 45));
  const field = state.active.assault.mapV238; field.objectiveDone = false;
  for (const id of ["cut-distribution", "watch-arsenal"]) { const post = field.posts.find(post => post.id === id); post.progress = 0; post.done = false; }
  Object.assign(field.arsenalV243, { distributionStoppedAtElapsed: null, cutByTeamId: null, guardedAtElapsed: null, guardedByTeamId: null });
  state.active.assault.supportV237.retreatRequestedAtTick = null;
  state = atTick(state, 51); return state;
}

test("cutting distribution prevents the same pending source wave; an open valve admits it at the announced slot", () => {
  const open = openDispatchFixture(), closed = atTick(arsenal().snapshots.find(state => state.active.tick === 45), 51);
  assert.equal(open.active.assault.wavesIssued, 0); assert.equal(closed.active.assault.wavesIssued, 0);
  assert.equal(api.warAssaultArsenalReserveReadyV243(open.active.assault), true); assert.equal(api.warAssaultArsenalReserveReadyV243(closed.active.assault), false);
  const openNext = apply(api.stepAssaultV115(open, rules)), closedNext = apply(api.stepAssaultV115(closed, rules));
  assert.equal(openNext.active.assault.wavesIssued, 1); assert.equal(closedNext.active.assault.wavesIssued, 0);
  assert.equal(openNext.active.assault.spawnedWaves[0].sourceTerritoryId, open.active.targetId);
  assert.equal(openNext.active.assault.spawnedWaves[0].commandPoints, rules.territories.find(site => site.id === open.active.targetId).garrisonPc);
  assert(openNext.active.assault.actors.some(actor => actor.id === "rival-52")); assert(!closedNext.active.assault.actors.some(actor => actor.side === "rival"));
});

test("a rival already admitted remains a real actor after a later distribution cut", () => {
  let state = apply(api.stepAssaultV115(openDispatchFixture(), rules));
  const [guard, scout, artisan] = state.active.teamIds, rival = state.active.assault.actors.find(actor => actor.side === "rival");
  assert(rival); state = atNode(state, rival.id, "rival"); state = atNode(state, guard, "entry"); state = atNode(state, scout, "approach"); state = atNode(state, artisan, "distribution");
  state = apply(api.commandWarAssaultPostV238(state, artisan, "cut-distribution", rules));
  for (let i = 0; i < 4; i++) state = apply(api.stepAssaultV115(state, rules));
  assert.equal(state.active.assault.mapV238.arsenalV243.distributionStoppedAtElapsed, 56);
  assert(state.active.assault.actors.some(actor => actor.id === rival.id && actor.hp > 0)); assert.equal(state.active.assault.wavesIssued, 1);
});

test("salt rain closes the lower route temporarily and retains same-bank withdrawal for a real occupant", () => {
  let state = atTick(deployed(), 34); const id = state.active.teamIds[0]; state = atNode(state, id, "life-west");
  const arena = state.active.assault, map = api.warAssaultLayoutV238(arena.mapV238.layoutId), edge = map.edges.find(edge => edge.id === "life-crossing");
  assert(api.warAssaultEdgeBlockedV239(arena.mapV238, edge));
  const actor = arena.actors.find(actor => actor.id === id), route = api.warAssaultRouteV238(arena.mapV238, actor, api.warAssaultNodePositionV238(map, "guard"), rules);
  assert(route); assert(route.legs.some(leg => leg.edgeId === "feed-walk")); assert(!route.legs.some(leg => leg.edgeId === "life-crossing"));
  const occupant = { ...actor, x: 40, assaultPositionV238: { edgeId: "life-crossing", offset: 9 } };
  const retreat = api.warAssaultRouteV238(arena.mapV238, occupant, api.warAssaultNodePositionV238(map, "entry"), rules); assert(retreat);
  assert.equal(retreat.legs[0].to, 0);
  const through = api.warAssaultRouteV238(arena.mapV238, occupant, { edgeId: "life-crossing", offset: 30 }, rules);
  assert(through); assert(!through.legs.some(leg => leg.edgeId === "life-crossing" && Math.min(leg.from, leg.to) < 19.5 && Math.max(leg.from, leg.to) > 19.5));
  const dry = atTick(state, 58); assert(!api.warAssaultEdgeBlockedV239(dry.active.assault.mapV238, edge));
});

test("a lethal depot blast damages nearby source bodies once, produces real patients and closes real geometry", () => {
  let state = deployed("CW120-A-OR-024", ["W3-U07", "W3-U01", "W3-U20"], 2); const [guard, scout, artisan] = state.active.teamIds;
  state = atNode(state, guard, "service"); state = atNode(state, scout, "service");
  state.active.assault.actors.find(actor => actor.id === scout).hp = 4;
  state.active.assault.mapV238.posts.find(post => post.id === "depot-core").hp = 1; state = save(state);
  state = apply(api.commandWarAssaultPostV238(state, guard, "depot-core", rules));
  const update = api.stepAssaultV115(state, rules); state = apply(update);
  assert.equal(state.active, null); assert.equal(state.reports[0].outcome, "defeat");
  assert(update.assaultStep.shots.some(shot => shot.attackerId === "depot-core" && shot.targetId === scout && shot.damage === 4));
  assert(update.assaultStep.defeated.some(actor => actor.id === scout)); assert(state.strandedPatientsV237.some(patient => patient.teamId === scout));
  const field = update.assaultStep.field.assault.mapV238, map = api.warAssaultLayoutV238(field.layoutId);
  assert(api.warAssaultEdgeBlockedV239(field, map.edges.find(edge => edge.id === "life-crossing")));
  assert(api.warAssaultScreenActiveV239(field, map.screens.find(screen => screen.id === "arsenal-rubble")));
  const again = api.fireWarAssaultArsenalV243(update.assaultStep.field.assault, update.assaultStep.field.assault.actors);
  assert.equal(again.shots.length, 0); assert(!api.stepAssaultV115(state, rules).accepted); assert.equal(state.reports.length, 1);
  assert.match(api.warAssaultScenarioIssueV238(state, state.reports[0].targetId, [artisan], "CW120-A-OR-019", rules, "CW120-A-OR-024"), /U17/);
});

test("the reader rejects invented patrols, unknown observers, future sightings and wrong-role work receipts", () => {
  const a = diversion().snapshots.find(state => state.active.tick === 60);
  for (const mutate of [state => delete state.active.assault.mapV238.diversionV243,
    state => state.active.assault.mapV238.diversionV243.patrolId = "rival-999",
    state => state.active.assault.mapV238.diversionV243.patrolUnitId = "W3-U28",
    state => state.active.assault.mapV238.diversionV243.placedByTeamId = state.active.teamIds[2],
    state => state.active.assault.mapV238.diversionV243.observedDisplacement.observerTeamId = "unknown-person",
    state => state.active.assault.mapV238.diversionV243.observedDisplacement.elapsed = 61,
    state => state.active.assault.mapV238.diversionV243.noticedFrom = null]) {
    const bad = structuredClone(a); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
  const b = arsenal().snapshots.find(state => state.active.tick === 45);
  for (const mutate of [state => delete state.active.assault.mapV238.arsenalV243,
    state => state.active.assault.mapV238.arsenalV243.inspectedByTeamId = state.active.teamIds[2],
    state => state.active.assault.mapV238.arsenalV243.cutByTeamId = state.active.teamIds[1],
    state => state.active.assault.mapV238.arsenalV243.distributionStoppedAtElapsed = state.active.assault.mapV238.arsenalV243.inspectedAtElapsed + 1,
    state => state.active.assault.mapV238.arsenalV243.guardedAtElapsed = 999,
    state => state.active.assault.mapV238.arsenalV243.explodedAtElapsed = 3]) {
    const bad = structuredClone(b); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
});

test("OR003 native commands separately prove placement, perception, movement, dated sighting and same-team return", () => {
  const route = diversion(), saved = route.finalField.diversionV243;
  assert(route.replayVerified); assert.equal(route.report.outcome, "victory");
  assert(saved.placedAtElapsed < saved.noticedAtElapsed); assert(saved.noticedAtElapsed < saved.displacedAtElapsed); assert(saved.displacedAtElapsed < saved.observedDisplacement.elapsed);
  assert.equal(saved.exposedAtElapsed, null); assert(route.events.some(event => event.kind === "patrol-displacement-observed"));
  assert(!route.events.some(event => /noticed|displaced/.test(event.kind))); assert.equal(route.state.strandedFormationsV238.length, 0);
  assert.deepEqual(route.state.pressure, route.initial.pressure); assert.deepEqual(route.state.teams.map(team => team.members.map(member => member.id)), route.initial.teams.map(team => team.members.map(member => member.id)));
});

test("OR024 native commands stop the pending distribution, establish surveillance and return without granting unknown weapons", () => {
  const route = arsenal(), saved = route.finalField.arsenalV243;
  assert(route.replayVerified); assert.equal(route.report.outcome, "victory"); assert(saved.inspectedAtElapsed < saved.distributionStoppedAtElapsed);
  assert(saved.distributionStoppedAtElapsed < 52); assert(saved.guardedAtElapsed > saved.distributionStoppedAtElapsed); assert.equal(saved.explodedAtElapsed, null);
  assert(route.snapshots.every(state => state.active.assault.wavesIssued === 0)); assert.equal(route.state.strandedFormationsV238.length, 0);
  assert.deepEqual(route.state.pressure, route.initial.pressure); assert.equal(route.state.teams.length, route.initial.teams.length);
  assert(route.report.engagementLog.some(line => /Aucune arme prélevée ou créditée/.test(line))); assert(!("arsenal" in route.state));
});

test("an actual explosion and OR019 rescue preserve damage, identity, destroyed depot and the original failure report", () => {
  const route = recovery(); assert(route.replaysVerified); assert.equal(route.firstExchanges, 33); assert.equal(route.rescueExchanges, 83);
  assert.equal(route.savedSite.arsenalV243.explodedAtElapsed, 33); assert.equal(route.savedPeople.find(record => record.actor.unitId === "W3-U01").actor.hp, 2);
  assert.deepEqual(route.reports[0], route.originalReport); assert.equal(route.reports[0].outcome, "defeat"); assert.equal(route.reports[1].outcome, "victory");
  assert(route.rescueCommands.some(command => command[0] === "post" && command[2] === "clear-life-ruins")); assert.equal(route.rescueCommands.filter(command => command[0] === "rendezvous").length, 2);
  assert.equal(route.state.strandedFormationsV238.length, 0); assert.equal(route.state.strandedAssaultSitesV238.length, 0);
  assert(route.snapshots.every(state => state.active.assault.mapV238.arsenalV243.explodedAtElapsed === 33));
  const reopened = route.snapshots.find(state => state.active.assault.mapV238.posts.find(post => post.id === "clear-life-ruins").done && state.active.assault.mapV238.elapsedV239 >= 58);
  const field = reopened.active.assault.mapV238, map = api.warAssaultLayoutV238(field.layoutId);
  assert(field.posts.find(post => post.id === "depot-core").done); assert(!api.warAssaultEdgeBlockedV239(field, map.edges.find(edge => edge.id === "life-crossing")));
  assert(!api.warAssaultScreenActiveV239(field, map.screens.find(screen => screen.id === "arsenal-rubble")));
});

test("OR019 cannot erase the explosion or retroactively turn the failed surveillance into success", () => {
  const source = recovery().snapshots[0];
  for (const mutate of [state => state.active.assault.mapV238.arsenalV243.explodedAtElapsed = null,
    state => state.active.assault.mapV238.arsenalV243.explodedAtElapsed = 34,
    state => { const post = state.active.assault.mapV238.posts.find(post => post.id === "depot-core"); post.hp = 18; post.done = false; }]) {
    const bad = structuredClone(source); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
  const state = structuredClone(source), id = state.active.teamIds[0];
  assert(!api.commandWarAssaultPostV238(state, id, "inspect-rack", rules).accepted);
});
