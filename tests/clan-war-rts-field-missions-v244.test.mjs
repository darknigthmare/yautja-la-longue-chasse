import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const modules = ["clanWarBibleV6", "clanWarRtsIceMissionsV243", "clanWarRtsFieldMissionsV244", "clanWarRtsLogisticsV235", "clanWarRts25dV234"];
const bundle = await build({
  stdin: { contents: modules.map(name => "export * from './app/game/systems/" + name + "';").join("\n"), resolveDir: process.cwd() },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules = api.DEFAULT_WAR_RULES_V6;
const scenarios = [10, 18, 19, 20, 21, 22, 23, 24];
const id = n => "W3-RTS" + String(n).padStart(2, "0");
const create = n => api.createWarRts25dV244(id(n), rules);
const activeIds = s => s.units.filter(u => u.side === "ally" && u.status === "active").map(u => u.id);
const command = (s, cmd) => {
  const update = api.commandWarRts25dV244(s, cmd);
  assert.ok(update.accepted, s.mission.id + " · " + update.message);
  return update.state;
};
const action = (s, key, unitIds = activeIds(s)) =>
  command(s, { kind: "mission-action", actionId: "W244-" + s.mission.id + "-" + key, unitIds });
const save = s => api.serializeWarRts25dV244(s);
function restore(s) {
  const raw = save(s), result = api.restoreWarRts25dV244(raw, rules);
  assert.ok(result, s.mission.id + " rejected its checkpoint at " + s.time);
  assert.deepEqual(JSON.parse(save(result)), JSON.parse(raw));
  return result;
}
const step = s => api.stepWarRts25dV244(s, .2);
function until(s, predicate, limit = 60) {
  for (let i = 0; i < limit * 5 && s.phase === "active" && !predicate(s); i++) s = step(s);
  assert.ok(predicate(s), s.mission.id + " · " + s.time + " · " + s.lastMessage);
  return s;
}

test("V244 owns exactly eight new physical contracts, delegates sixteen, and keeps V243 saves intact", () => {
  const physical = new Set(api.WAR_RTS_PHYSICAL_MISSION_IDS_V244);
  assert.equal(physical.size, 24);
  assert.equal(api.WAR_RTS_PHYSICAL_MISSION_IDS_V243.length, 16);
  for (let n = 1; n <= 24; n++) {
    const s = restore(create(n));
    assert.ok(physical.has(id(n)));
    assert.equal(api.warRtsMissionContractV244(s).mode, "physical");
    assert.equal(Boolean(s.missionV244), scenarios.includes(n));
    const old = api.createWarRts25dV243(id(n), rules);
    const previous = api.restoreWarRts25dV244(api.serializeWarRts25dV243(old), rules);
    assert.ok(previous);
    assert.equal(previous.missionV244, null);
    assert.deepEqual(previous.units, old.units);
    assert.deepEqual(previous.escort, old.escort);
    assert.equal(api.warRtsMissionContractV244(previous).mode, scenarios.includes(n) ? "legacy" : "physical");
    if (scenarios.includes(n)) {
      restore(previous);
      assert.deepEqual(s.units.map(u => u.id), old.units.map(u => u.id));
      assert.equal(s.escort, null);
      if (old.escort) {
        const tracked = [...s.missionV244.loads, ...s.missionV244.parties].filter(o => o.id === old.escort.id);
        assert.equal(tracked.length, 1);
        if (old.escort.kind !== "heavy-cargo") assert.equal(tracked[0].hp, old.escort.hp);
      }
    }
  }
});

// All positions, inventories, health, people, AI and contacts come from the production
// engine. Order the available roles through the public panel API, including extraction.
function play(n, choice) {
  let s = action(create(n), "choice-" + choice, []);
  const prefix = "W244-" + id(n) + "-";
  const roster = s.units.map(u => [u.id, u.unitId, u.maxHp]);
  const checkpoints = new Set();
  let goingHome = false;
  for (let i = 0; i < 1100 && s.phase === "active"; i++) {
    const m = s.missionV244;
    const tag = Object.keys(m.done).sort().join() + m.loads.map(o => o.status).join() + m.parties.map(w => !!w.arrivedAt).join();
    if (!checkpoints.has(tag)) {
      restore(s); checkpoints.add(tag);
      assert.ok(api.warRtsLogisticsBalanceV235(s).balanced);
    }
    const ids = activeIds(s);
    if (!goingHome) {
      for (const o of m.loads) {
        if (o.carrierId && !["part", "relay"].includes(o.key) && !m.returning.includes(o.carrierId))
          s = command(s, { kind: "mission-evacuate", unitIds: [o.carrierId] });
      }
      for (const a of api.warRtsMissionActionsV244(s, ids)) {
        const key = a.id.slice(prefix.length);
        if (n === 23 && choice === 1 && key === "team" && !s.missionV244.done.challenge) continue;
        if (s.missionV244.done[key] && !(key === "relay" && s.missionV244.done.lift)) continue;
        if (api.warRtsMissionActionsV244(s, ids).some(v => v.id === a.id && v.enabled)) s = action(s, key, ids);
      }
      if (api.warRtsMissionObjectivesV244(s).slice(0, -1).every(o => o.completed)) {
        s = command(s, { kind: "mission-evacuate", unitIds: ids });
        goingHome = true;
      }
    }
    s = step(s);
  }
  assert.equal(s.phase, "victory", s.lastMessage);
  s = restore(s);
  assert.ok(checkpoints.size >= 4);
  assert.deepEqual(s.units.map(u => [u.id, u.unitId, u.maxHp]), roster);
  const c = api.warRtsMissionContractV244(s);
  assert.equal(c.report.campaignApplied, false);
  assert.equal(c.extraction.nominatedUnitIds.length, c.extraction.extractedUnitIds.length + c.extraction.lostUnitIds.length);
  assert.ok(api.warRtsMissionObjectivesV244(s).every(o => o.completed));
  assert.ok(api.warRtsLogisticsBalanceV235(s).balanced);
  return s;
}
for (const n of scenarios) for (const choice of [0, 1]) test(id(n) + " · native route " + (choice + 1), () => {
  const s = play(n, choice), m = s.missionV244;
  switch (n) {
    case 10:
      assert.ok(m.done.snare > Math.max(m.done.west, m.done.east));
      assert.ok(m.done[choice ? "challenge" : "corridor"]);
      break;
    case 18:
      assert.equal(m.parties.filter(w => w.arrivedAt !== null).length, choice + 1);
      assert.equal(m.loads[0].hp, 8);
      break;
    case 19:
      assert.ok(m.done.test > m.done[choice ? "detour" : "short"]);
      assert.equal(m.loads[0].status, "delivered");
      break;
    case 20:
      assert.ok(m.done.close >= m.loads[0].arrivedAt);
      assert.equal(m.loads[1].status, choice ? "extracted" : "ground");
      break;
    case 21:
      assert.equal(m.liftSeconds, choice ? 0 : 8);
      assert.ok(m.done.test > m.loads[0].arrivedAt);
      break;
    case 22:
      assert.ok(m.parties.every(w => w.arrivedAt !== null && w.arrivedAt < m.done.accord));
      break;
    case 23:
      assert.ok(m.done.hatch > m.done.pressure && m.done.scout > m.done.hatch);
      assert.ok(m.done.return > m.loads[0].arrivedAt);
      break;
    case 24:
      assert.ok(m.parties.every(w => w.arrivedAt !== null && w.arrivedAt < m.loads[0].pickedAt));
      assert.equal(api.warRtsMissionContractV244(s).report.objectIds.length, choice + 1);
      break;
  }
});

test("Closed airlock blocks the actual path, wrong roles, duplicate priorities and generic shortcuts", () => {
  let s = action(create(23), "choice-0");
  const path = () => api.findPathWarRts25dV234(s.terrain, s.terrain.start, { x: 1000, y: 792 });
  assert.equal(path(), null);
  const ids = activeIds(s);
  for (const cmd of [
    { kind: "mission-action", actionId: "W244-W3-RTS23-choice-1", unitIds: [] },
    { kind: "mission-action", actionId: "W244-W3-RTS23-hatch", unitIds: ids },
    { kind: "mission-action", actionId: "W244-W3-RTS23-pressure", unitIds: ids.slice(-1) },
    { kind: "stabilize", unitIds: ids }, { kind: "interact", unitIds: ids },
  ]) assert.equal(api.commandWarRts25dV244(s, cmd).accepted, false);
  s = action(s, "pressure");
  const paused = command(s, { kind: "pause", paused: true });
  assert.equal(step(paused), paused);
  s = until(restore(s), a => a.airlockStable);
  assert.equal(path(), null);
  s = until(action(s, "hatch"), a => a.missionV244.done.hatch);
  assert.ok(path()?.length);
});

test("A released lift post suspends the same load until staffed again, including after reload", () => {
  let s = action(create(21), "choice-0");
  s = action(action(s, "watch"), "relay");
  s = until(s, v => v.missionV244.done.watch);
  s = action(action(s, "stairs"), "winch");
  s = until(s, v => v.missionV244.done.winch && v.missionV244.done.stairs);
  s = until(action(s, "lift"), v => v.missionV244.liftSeconds > 1);
  const job = s.missionV244.jobs.find(j => j.key === "winch");
  s = restore(command(s, { kind: "hold", unitIds: job.unitIds }));
  const saved = s.missionV244.loads[0];
  for (let i = 0; i < 20; i++) s = step(s);
  assert.deepEqual(s.missionV244.loads[0], saved);
  s = until(action(s, "winch", job.unitIds), v => v.missionV244.done.lift);
  assert.equal(s.missionV244.loads[0].id, saved.id);
  assert.ok(s.missionV244.loads[0].x > saved.x);
});

test("A wounded person can be set down and recovered, and ownership and returns cannot be forged", () => {
  let s = action(create(18), "choice-0");
  s = until(action(s, "scout"), v => v.missionV244.done.scout);
  s = until(action(s, "wounded"), v => v.missionV244.loads[0].carrierId);
  const o = s.missionV244.loads[0];
  const dropped = restore(command(s, { kind: "mission-drop", objectId: o.id }));
  assert.equal(dropped.missionV244.loads[0].carrierId, null);
  assert.equal(dropped.missionV244.loads[0].x, o.x);
  const resumed = until(action(dropped, "wounded"), v => v.missionV244.loads[0].carrierId);
  assert.equal(resumed.missionV244.loads[0].id, o.id);
  for (const change of [
    v => v.missionV244.loads[0].x += 100,
    v => v.missionV244.loads[0].hp = 99,
    v => v.missionV244.loads[0].id = "foreign",
    v => v.missionV244.done.depart = 0,
    v => v.missionV244.parties[0].arrivedAt = 1,
    v => v.field.field.field.phase = "victory",
  ]) {
    const v = JSON.parse(save(s)); change(v);
    assert.equal(api.restoreWarRts25dV244(v, rules), null);
  }
  const retreat = restore(command(s, { kind: "retreat" }));
  assert.equal(retreat.phase, "retreat");
  assert.ok(api.warRtsMissionContractV244(retreat).extraction.leftBehindUnitIds.includes(o.carrierId));
  assert.equal(retreat.missionV244.loads[0].status, "ground");
});
