import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/systems/clanWarBibleV6';",
  "export * from './app/game/systems/clanWarOperationsV115';",
  "export * from './app/game/systems/clanWarAssaultContactV141';",
  "export * from './app/game/systems/clanWarAssaultTerrainV236';",
  "export * from './app/game/systems/clanWarAssaultReadinessV237';",
  "export * from './app/game/systems/clanWarAssaultCareV237';",
  "export * from './app/game/systems/clanWarParallelModesV137';",
  "export * from './app/game/systems/clanWarParallelModesV138';",
  "export * from './app/game/systems/clanWarParallelModesV139';",
  "export * from './app/game/systems/clanWarRegroupV144';",
  "export * from './app/game/systems/clanWarAssaultRegroupV144';",
  "export * from './app/game/systems/clanWarBraceV143';",
].join("\n"), resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", target: "node22" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules = api.DEFAULT_WAR_RULES_V6;
const patchArena = (state, patch) => ({ ...state, active: { ...state.active, assault: { ...state.active.assault, ...patch } } });
const saved = state => {
  const restored = api.readWarOperationsV115(JSON.stringify(state), rules);
  assert(restored, "the real save reader must accept every committed state");
  return restored;
};
function begin(unitIds = ["W3-U01"], change = value => value, selectedCount = unitIds.length) {
  let state = api.createWarOperationsV115(rules);
  state.teams = unitIds.map((id, index) => api.createWarTeamV6(id, `v237-team-${index}`, rules));
  state = change(state);
  const ids = state.teams.slice(0, selectedCount).map(team => team.id);
  const target = rules.territories.find(site => site.id !== state.baseId && !api.warMissionEligibleV115(state, rules, site.id, ids));
  assert(target);
  const launch = api.beginWarOperationV115(state, "assault", target.id, ids, rules, 0);
  assert(launch.accepted, launch.message);
  return patchArena(launch.state, { ap: 100 });
}
function deployed(unitIds = ["W3-U01"], change, selectedCount) {
  let state = begin(unitIds, change, selectedCount);
  for (const id of state.active.teamIds) {
    if (state.active.assault.actors.length) state = api.stepAssaultV115(state, rules).state;
    const result = api.deployAssaultUnitV115(state, id, rules);
    assert(result.accepted, result.message); state = result.state;
  }
  return saved(state);
}
const actor = (state, index = 0) => state.active.assault.actors.find(item => item.teamId === state.active.teamIds[index]);
function fallenPatient() {
  let state = deployed(["W3-U01", "W3-U17", "W3-U18"], undefined, 2);
  const victim = actor(state), carrier = actor(state, 1);
  state = patchArena(state, { actors: [{ ...victim, x: 24, hp: 1 }, { ...carrier, x: 20.5 },
    { id: "v237-rival", teamId: null, unitId: "W3-U08", side: "rival", x: 25, hp: 1 }] });
  saved(state);
  const hit = api.stepAssaultV115(state, rules);
  assert(hit.assaultStep.shots.some(shot => shot.targetId === victim.id));
  assert(hit.assaultStep.defeated.some(item => item.id === victim.id));
  assert.equal(hit.state.active.assault.supportV237.patients.length, 1);
  assert(!hit.state.active.assault.actors.some(item => item.id === victim.id));
  return saved(hit.state);
}
function medicalSetup() {
  let state = deployed(["W3-U07", "W3-U18"]);
  const cover = api.warAssaultPositionsV236(state.active.targetId, rules)[0];
  const target = actor(state), medic = actor(state, 1);
  state = patchArena(state, { actors: [{ ...target, x: cover.x + 1, hp: target.hp - 5 }, { ...medic, x: cover.x - 1 }] });
  state = api.commandWarAssaultOrderV236(state, target.teamId, "hold", rules).state;
  state = api.commandWarAssaultOrderV236(state, medic.teamId, "hold", rules).state;
  return saved(state);
}

test("new deployments use actual fit members, source XP and fatigue without retroactive changes to legacy actors", () => {
  const base = deployed(["W3-U07"]), full = actor(base);
  const partial = deployed(["W3-U07"], state => ({ ...state, teams: state.teams.map(team => ({ ...team, fatigue: 100,
    members: team.members.map((member, index) => ({ ...member, status: index ? "wounded" : "fit" })) })) }));
  const veteran = deployed(["W3-U07"], state => ({ ...state, teams: state.teams.map(team => ({ ...team,
    members: team.members.map(member => ({ ...member, xp: 80 })) })) }));
  assert.equal(full.hp, 16); assert.equal(actor(partial).hp, 4); assert.equal(actor(veteran).hp, 19);
  assert.equal(full.assaultReadinessV237.damage, 6);
  assert.equal(actor(partial).assaultReadinessV237.damage, 1);
  assert.equal(actor(veteran).assaultReadinessV237.damage, 7);
  assert.equal(actor(partial).assaultReadinessV237.memberIds.length, 1);
  const legacy = patchArena(partial, { supportV237: undefined, actors: [{ ...actor(partial), hp: 16, assaultReadinessV237: undefined }] });
  const restored = saved(legacy);
  assert.equal(actor(restored).hp, 16);
  assert.equal(actor(api.stepAssaultV115(restored, rules).state).hp, 16);
  assert.equal(api.warAssaultActorDamageV237(actor(restored), rules), 6);
  const enemy = { id: "range-test", teamId: null, unitId: "W3-U18", side: "rival", x: 10, hp: 40 };
  const fight = api.warAssaultContactV141([{ ...actor(partial), x: 5 }, enemy], rules, {}, 1);
  assert.equal(fight.shots.find(shot => shot.attackerId === actor(partial).id).damage, 1);
});

test("paid deployment readiness is stable when remaining camp RAV change", () => {
  const state = deployed(["W3-U07"]);
  const spent = { ...state, rav: 0 };
  assert.deepEqual(actor(saved(spent)).assaultReadinessV237, actor(state).assaultReadinessV237);
  const corrupt = structuredClone(state); corrupt.active.assault.actors[0].assaultReadinessV237.damage++;
  assert.equal(api.readWarOperationsV115(JSON.stringify(corrupt), rules), null);
  const overHealed = structuredClone(state); overHealed.active.assault.actors[0].hp++;
  assert.equal(api.readWarOperationsV115(JSON.stringify(overHealed), rules), null);
  const forgedMembers = structuredClone(state); const record = forgedMembers.active.assault.actors[0].assaultReadinessV237;
  record.memberIds = [record.memberIds.join("|")];
  assert.equal(api.readWarOperationsV115(JSON.stringify(forgedMembers), rules), null);
});

test("repeating a harmless one-exchange sortie cannot grant retreat XP", () => {
  let state = begin(), id = state.teams[0].id;
  state = api.deployAssaultUnitV115(state, id, rules).state;
  state = api.stepAssaultV115(state, rules).state;
  const requested = api.leaveWarOperationV115(state, rules);
  assert(requested.accepted); assert(requested.state.active, "the button requests a return, not an instant report");
  assert.equal(requested.state.active.assault.ap, state.active.assault.ap - 8);
  assert.equal(api.leaveWarOperationV115(requested.state, rules).accepted, false);
  state = saved(api.stepAssaultV115(saved(requested.state), rules).state);
  assert.equal(state.active, null);
  assert.equal(state.teams[0].members[0].xp, 0);
  assert.equal(state.teams[0].fatigue, 0);
  assert.equal(state.reports.length, 1);
  assert.equal(api.leaveWarOperationV115(state, rules).accepted, false);
  const untouched = begin(); const cancelled = api.leaveWarOperationV115(untouched, rules);
  assert(cancelled.accepted); assert.equal(cancelled.state.teams[0].members[0].xp, 0);
});

test("general retreat traverses the actual line and extracts only after arrival with the native AP cost", () => {
  let state = deployed(), unit = actor(state);
  state = patchArena(state, { actors: [{ ...unit, x: 38 }] });
  const ap = state.active.assault.ap;
  state = api.leaveWarOperationV115(state, rules).state;
  assert.equal(actor(state).x, 38);
  assert.equal(state.active.assault.ap, ap - 8);
  assert.equal(api.queueWarAssaultDeploymentV235(state, state.active.teamIds[0], rules).accepted, false);
  let prior = 38, steps = 0, last;
  while (state.active && steps++ < 15) {
    const update = api.stepAssaultV115(state, rules); last = update;
    state = saved(update.state);
    if (state.active) { const current = actor(state).x; assert(current <= prior && prior - current <= 3.25 + 1e-8); prior = current; }
  }
  assert(!state.active); assert(steps > 4);
  assert(last.assaultStep.field.assault.extractedIds.includes(unit.teamId));
  assert.equal(last.assaultStep.field.assault.ap, Math.min(100, ap - 8 + steps * 9) - 10);
  assert.equal(state.teams[0].members[0].xp, 0);
});

test("a real exchange followed by actual extraction credits six XP once and preserves exposure fatigue", () => {
  let state = deployed(["W3-U07"]), ally = actor(state);
  state = patchArena(state, { actors: [{ ...ally, x: 16 }, { id: "threat", unitId: "W3-U18", teamId: null, side: "rival", x: 18, hp: 1 }] });
  state = saved(api.stepAssaultV115(state, rules).state);
  assert(state.active.assault.supportV237.threatTeamIds.includes(ally.teamId));
  state = api.withdrawWarAssaultSquadV137(state, ally.teamId, rules).state;
  state = saved(api.leaveWarOperationV115(saved(state), rules).state);
  assert.equal(state.teams[0].members[0].xp, 6); assert.equal(state.teams[0].fatigue, 20);
  assert.equal(state.teams[0].resultReceipts.length, 1);
  assert.equal(api.leaveWarOperationV115(state, rules).accepted, false);
});

test("a fallen formation creates one existing wounded member and U17 transports that identity physically", () => {
  let state = fallenPatient(); const carrierId = state.active.teamIds[1];
  const patient = state.active.assault.supportV237.patients[0], sourceMember = state.teams[0].members[0].id;
  assert.equal(patient.memberId, sourceMember); assert.equal(patient.x, 24);
  const before = structuredClone(state);
  const order = api.commandWarAssaultRescueV237(state, carrierId, patient.id, rules);
  assert(order.accepted, order.message); assert.deepEqual(state, before);
  assert.equal(actor(order.state, 1).x, actor(state, 1).x);
  state = saved(api.stepAssaultV115(saved(order.state), rules).state);
  assert.equal(state.active.assault.supportV237.patients[0].phase, "carried");
  assert.equal(state.active.assault.supportV237.patients[0].carrierTeamId, carrierId);
  assert.equal(api.issueWarAssaultSpecialV117(state, carrierId, rules).accepted, false);
  assert.equal(api.toggleWarAssaultCloakV115(state, carrierId, rules).accepted, false);
  assert.equal(api.withdrawWarAssaultSquadV137(state, carrierId, rules).accepted, false);
  while (actor(state, 1).x > 18) {
    const prior = actor(state, 1).x; const step = api.stepAssaultV115(state, rules); state = saved(step.state);
    assert(prior - actor(state, 1).x <= 1.8 + 1e-8);
    assert(!step.assaultStep.shots.some(shot => shot.attackerId === carrierId));
    assert.equal(api.warAssaultPatientPositionV237(state.active.assault.supportV237.patients[0], state.active.assault), actor(state, 1).x);
  }
  state = saved(api.withdrawWarAssaultSquadV137(state, carrierId, rules).state);
  assert.equal(state.active.assault.supportV237.patients[0].phase, "evacuated");
  state = saved(api.leaveWarOperationV115(state, rules).state);
  assert.equal(state.strandedPatientsV237.length, 0);
  assert.equal(state.teams[0].members[0].status, "wounded");
  assert.equal(state.teams[0].members[0].id, sourceMember);
  const care = api.queueWarTreatmentV116(state, state.teams[0].id, sourceMember, state.teams[2].id, 1000, rules);
  assert(care.accepted, care.message);
});

test("losing a carrier drops the original patient and records the carrier's own distinct casualty", () => {
  let state = fallenPatient(), carrierId = state.active.teamIds[1];
  const patientId = state.active.assault.supportV237.patients[0].id;
  state = api.commandWarAssaultRescueV237(state, carrierId, patientId, rules).state;
  state = api.stepAssaultV115(state, rules).state;
  const carrier = actor(state, 1), at = carrier.x;
  state = patchArena(state, { actors: [{ ...carrier, hp: 1 }, { id: "carrier-threat", unitId: "W3-U08", teamId: null, side: "rival", x: at + 1, hp: 15 }] });
  const hit = api.stepAssaultV115(state, rules); state = saved(hit.state);
  const original = state.active.assault.supportV237.patients.find(patient => patient.id === patientId);
  assert.equal(original.phase, "waiting"); assert.equal(original.carrierTeamId, null);
  assert.equal(original.x, hit.assaultStep.defeated.find(item => item.teamId === carrierId).x, "the patient drops after the carrier's real movement in this exchange");
  assert.equal(state.active.assault.supportV237.patients.length, 2);
  assert(hit.assaultStep.careEvents.some(event => event.kind === "drop" && event.patientId === patientId));
  assert.equal(Object.keys(state.active.assault.supportV237.rescueOrders).length, 0);
  state = saved(api.leaveWarOperationV115(state, rules).state);
  assert.equal(state.strandedPatientsV237.length, 2);
  assert.equal(state.teams[0].members[0].status, "wounded");
  assert.equal(state.teams[1].members[0].status, "wounded");
});

test("cancelled portage drops once without refund, cloning, extraction or resurrection", () => {
  let state = fallenPatient(), carrierId = state.active.teamIds[1], patientId = state.active.assault.supportV237.patients[0].id;
  state = api.commandWarAssaultRescueV237(state, carrierId, patientId, rules).state;
  state = api.stepAssaultV115(state, rules).state;
  const ap = state.active.assault.ap, rav = state.rav, at = actor(state, 1).x;
  const cancelled = api.cancelWarAssaultSupportV237(state, carrierId, rules);
  assert(cancelled.accepted); state = saved(cancelled.state);
  assert.equal(state.active.assault.ap, ap); assert.equal(state.rav, rav);
  assert.equal(state.active.assault.supportV237.patients.length, 1);
  assert.equal(state.active.assault.supportV237.patients[0].phase, "waiting");
  assert.equal(state.active.assault.supportV237.patients[0].x, at);
  assert.equal(api.cancelWarAssaultSupportV237(state, carrierId, rules).accepted, false);
  assert.equal(api.commandWarAssaultRescueV237(state, carrierId, patientId, rules).state.active.assault.ap, ap - 4);
  assert(!state.active.assault.actors.some(item => item.teamId === state.teams[0].id));
});

test("the older tactical drawer cannot bypass occupied hands or accelerate a general retreat", () => {
  const baseline = medicalSetup(), targetId = baseline.active.teamIds[0], medicId = baseline.active.teamIds[1];
  const busy = api.commandWarAssaultStabilizeV237(baseline, medicId, targetId, rules).state;
  const commands = [
    state => api.commandWarAssaultSurgeV138(state, medicId, rules),
    state => api.fallbackWarAssaultV139(state, medicId, rules),
    state => api.commandWarAssaultRegroupV144(state, medicId, targetId, rules),
    state => api.regroupWarAssaultV144(state, medicId, targetId, rules),
    state => api.commandWarAssaultBraceV143(state, medicId, rules),
  ];
  for (const command of commands) {
    assert(command(baseline).accepted, "the comparison order was available before care");
    const result = command(busy); assert(!result.accepted); assert.equal(result.state, busy);
  }
  const retreat = api.leaveWarOperationV115(baseline, rules).state;
  for (const command of commands) {
    const result = command(retreat); assert(!result.accepted); assert.equal(result.state, retreat);
  }
  let carried = fallenPatient(); const carrierId = carried.active.teamIds[1];
  carried = api.commandWarAssaultRescueV237(carried, carrierId, carried.active.assault.supportV237.patients[0].id, rules).state;
  carried = saved(api.stepAssaultV115(carried, rules).state);
  assert.equal(api.fallbackWarAssaultV139(carried, carrierId, rules).accepted, false);
  assert.equal(api.commandWarAssaultSurgeV138(carried, carrierId, rules).accepted, false);
});

test("unrecovered patients survive reports and reloads, block camp treatment, and can be retrieved on the same territory", () => {
  let state = fallenPatient(), carrierId = state.active.teamIds[1], territoryId = state.active.targetId;
  const patientId = state.active.assault.supportV237.patients[0].id;
  state = api.leaveWarOperationV115(state, rules).state;
  for (let guard = 0; state.active && guard < 10; guard++) state = saved(api.stepAssaultV115(state, rules).state);
  assert(!state.active); assert.equal(state.strandedPatientsV237.length, 1);
  const patient = state.strandedPatientsV237[0]; assert.equal(patient.id, patientId);
  const care = api.queueWarTreatmentV116(state, patient.teamId, patient.memberId, state.teams[2].id, 1000, rules);
  assert(!care.accepted); assert.match(care.message, /terrain/);
  const second = api.beginWarOperationV115(state, "assault", territoryId, [carrierId], rules, 1000);
  assert(second.accepted, second.message); state = patchArena(second.state, { ap: 100 });
  assert.equal(state.active.assault.supportV237.patients[0].id, patientId);
  state = api.deployAssaultUnitV115(state, carrierId, rules).state;
  state = saved(api.commandWarAssaultRescueV237(state, carrierId, patientId, rules).state);
  for (let guard = 0; state.active.assault.supportV237.patients[0].phase !== "carried" && guard < 15; guard++) state = saved(api.stepAssaultV115(state, rules).state);
  assert.equal(state.active.assault.supportV237.patients[0].phase, "carried");
  for (let guard = 0; actor(state).x > 18 && guard < 15; guard++) state = saved(api.stepAssaultV115(state, rules).state);
  state = saved(api.withdrawWarAssaultSquadV137(state, carrierId, rules).state);
  state = saved(api.leaveWarOperationV115(state, rules).state);
  assert.equal(state.strandedPatientsV237.length, 0);
  assert.equal(state.teams[0].members[0].status, "wounded");
  assert(api.queueWarTreatmentV116(state, patient.teamId, patient.memberId, state.teams[2].id, 2000, rules).accepted);
});

test("U18 care consumes real RAV once, requires contact and cover, and restores at most four tactical HP after two exchanges", () => {
  let state = medicalSetup(), targetId = state.active.teamIds[0], medicId = state.active.teamIds[1];
  const originalHp = actor(state).hp, rav = state.rav, before = structuredClone(state);
  const order = api.commandWarAssaultStabilizeV237(state, medicId, targetId, rules);
  assert(order.accepted, order.message); assert.deepEqual(state, before);
  assert.equal(order.state.rav, rav - rules.units.find(unit => unit.id === "W3-U18").upkeepRav);
  state = saved(api.stepAssaultV115(saved(order.state), rules).state);
  assert.equal(actor(state).hp, originalHp);
  assert.equal(state.active.assault.supportV237.medicalOrders[medicId].progress, 1);
  const last = api.stepAssaultV115(saved(state), rules); state = saved(last.state);
  assert.equal(actor(state).hp, originalHp + 4);
  assert.equal(state.rav, order.state.rav);
  assert(last.assaultStep.careEvents.some(event => event.kind === "healed" && event.amount === 4));
  assert(!last.assaultStep.shots.some(shot => shot.attackerId === medicId));
  assert.equal(api.commandWarAssaultStabilizeV237(state, medicId, targetId, rules).accepted, false);
  assert.deepEqual(state.teams, before.teams, "field care never changes member statuses or XP");
  const distant = patchArena(before, { actors: before.active.assault.actors.map(item => item.teamId === medicId ? { ...item, x: 5 } : item) });
  assert.equal(api.commandWarAssaultStabilizeV237(distant, medicId, targetId, rules).accepted, false);
  const exposed = patchArena(before, { tacticsV236: { ...before.active.assault.tacticsV236, covers: before.active.assault.tacticsV236.covers.map(item => ({ ...item, integrity: 0 })) } });
  assert.equal(api.commandWarAssaultStabilizeV237(exposed, medicId, targetId, rules).accepted, false);
});

test("movement, impact and deliberate cancellation interrupt medical work without a refund or later free healing", () => {
  for (const reason of ["movement", "impact", "cancel"]) {
    let state = medicalSetup(), targetId = state.active.teamIds[0], medicId = state.active.teamIds[1];
    state = api.commandWarAssaultStabilizeV237(state, medicId, targetId, rules).state;
    const rav = state.rav, hp = actor(state).hp;
    if (reason === "movement") state = patchArena(state, { actors: state.active.assault.actors.map(item => item.teamId === targetId ? { ...item, x: item.x + 1 } : item) });
    if (reason === "impact") state = patchArena(state, { actors: [...state.active.assault.actors, { id: "care-shot", teamId: null, unitId: "W3-U18", side: "rival", x: actor(state).x + 2, hp: 1 }] });
    if (reason === "cancel") {
      state = saved(api.cancelWarAssaultSupportV237(state, medicId, rules).state);
      assert.equal(api.cancelWarAssaultSupportV237(state, medicId, rules).accepted, false);
    }
    const step = api.stepAssaultV115(state, rules); state = saved(step.state);
    assert(!state.active.assault.supportV237.medicalOrders[medicId], reason);
    assert.equal(state.rav, rav); assert(actor(state).hp <= hp);
    assert.equal(api.commandWarAssaultStabilizeV237(state, medicId, targetId, rules).accepted, false);
    if (reason !== "cancel") assert(step.assaultStep.careEvents.some(event => event.kind === "care-interrupted"));
  }
});

test("a fatal simultaneous hit cannot be undone by pending medical completion", () => {
  let state = medicalSetup(), targetId = state.active.teamIds[0], medicId = state.active.teamIds[1];
  state = api.commandWarAssaultStabilizeV237(state, medicId, targetId, rules).state;
  state = api.stepAssaultV115(state, rules).state;
  state = patchArena(state, { actors: [...state.active.assault.actors.map(item => item.teamId === targetId ? { ...item, hp: 1 } : item),
    { id: "fatal-care-hit", teamId: null, unitId: "W3-U08", side: "rival", x: actor(state).x + 1, hp: 1 }] });
  const next = api.stepAssaultV115(state, rules);
  assert(!next.state.active.assault.actors.some(item => item.teamId === targetId));
  assert(!next.assaultStep.careEvents.some(event => event.kind === "healed"));
  assert.equal(next.state.active.assault.supportV237.patients[0].teamId, targetId);
  saved(next.state);
});

test("support archives reject invented identities, duplicate carriers, forged consumables and extraction credit", () => {
  const state = fallenPatient();
  const mutations = [
    copy => { copy.active.assault.supportV237.patients[0].memberId = "missing-member"; },
    copy => { copy.active.assault.supportV237.patients[0].x = -1; },
    copy => { copy.active.assault.supportV237.patients[0].phase = "carried"; copy.active.assault.supportV237.patients[0].carrierTeamId = copy.active.teamIds[0]; },
    copy => { copy.active.assault.supportV237.patients.push({ ...copy.active.assault.supportV237.patients[0] }); },
    copy => { copy.active.assault.supportV237.patients = []; },
    copy => { copy.active.assault.supportV237.patients[0].phase = "evacuated"; },
    copy => { copy.active.assault.supportV237.extractedThreatIds = [copy.active.teamIds[1]]; },
  ];
  for (const mutate of mutations) { const copy = structuredClone(state); mutate(copy); assert.equal(api.readWarOperationsV115(JSON.stringify(copy), rules), null); }
  const medical = medicalSetup(), started = api.commandWarAssaultStabilizeV237(medical, medical.active.teamIds[1], medical.active.teamIds[0], rules).state;
  const corrupt = structuredClone(started); corrupt.active.assault.supportV237.medicalOrders[medical.active.teamIds[1]].paidRav++;
  assert.equal(api.readWarOperationsV115(JSON.stringify(corrupt), rules), null);
  const tooSoon = structuredClone(started); tooSoon.active.assault.supportV237.medicalOrders[medical.active.teamIds[1]].progress = 1;
  assert.equal(api.readWarOperationsV115(JSON.stringify(tooSoon), rules), null);
  const same = api.stepAssaultV115(started, rules), restored = api.stepAssaultV115(saved(started), rules);
  assert.deepEqual(same, restored, "resuming an active care order is deterministic and does not charge it again");
});
