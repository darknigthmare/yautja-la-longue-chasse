import assert from "node:assert/strict";
import test from "node:test";
import { beginAssaultV241, loadAssaultV241, runAssaultV241, runCargoRecoveryV241 } from "../scripts/qa-clan-war-assault-v241.mjs";

const api = await loadAssaultV241(), rules = api.DEFAULT_WAR_RULES_V6;
const save = state => { const loaded = api.readWarOperationsV115(JSON.stringify(state), rules); assert(loaded, "real reader must restore this fixture"); return loaded; };
const apply = update => { assert(update.accepted, update.message); return save(update.state); };
function begin(scenario = "CW120-A-OR-018", units = ["W3-U19", "W3-U19", "W3-U07", "W3-U07"]) {
  return beginAssaultV241(api, scenario, units).state;
}
function atNode(state, teamId, nodeId) {
  const map = api.warAssaultLayoutV238(state.active.assault.mapV238.layoutId), position = api.warAssaultNodePositionV238(map, nodeId), point = api.warAssaultPointV238(map, position);
  return atPosition(state, teamId, position, point.x);
}
function atPosition(state, teamId, position, x) {
  state = structuredClone(state); const arena = state.active.assault;
  const actor = arena.actors.find(actor => actor.teamId === teamId); actor.x = x; actor.assaultPositionV238 = { ...position };
  for (const lot of arena.mapV238.cargoV241?.lots ?? []) if (lot.carrierTeamId === teamId) lot.position = { ...position };
  return save(state);
}
function deployed(scenario = "CW120-A-OR-018", units = ["W3-U19", "W3-U19", "W3-U07", "W3-U07"]) {
  let state = begin(scenario, units); state.active.assault.ap = 100;
  for (let i = 0; i < state.active.teamIds.length; i++) {
    state = apply(api.deployAssaultUnitV115(state, state.active.teamIds[i], rules));
    state = atNode(state, state.active.teamIds[i], "approach");
  }
  state.active.assault.ap = 100; // Explicit AP/placement fixture for reducer edge cases only; native routes never use it.
  return save(state);
}
function atTick(state, tick) {
  state = structuredClone(state); state.clock += tick - state.active.tick; state.active.tick = tick; state.active.assault.mapV238.elapsedV239 = tick; return save(state);
}
function picked(state, index = 0) {
  const id = state.active.teamIds[index]; state = atNode(state, id, index ? "cargo-east" : "cargo-west");
  return apply(api.commandWarAssaultCargoV241(state, id, `portage-lot-${index + 1}`, rules));
}
let cargoRoute, gateRoute;
function nativeCargo() { return cargoRoute ??= runAssaultV241(api, "CW120-A-OR-018"); }
function nativeGates() { return gateRoute ??= runAssaultV241(api, "CW120-A-OR-002"); }

test("two V120 contracts preserve the existing maps/contract identities and require real porters", () => {
  for (const id of ["CW120-A-OR-001", "CW120-A-OR-002", "CW120-A-OR-004", "CW120-A-OR-005", "CW120-A-OR-006", "CW120-A-OR-010", "CW120-A-OR-018", "CW120-A-OR-019", "CW120-A-OR-020"])
    assert(api.WAR_ASSAULT_SCENARIOS_V238.includes(id));
  assert.match(api.warAssaultScenarioV238("CW120-A-OR-002").operation.missionType, /Couper le renfort/);
  assert.match(api.warAssaultScenarioV238("CW120-A-OR-018").operation.missionType, /portage/);
  const s = api.createWarOperationsV115(rules), site = rules.territories.find(site => site.id !== s.baseId);
  assert.match(api.warAssaultScenarioIssueV238(s, site.id, s.teams.map(team => team.id), "CW120-A-OR-018", rules), /deux formations U19/);
  assert(!begin("CW120-A-OR-004", ["W3-U07"]).active.assault.mapV238.cargoV241);
});

test("pickup requires contact, one source lot and a real U19; drop keeps the same material and coordinate", () => {
  let s = deployed(), id = s.active.teamIds[0], guard = s.active.teamIds[2];
  const remote = api.commandWarAssaultCargoV241(s, id, "portage-lot-1", rules); assert(!remote.accepted); assert.equal(remote.state, s);
  s = atNode(s, guard, "cargo-west"); assert(!api.commandWarAssaultCargoV241(s, guard, "portage-lot-1", rules).accepted);
  s = atNode(s, id, "cargo-west"); const rav = s.rav, ap = s.active.assault.ap;
  s = apply(api.commandWarAssaultCargoV241(s, id, "portage-lot-1", rules)); assert.equal(s.active.assault.ap, ap - 4); assert.equal(s.rav, rav);
  assert(!api.commandWarAssaultCargoV241(s, id, "portage-lot-2", rules).accepted);
  assert(!api.issueWarAssaultSpecialV117(s, id, rules).accepted); assert(!api.toggleWarAssaultCloakV115(s, id, rules).accepted);
  s = atNode(s, id, "upper-west"); const position = structuredClone(s.active.assault.mapV238.cargoV241.lots[0].position);
  const charged = s.active.assault.ap; s = apply(api.commandWarAssaultCargoV241(s, id, "portage-lot-1", rules));
  assert.equal(s.active.assault.ap, charged); assert.equal(s.active.assault.mapV238.cargoV241.lots[0].phase, "waiting");
  assert.deepEqual(s.active.assault.mapV238.cargoV241.lots[0].position, position); assert.equal(s.active.assault.mapV238.cargoV241.lots.length, 2);
});

test("a dropped charge can be approached at its exact mid-edge position and picked up by another U19", () => {
  let s = picked(deployed()), first = s.active.teamIds[0], second = s.active.teamIds[1];
  const map = api.warAssaultLayoutV238("CW120-A-OR-018"), position = { edgeId: "cargo-west-ramp", offset: 10 }, point = api.warAssaultPointV238(map, position);
  s = atPosition(s, first, position, point.x); s = apply(api.commandWarAssaultCargoV241(s, first, "portage-lot-1", rules));
  s = atNode(s, first, "guard"); s = atNode(s, second, "cargo-west");
  s = apply(api.commandWarAssaultCargoApproachV241(s, second, "portage-lot-1", rules));
  for (let i = 0; i < 10 && !api.commandWarAssaultCargoV241(s, second, "portage-lot-1", rules).accepted; i++) s = apply(api.stepAssaultV115(s, rules));
  s = apply(api.commandWarAssaultCargoV241(s, second, "portage-lot-1", rules));
  assert.equal(s.active.assault.mapV238.cargoV241.lots[0].carrierTeamId, second);
  assert.equal(s.active.assault.mapV238.cargoV241.lots[1].phase, "waiting");
});

test("load increases the passage gauge and only one heavy formation enters the pontoon at once", () => {
  let s = picked(picked(deployed(), 0), 1); const map = api.warAssaultLayoutV238("CW120-A-OR-018"), ids = s.active.teamIds;
  const narrow = map.edges.find(edge => edge.id === "light-descent");
  assert(!api.warAssaultEdgeOpenV238(s.active.assault.mapV238, narrow, s.active.assault.actors[0], rules));
  s = atPosition(s, ids[0], { edgeId: "cargo-pontoon", offset: 6 }, 40);
  s = atPosition(s, ids[1], { edgeId: "cargo-pontoon", offset: 0 }, 34);
  for (const id of ids.slice(2)) s = atNode(s, id, "guard");
  for (const id of ids.slice(0, 2)) s = apply(api.commandWarAssaultNavigateV238(s, id, "proof", rules));
  s = apply(api.stepAssaultV115(s, rules));
  assert(s.active.assault.actors.find(actor => actor.teamId === ids[0]).assaultPositionV238.offset > 6);
  assert.equal(s.active.assault.actors.find(actor => actor.teamId === ids[1]).assaultPositionV238.offset, 0);
});

test("a charge is checked only at the protected palier and guard deaths are evaluated before progress", () => {
  let s = picked(deployed()); const id = s.active.teamIds[0], guards = s.active.teamIds.slice(2);
  s = atNode(s, id, "proof");
  const before = s.active.assault, field = { ...before.mapV238, elapsedV239: 1 };
  let result = api.stepWarAssaultLogisticsV241(before, before, field, [], rules); assert.equal(result.field.cargoV241.lots[0].proofProgress, 0);
  s = atNode(s, guards[0], "guard"); const guarded = s.active.assault;
  result = api.stepWarAssaultLogisticsV241(guarded, guarded, field, [], rules); assert.equal(result.field.cargoV241.lots[0].proofProgress, 1);
  const deadGuard = { ...guarded, actors: guarded.actors.filter(actor => actor.teamId !== guards[0]) };
  result = api.stepWarAssaultLogisticsV241(guarded, deadGuard, field, [guarded.actors.find(actor => actor.teamId === guards[0])], rules);
  assert.equal(result.field.cargoV241.lots[0].proofProgress, 0);
});

test("a carrier killed by a real hostile exchange loses its own lot, settles once and preserves the other lot", () => {
  let s = picked(deployed()), id = s.active.teamIds[0];
  for (const teamId of s.active.teamIds) { const result = api.commandWarAssaultOrderV236(s, teamId, "hold", rules); if(result.accepted) s = apply(result); }
  for (let i = 0; i < 8; i++) s = apply(api.stepAssaultV115(s, rules));
  const enemy = s.active.assault.actors.find(actor => actor.side === "rival"); assert(enemy);
  const map = api.warAssaultLayoutV238("CW120-A-OR-018"), p = { edgeId: enemy.assaultPositionV238.edgeId, offset: Math.max(0, enemy.assaultPositionV238.offset - 1) };
  s = atPosition(s, id, p, api.warAssaultPointV238(map, p).x); s.active.assault.actors.find(actor => actor.teamId === id).hp = 1; s = save(s);
  const result = api.stepAssaultV115(s, rules); assert(result.accepted); s = save(result.state);
  assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "defeat");
  assert(result.assaultStep.shots.some(shot => shot.targetId === id && shot.damage > 0));
  const cargo = s.strandedAssaultSitesV238[0].cargoV241;
  assert.equal(cargo.lots[0].phase, "lost"); assert.equal(cargo.lots[0].lostWithTeamId, id); assert.equal(cargo.lots[1].phase, "waiting");
  assert(!api.stepAssaultV115(s, rules).accepted); assert.equal(s.reports.length, 1);
});

test("cargo and gate readers reject absent data, duplicate loads, invented returns and future checks", () => {
  const s = picked(deployed());
  for (const mutate of [state => delete state.active.assault.mapV238.cargoV241,
    state => state.active.assault.mapV238.cargoV241.lots[1] = structuredClone(state.active.assault.mapV238.cargoV241.lots[0]),
    state => state.active.assault.mapV238.cargoV241.lots[0].position.offset++,
    state => { const lot = state.active.assault.mapV238.cargoV241.lots[0]; lot.proofProgress = 2; lot.checkedAtElapsed = 99; },
    state => { const lot = state.active.assault.mapV238.cargoV241.lots[0]; lot.phase = "returned"; lot.returnedByTeamId = lot.carrierTeamId; lot.carrierTeamId = null; }]) {
    const bad = structuredClone(s); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
  const gates = nativeGates().snapshots.find(state => state.active.assault.mapV238.interdictV241.observed); assert(gates);
  for (const mutate of [state => delete state.active.assault.mapV238.interdictV241,
    state => state.active.assault.mapV238.interdictV241.observed.observerTeamId = "missing-team",
    state => state.active.assault.mapV238.interdictV241.observed.elapsed = 999,
    state => state.active.assault.mapV238.interdictV241.closedAtElapsed = 1]) {
    const bad = structuredClone(gates); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
});

test("gate work needs a visible reserve and the second entrance remains physically closed until its clock", () => {
  let s = deployed("CW120-A-OR-002", ["W3-U07", "W3-U07"]), id = s.active.teamIds[0], map = api.warAssaultLayoutV238("CW120-A-OR-002");
  s = atNode(s, id, "main-gate"); const refused = api.commandWarAssaultPostV238(s, id, "main-gate", rules);
  assert(!refused.accepted); assert.match(refused.message, /observer/);
  const second = map.edges.find(edge => edge.id === "secondary-door"); assert(api.warAssaultEdgeBlockedV239(s.active.assault.mapV238, second));
  s = atTick(s, 28); assert(!api.warAssaultEdgeBlockedV239(s.active.assault.mapV238, second));
  assert.equal(api.warAssaultReserveEntryV241(s.active.assault), "rival");
  const field = structuredClone(s.active.assault.mapV238); field.posts.find(post => post.id === "main-gate").done = true;
  assert.equal(api.warAssaultReserveEntryV241({ ...s.active.assault, mapV238: field }), "rival-upper");
  field.posts.find(post => post.id === "secondary-gate").done = true;
  assert.equal(api.warAssaultReserveEntryV241({ ...s.active.assault, mapV238: field }), null);
});

test("an unblocked exit at the deadline fails once and OR019 retains the same clock, doors and people", () => {
  let s = deployed("CW120-A-OR-002", ["W3-U07", "W3-U07"]); s = atTick(s, 75);
  s = apply(api.stepAssaultV115(s, rules)); assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "defeat");
  const site = s.strandedAssaultSitesV238[0], origins = structuredClone(s.strandedFormationsV238); assert.equal(site.elapsedV239, 76);
  const spare = api.createWarTeamV6("W3-U01", "v241-rescuer", rules); s.teams.push(spare); // explicit recovery-roster fixture
  const result = api.beginWarOperationV115(s, "assault", site.territoryId, [spare.id], rules, 100, "recon", null, undefined, "CW120-A-OR-019", site.layoutId);
  s = apply(result); assert.equal(s.active.assault.mapV238.elapsedV239, 76); assert.equal(api.warAssaultContractFailureV240(s.active.assault), null);
  assert.deepEqual(s.active.assault.mapV238.origins, origins); assert.deepEqual(s.active.assault.mapV238.posts, site.posts);
});

test("an early physical retreat keeps unclaimed lots as a recoverable cargo-only site", () => {
  let s = begin(), ids = [...s.active.teamIds], target = s.active.targetId;
  s = apply(api.requestWarAssaultRetreatV237(s, rules)); s = apply(api.stepAssaultV115(s, rules));
  assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "retreat"); assert.equal(s.strandedFormationsV238.length, 0);
  const site = structuredClone(s.strandedAssaultSitesV238[0]); assert(site.cargoV241.lots.every(lot => lot.phase === "waiting"));
  s = apply(api.beginWarOperationV115(s, "assault", target, ids.slice(0, 2), rules, 100, "recon", null, undefined, "CW120-A-OR-019", site.layoutId));
  assert.deepEqual(s.active.assault.mapV238.cargoV241, site.cargoV241); assert.equal(s.active.assault.mapV238.objectiveDone, false);
  const reset = structuredClone(s); reset.active.assault.mapV238.cargoV241.lots[0].proofProgress = 2; reset.active.assault.mapV238.cargoV241.lots[0].checkedAtElapsed = 0;
  assert.equal(api.readWarOperationsV115(JSON.stringify(reset), rules), null);
});

test("native OR002 observes the finite source reserve, closes both entrances and returns with a deterministic replay", t => {
  const result = nativeGates(); assert.equal(result.report.outcome, "victory"); assert(result.events.some(event => event.kind === "reserve-observed"));
  assert(result.events.some(event => event.kind === "secondary-opened")); assert(result.events.some(event => event.kind === "gates-closed"));
  assert(result.exchanges > 28); assert(result.replayVerified); t.diagnostic(`OR002 native: ${result.exchanges} exchanges, ${result.acceptedCommands} accepted commands.`);
});

test("native OR018 transports both source lots behind the escort, reserves the pontoon and returns the same people", t => {
  const result = nativeCargo(); assert.equal(result.report.outcome, "victory"); assert.equal(result.maxLoadedGroupsOnPontoon, 1);
  assert.equal(result.events.filter(event => event.kind === "cargo-checked").length, 2); assert(result.replayVerified);
  assert.equal(result.state.strandedAssaultSitesV238.length, 0);
  for (const original of result.initial.teams) assert.deepEqual(result.state.teams.find(team => team.id === original.id).members.map(member => member.id), original.members.map(member => member.id));
  t.diagnostic(`OR018 native: ${result.exchanges} exchanges, ${result.acceptedCommands} accepted commands; native enemy waves active.`);
});


test("native deposit and early return can be followed by OR019 recovery of the same cargo-only site", t => {
  const result = runCargoRecoveryV241(api);
  assert(result.replaysVerified); assert.deepEqual(result.reports.map(report => report.outcome), ["retreat", "victory"]);
  assert(result.reports[1].engagementLog.some(line => line.includes("portage-lot-1") && line.includes("revenu")));
  assert(result.reports[1].engagementLog.some(line => line.includes("portage-lot-2") && line.includes("revenu")));
  assert(result.reports[1].engagementLog.some(line => line.includes("palier non confirmé")), "rescue never invents success of the original outbound task");
  t.diagnostic(`OR019 native cargo recovery: ${result.firstExchanges} exchanges for deposit/retreat, ${result.rescueExchanges} exchanges for later recovery.`);
});
