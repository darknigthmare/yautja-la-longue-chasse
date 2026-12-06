import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/systems/clanWarBibleV6';",
  "export * from './app/game/systems/clanWarOperationsV115';",
  "export * from './app/game/systems/clanWarAssaultTerrainV236';",
  "export * from './app/game/systems/clanWarAssaultContactV141';",
  "export * from './app/game/systems/clanWarParallelModesV137';",
].join("\n"), resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules = api.DEFAULT_WAR_RULES_V6;
const withArena = (state, patch) => ({ ...state, active: { ...state.active, assault: { ...state.active.assault, ...patch } } });

function begin(unitIds = ["W3-U01"]) {
  const initial = api.createWarOperationsV115(rules);
  initial.teams = unitIds.map((id, index) => api.createWarTeamV6(id, `v236-team-${index}`, rules));
  initial.rav = Math.min(80, rules.parameters.rav_cap);
  const ids = initial.teams.map(team => team.id);
  const target = rules.territories.find(site => site.id !== initial.baseId && !api.warMissionEligibleV115(initial, rules, site.id, ids));
  assert(target, "source-supported affordable route");
  const result = api.beginWarOperationV115(initial, "assault", target.id, ids, rules, 1000);
  assert(result.accepted, result.message);
  return withArena(result.state, { ap: 100 });
}
function deployed(unitIds = ["W3-U01"]) {
  let state = begin(unitIds);
  for (const id of state.active.teamIds) {
    if (state.active.assault.actors.length) state = api.stepAssaultV115(state, rules).state;
    const result = api.deployAssaultUnitV115(state, id, rules);
    assert(result.accepted, result.message); state = result.state;
  }
  return state;
}
const positions = state => api.warAssaultPositionsV236(state.active.targetId, rules);
function exchange(arena, tick = 1) {
  const prepared = api.prepareWarAssaultTerrainV236(arena, rules, tick);
  const result = api.warAssaultContactV141(arena.actors, rules, {}, tick, {}, {}, {}, prepared.policy);
  return { ...result, ...prepared.finish(result.actors.filter(actor => actor.hp > 0)) };
}

test("new mandates contain deterministic bounded terrain; legacy archives keep their old movement", () => {
  const state = deployed(), arena = state.active.assault;
  assert.equal(arena.tacticsV236.version, 236);
  assert.equal(positions(state).length, 3);
  assert.deepEqual(arena.tacticsV236.covers, positions(state).map(({ id, integrity }) => ({ id, integrity })));
  assert(api.readWarOperationsV115(JSON.stringify(state), rules));
  const legacy = withArena(state, { tacticsV236: undefined, supportV237: undefined,
    actors: arena.actors.map(actor => ({ ...actor, assaultReadinessV237: undefined })) });
  const loaded = api.readWarOperationsV115(JSON.stringify(legacy), rules);
  assert(loaded); assert.equal(loaded.active.assault.tacticsV236, undefined);
  const actor = { ...loaded.active.assault.actors[0], x: positions(state)[1].x - 3 };
  const next = api.stepAssaultV115(withArena(loaded, { actors: [actor] }), rules);
  assert.equal(next.state.active.assault.actors[0].x - actor.x, 3.25);
  assert.equal(api.commandWarAssaultOrderV236(legacy, actor.teamId, "hold", rules).accepted, false);
});

test("an occupy order costs once, travels physically without firing, then holds inside the cover", () => {
  let state = deployed(), actor = state.active.assault.actors[0];
  const point = positions(state)[0], before = structuredClone(state);
  const order = api.commandWarAssaultOrderV236(state, actor.teamId, "position", rules, point.id);
  assert(order.accepted, order.message);
  assert.deepEqual(state, before);
  assert.equal(order.state.active.assault.ap, state.active.assault.ap - 4);
  assert.equal(order.state.active.assault.actors[0].x, actor.x, "issuing an order never teleports");
  assert.equal(api.commandWarAssaultOrderV236(order.state, actor.teamId, "position", rules, point.id).accepted, false);
  state = order.state;
  for (let n = 0; n < 7; n++) {
    const old = state.active.assault.actors.find(unit => unit.id === actor.id);
    const stepped = api.stepAssaultV115(state, rules);
    const current = stepped.state.active.assault.actors.find(unit => unit.id === actor.id);
    assert(current.x - old.x <= 3.25 + 1e-9);
    state = stepped.state;
  }
  actor = state.active.assault.actors.find(unit => unit.id === actor.id);
  assert(Math.abs(actor.x - point.x) <= point.radius);
  const held = api.stepAssaultV115(state, rules).state.active.assault.actors.find(unit => unit.id === actor.id);
  assert.equal(held.x, actor.x);
  assert(state.active.assault.tacticsV236.reachedPositionIds.includes(point.id));
  const exposed = { ...actor, x: point.x - 7, hp: 30 };
  const enemy = { id: "close-enemy", teamId: null, unitId: "W3-U18", side: "rival", x: point.x - 1, hp: 30 };
  const moveUnderFire = exchange({ ...state.active.assault, actors: [exposed, enemy] }, state.active.tick + 1);
  assert(moveUnderFire.actors.find(unit => unit.id === actor.id).x > exposed.x);
  assert(!moveUnderFire.shots.some(shot => shot.attackerId === actor.id));
});

test("finite cover absorbs actual ranged damage once and close combat bypasses it", () => {
  const state = deployed(), point = positions(state)[0];
  const ally = { ...state.active.assault.actors[0], x: point.x, hp: 40 };
  const first = { id: "rival-a", teamId: null, unitId: "W3-U13", side: "rival", x: point.x + 10, hp: 40 };
  const second = { ...first, id: "rival-b", x: point.x + 11 };
  const arena = { ...state.active.assault, actors: [ally, first, second], tacticsV236: { ...state.active.assault.tacticsV236,
    covers: state.active.assault.tacticsV236.covers.map(item => item.id === point.id ? { ...item, integrity: 1 } : item) } };
  const before = structuredClone(arena), result = exchange(arena);
  assert.equal(result.actors.find(actor => actor.id === ally.id).hp, 27, "14 incoming damage minus the one remaining cover point");
  assert.equal(result.tactics.covers.find(item => item.id === point.id).integrity, 0);
  assert.equal(result.events.filter(event => event.kind === "cover-break").length, 1);
  assert.equal(result.events.filter(event => event.positionId === point.id).reduce((sum, event) => sum + event.amount, 0), 1);
  assert.deepEqual(arena, before);
  const reversed = exchange({ ...arena, actors: [...arena.actors].reverse() });
  assert.deepEqual(reversed.actors.toSorted((a, b) => a.id.localeCompare(b.id)), result.actors.toSorted((a, b) => a.id.localeCompare(b.id)));
  assert.deepEqual(reversed.tactics, result.tactics);
  const melee = { ...first, unitId: "W3-U08", x: point.x + 2 };
  const close = exchange({ ...arena, actors: [ally, melee] });
  assert.equal(close.actors.find(actor => actor.id === ally.id).hp, 32);
  assert.equal(close.tactics.covers.find(item => item.id === point.id).integrity, 1);
});

test("the rough threshold slows a real crossing, without taxing a clear approach or adding AP", () => {
  const state = deployed(), point = positions(state)[1], actor = state.active.assault.actors[0];
  const open = exchange({ ...state.active.assault, actors: [{ ...actor, x: point.x - 12 }] });
  const rough = exchange({ ...state.active.assault, actors: [{ ...actor, x: point.x - 3 }] });
  assert.equal(open.actors[0].x - (point.x - 12), 3.25);
  assert(Math.abs(rough.actors[0].x - (point.x - 3) - 3.25 * .55) < 1e-9);
  assert.equal(open.shots.length, 0); assert.equal(rough.shots.length, 0);
  assert.deepEqual(rough.tactics.covers, state.active.assault.tacticsV236.covers);
});

test("a breaking cover cannot cancel simultaneous retaliation when actor IDs or array order change", () => {
  const state = deployed(["W3-U03"]), point = positions(state)[0];
  const base = state.active.assault;
  const outcomes = [];
  for (const rivalFirst of [false, true]) for (const reverseArray of [false, true]) {
    const ally = { ...base.actors[0], id: rivalFirst ? "z-ally" : "a-ally", x: point.x - 8, hp: 10 };
    const rival = { id: rivalFirst ? "a-rival" : "z-rival", teamId: null, unitId: "W3-U13", side: "rival", x: point.x, hp: 3, assaultSpawnHpV236: 10 };
    const actors = reverseArray ? [rival, ally] : [ally, rival];
    const arena = { ...base, actors, tacticsV236: { ...base.tacticsV236,
      covers: base.tacticsV236.covers.map(item => item.id === point.id ? { ...item, integrity: 1 } : item) } };
    const before = structuredClone(arena), result = exchange(arena);
    const normalized = {
      allyHp: result.actors.find(actor => actor.id === ally.id).hp,
      rivalHp: result.actors.find(actor => actor.id === rival.id).hp,
      cover: result.tactics.covers.find(item => item.id === point.id).integrity,
      shots: result.shots.map(shot => ({ side: shot.attackerId === ally.id ? "ally" : "rival", damage: shot.damage })).toSorted((a, b) => a.side.localeCompare(b.side)),
    };
    assert.deepEqual(normalized, { allyHp: 3, rivalHp: 0, cover: 0, shots: [{ side: "ally", damage: 3 }, { side: "rival", damage: 7 }] });
    assert.equal(result.events.filter(event => event.kind === "cover-break").length, 1);
    assert.deepEqual(arena, before); outcomes.push(normalized);
  }
  for (const outcome of outcomes) assert.deepEqual(outcome, outcomes[0]);
});

test("continuous retreat spends 8 AP once, holds fire and cannot cross a friendly counter-order", () => {
  let state = deployed(["W3-U01", "W3-U01"]);
  const [rear, front] = state.active.assault.actors;
  state = withArena(state, { ap: 60, actors: [{ ...rear, x: 30 }, { ...front, x: 34 }] });
  const ordered = api.commandWarAssaultOrderV236(state, front.teamId, "retreat", rules);
  assert(ordered.accepted, ordered.message); assert.equal(ordered.state.active.assault.ap, 52);
  const result = api.stepAssaultV115(ordered.state, rules);
  const a = result.state.active.assault.actors.find(actor => actor.id === rear.id), b = result.state.active.assault.actors.find(actor => actor.id === front.id);
  assert(a.x <= b.x - .5 + 1e-9, "friendly counter-orders cannot exchange sides in one tick");
  assert(b.x < 34); assert.equal(result.assaultStep.shots.length, 0);
  assert.equal(result.state.active.assault.ap, 61);
  assert.equal(api.commandWarAssaultOrderV236(result.state, front.teamId, "retreat", rules).accepted, false);
  const isolated = withArena(ordered.state, { actors: [{ ...front, x: 26 }] });
  let retreat = isolated;
  for (let n = 0; n < 5; n++) retreat = api.stepAssaultV115(retreat, rules).state;
  assert(retreat.active.assault.actors[0].x <= 18);
  const extracted = api.withdrawWarAssaultSquadV137(retreat, front.teamId, rules);
  assert(extracted.accepted, extracted.message);
  assert(extracted.state.active.assault.extractedIds.includes(front.teamId));
  assert.equal(api.deployAssaultUnitV115(extracted.state, front.teamId, rules).accepted, false);
});

test("rival intent reacts to visible pressure, usable cover and wounds without healing", () => {
  const state = deployed(), point = positions(state)[2], ally = { ...state.active.assault.actors[0], x: point.x - 16, hp: 30 };
  const rival = { id: "rival-reactive", teamId: null, unitId: "W3-U13", side: "rival", x: point.x - 8, hp: 3 };
  let arena = { ...state.active.assault, actors: [ally, rival] };
  assert.equal(api.warAssaultEnemyIntentV236(rival, arena, rules).kind, "withdraw");
  const result = exchange(arena);
  const after = result.actors.find(actor => actor.id === rival.id);
  assert(after.x > rival.x); assert(after.hp <= rival.hp, "withdrawal never heals");
  assert(!result.shots.some(shot => shot.attackerId === rival.id));
  const inCover = { ...rival, x: point.x, hp: 10 };
  arena = { ...arena, actors: [{ ...ally, x: point.x - 10 }, inCover] };
  assert.equal(api.warAssaultEnemyIntentV236(inCover, arena, rules).kind, "cover");
  const unseen = { ...ally, assaultCloak: { active: true, energy: 5 } };
  assert.equal(api.warAssaultEnemyIntentV236(rival, { ...arena, actors: [unseen, rival] }, rules).kind, "advance");
  const partial = { ...rival, assaultSpawnHpV236: 3 };
  assert.notEqual(api.warAssaultEnemyIntentV236(partial, { ...arena, actors: [ally, partial] }, rules).kind, "withdraw", "an intact partial source wave is not a wounded full squad");
});

test("U07 locks only the real threshold, reduces a frontal hit and expires after three exchanges", () => {
  let state = deployed(["W3-U07"]), actor = state.active.assault.actors[0];
  assert.equal(api.commandWarAssaultSkillV236(state, actor.teamId, rules).accepted, false);
  const threshold = positions(state)[1]; actor = { ...actor, x: threshold.x, hp: 40 };
  const enemy = { id: "rival-lancer", teamId: null, unitId: "W3-U07", side: "rival", x: threshold.x + 5, hp: 40 };
  state = withArena(state, { ap: 100, actors: [actor, enemy] });
  const used = api.commandWarAssaultSkillV236(state, actor.teamId, rules);
  assert(used.accepted, used.message); assert.equal(used.state.active.assault.ap, 82);
  assert.equal(api.commandWarAssaultSkillV236(used.state, actor.teamId, rules).accepted, false);
  assert.equal(used.state.active.assault.actors[0].hp, actor.hp, "locking adds no HP");
  const result = exchange(used.state.active.assault, 1);
  assert.equal(result.actors.find(unit => unit.id === actor.id).hp, 35, "source attack 6, one genuine protection point");
  assert(result.events.some(event => event.kind === "brace-hit" && event.amount === 1));
  const behind = exchange({ ...used.state.active.assault, actors: [actor, { ...enemy, x: actor.x - 5 }] }, 1);
  assert.equal(behind.actors.find(unit => unit.id === actor.id).hp, 34, "no rear protection invented");
  let current = withArena(used.state, { actors: [actor] });
  for (let tick = 1; tick <= 3; tick++) current = api.stepAssaultV115(current, rules).state;
  assert.equal(current.active.assault.actors[0].x, actor.x);
  assert.equal(current.active.assault.tacticsV236.lockedUntil[actor.teamId], undefined);
  assert(api.stepAssaultV115(current, rules).state.active.assault.actors[0].x > actor.x);
});

test("U14 ruptures cover with a real paid hit and cannot fire during the two recovery exchanges", () => {
  let state = deployed(["W3-U14"]), actor = state.active.assault.actors[0], point = positions(state)[0];
  actor = { ...actor, x: point.x - 10, hp: 40 };
  const target = { id: "rival-armoured", teamId: null, unitId: "W3-U10", side: "rival", x: point.x, hp: 60 };
  state = withArena(state, { ap: 100, actors: [actor, target] });
  const used = api.commandWarAssaultSkillV236(state, actor.teamId, rules);
  assert(used.accepted, used.message); assert.equal(used.state.active.assault.ap, 76);
  assert.equal(used.state.active.tick, state.active.tick);
  assert.equal(used.state.active.assault.actors.find(unit => unit.id === target.id).hp, 40);
  assert.equal(used.state.active.assault.tacticsV236.covers.find(item => item.id === point.id).integrity, point.integrity - 6);
  assert.deepEqual(used.assaultStep.shots, [{ attackerId: actor.id, targetId: target.id, damage: 20 }]);
  assert.equal(api.issueWarAssaultSpecialV117(used.state, actor.teamId, rules).accepted, false);
  for (const tick of [1, 2]) assert(!exchange(used.state.active.assault, tick).shots.some(shot => shot.attackerId === actor.id));
  assert(exchange(used.state.active.assault, 3).shots.some(shot => shot.attackerId === actor.id));
  const regular = api.issueWarAssaultSpecialV117(state, actor.teamId, rules);
  assert.equal(regular.assaultStep.shots[0].damage, 18, "ordinary concentrated fire respects finite cover");
  assert.equal(api.commandWarAssaultSkillV236(regular.state, actor.teamId, rules).accepted, false, "both shots share the same finite maneuver");
});

test("U15 stops a real visible target for two exchanges without inventing damage or silencing its weapon", () => {
  let state = deployed(["W3-U15"]), actor = state.active.assault.actors[0];
  actor = { ...actor, x: 35, hp: 40 };
  const enemy = { id: "rival-runner", teamId: null, unitId: "W3-U08", side: "rival", x: 43, hp: 40 };
  state = withArena(state, { ap: 100, actors: [actor, enemy] });
  const used = api.commandWarAssaultSkillV236(state, actor.teamId, rules);
  assert(used.accepted, used.message); assert.equal(used.state.active.assault.ap, 82);
  assert.deepEqual(used.assaultStep.shots, []); assert.equal(used.state.active.assault.actors[1].hp, enemy.hp);
  for (const tick of [1, 2]) assert.equal(exchange(used.state.active.assault, tick).actors.find(unit => unit.id === enemy.id).x, enemy.x);
  assert(exchange(used.state.active.assault, 3).actors.find(unit => unit.id === enemy.id).x < enemy.x);
  const close = exchange({ ...used.state.active.assault, actors: [actor, { ...enemy, x: 39 }] }, 1);
  assert(close.shots.some(shot => shot.attackerId === enemy.id));
  assert.equal(api.commandWarAssaultSkillV236(used.state, actor.teamId, rules).accepted, false);
  const unseen = withArena(state, { actors: [actor, { ...enemy, assaultCloak: { active: true, energy: 5 } }] });
  assert.equal(api.commandWarAssaultSkillV236(unseen, actor.teamId, rules).accepted, false);
});

test("tactical state round-trips deterministically and rejects forged geometry, orders and skill clocks", () => {
  let state = deployed(["W3-U15"]), actor = state.active.assault.actors[0];
  state = withArena(state, { actors: [{ ...actor, x: 35 }, { id: "archive-target", teamId: null, unitId: "W3-U08", side: "rival", x: 43, hp: 30 }] });
  state = api.commandWarAssaultSkillV236(state, actor.teamId, rules).state;
  const restored = api.readWarOperationsV115(JSON.stringify(state), rules);
  assert(restored); assert.deepEqual(restored.active.assault.tacticsV236, state.active.assault.tacticsV236);
  assert.deepEqual(api.stepAssaultV115(restored, rules), api.stepAssaultV115(state, rules));
  for (const mutate of [
    tactics => { tactics.territoryId = "W3-K999"; },
    tactics => { tactics.covers[0].integrity = 999; },
    tactics => { tactics.covers[1].id = tactics.covers[0].id; },
    tactics => { tactics.orders[actor.teamId] = { kind: "position", targetX: 94, positionId: "approach", issuedAtTick: 0 }; },
    tactics => { tactics.orders.foreign = { kind: "push", targetX: 94, issuedAtTick: 0 }; },
    tactics => { tactics.snares["archive-target"].until = 99; },
    tactics => { tactics.skillUses[actor.teamId].kind = "rupture"; },
    tactics => { tactics.skillUses[actor.teamId] = {}; },
    tactics => { tactics.reachedPositionIds = ["approach", "approach"]; },
  ]) {
    const forged = structuredClone(state); mutate(forged.active.assault.tacticsV236);
    assert.equal(api.readWarOperationsV115(JSON.stringify(forged), rules), null);
  }
});

test("cover, control milestones and retreat never erase real casualties or grant campaign resources", () => {
  let state = deployed(), actor = state.active.assault.actors[0], point = positions(state)[0];
  actor = { ...actor, hp: 1, x: point.x };
  state = withArena(state, { actors: [actor, { id: "fatal-contact", teamId: null, unitId: "W3-U08", side: "rival", x: point.x + 2, hp: 30 }] });
  const rav = state.rav, beforeTeams = structuredClone(state.teams);
  const result = api.stepAssaultV115(state, rules);
  assert(result.state.active.assault.fallen.includes(actor.teamId));
  assert.equal(result.state.rav, rav); assert.deepEqual(result.state.teams, beforeTeams);
  const retreat = api.leaveWarOperationV115(result.state, rules);
  assert.equal(retreat.state.reports[0].woundedIds.length, 1);
  assert.equal(retreat.state.rav, rav);
  assert(retreat.state.teams[0].members.some(member => member.status === "wounded"));
});

test("a complete source-funded assault can occupy, resume, save and win with finite reinforcements", () => {
  let state = withArena(begin(["W3-U07", "W3-U14"]), { ap: 24 });
  const [front, support] = state.active.teamIds, point = positions(state)[0], rav = state.rav;
  state = api.queueWarAssaultDeploymentV235(state, front, rules).state;
  state = api.queueWarAssaultDeploymentV235(state, support, rules).state;
  let ordered = false, resumed = false, last;
  for (let n = 0; state.active && n < 95; n++) {
    const arena = state.active.assault;
    if (!ordered && arena.actors.some(actor => actor.teamId === front) && arena.ap >= 4) {
      state = api.commandWarAssaultOrderV236(state, front, "position", rules, point.id).state; ordered = true;
    }
    if (!resumed && state.active.tick >= 12 && state.active.assault.tacticsV236.reachedPositionIds.includes(point.id)) {
      const pushed = api.commandWarAssaultOrderV236(state, front, "push", rules);
      assert(pushed.accepted, pushed.message); state = pushed.state; resumed = true;
    }
    const restored = api.readWarOperationsV115(JSON.stringify(state), rules);
    assert(restored, `valid checkpoint at exchange ${state.active.tick}`);
    const step = api.stepAssaultV115(state, rules);
    assert.deepEqual(api.stepAssaultV115(restored, rules), step);
    state = step.state; last = step.assaultStep;
  }
  assert(ordered && resumed); assert.equal(state.active, null);
  assert.equal(state.reports[0].outcome, "victory");
  assert.equal(last.field.assault.rivalBase, 0); assert(last.field.assault.ownBase > 0);
  assert.equal(state.rav, rav); assert(last.field.tick < 95);
  const territory = rules.territories.find(site => site.id === last.field.targetId);
  assert(last.field.assault.spawnedWaves.reduce((sum, wave) => sum + wave.commandPoints, 0) <= territory.garrisonPc);
  assert.deepEqual(last.field.assault.launched, [front, support]);
  assert.equal(new Set(last.field.assault.spawnedWaves.map(wave => wave.id)).size, last.field.assault.spawnedWaves.length);
});
