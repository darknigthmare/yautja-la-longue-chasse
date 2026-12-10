import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { recordAssaultReplayV115, verifyAssaultReplayV115 } from "../scripts/replay-clan-war-assault-v115.mjs";

const bundle = await build({ stdin: { contents: ["clanWarBibleV6", "clanWarOperationsV115", "clanWarAssaultMapsV238", "clanWarAssaultNavigationV238", "clanWarAssaultMissionsV238", "clanWarAssaultCareV237", "clanWarAssaultTerrainV236", "clanWarParallelModesV137"]
  .map(name => `export * from './app/game/systems/${name}';`).join("\n"), resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", target: "node22" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules = api.DEFAULT_WAR_RULES_V6;
const patch = (s, changes) => ({ ...s, active: { ...s.active, assault: { ...s.active.assault, ...changes } } });
const save = s => { const loaded = api.readWarOperationsV115(JSON.stringify(s), rules); assert(loaded, "real reader must restore this committed state"); return loaded; };
const actor = (s, i = 0) => s.active.assault.actors.find(a => a.teamId === s.active.teamIds[i]);
const apply = (s, update) => { assert(update.accepted, update.message); return save(update.state); };
function begin(scenario = "CW120-A-OR-020", units = ["W3-U20"], count = units.length) {
  const initial = api.createWarOperationsV115(rules); initial.teams = units.map((unit, i) => api.createWarTeamV6(unit, `v240-team-${i}`, rules));
  const ids = initial.teams.slice(0, count).map(t => t.id), site = rules.territories.find(t => t.id !== initial.baseId && !api.warMissionEligibleV115(initial, rules, t.id, ids));
  const result = api.beginWarOperationV115(initial, "assault", site.id, ids, rules, 0, "recon", null, undefined, scenario);
  assert(result.accepted, result.message); return { initial, state: save(result.state), ids, site: site.id };
}
function deployed(scenario = "CW120-A-OR-020", units = ["W3-U20"], count = units.length) {
  let { state: s } = begin(scenario, units, count); s = patch(s, { ap: 100 });
  for (const id of s.active.teamIds) {
    if (s.active.assault.actors.length) {
      const entering = s.active.assault.actors.find(a => a.side === "ally" && a.x <= 6.5);
      if (entering) s = apply(s, api.commandWarAssaultNavigateV238(s, entering.teamId, "approach", rules));
      s = save(api.stepAssaultV115(s, rules).state);
    }
    s = apply(s, api.deployAssaultUnitV115(s, id, rules));
  }
  return s;
}
function atNode(s, id, nodeId) {
  const map = api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), position = api.warAssaultNodePositionV238(map, nodeId), p = api.warAssaultPointV238(map, position);
  return patch(s, { actors: s.active.assault.actors.map(a => a.teamId === id ? { ...a, x: p.x, assaultPositionV238: position } : a) });
}
function atTick(s, tick) { return save({ ...s, clock: s.clock + tick - s.active.tick, active: { ...s.active, tick, assault: { ...s.active.assault, mapV238: { ...s.active.assault.mapV238, elapsedV239: tick } } } }); }
function completeFixturePost(s, postId) {
  const map = api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), p = map.posts.find(p => p.id === postId);
  return patch(s, { mapV238: { ...s.active.assault.mapV238, posts: s.active.assault.mapV238.posts.map(post => post.id === postId ? { ...post, progress: p.work, hp: 0, done: true } : post) } });
}
function work(s, postId, i = 0) {
  const id = s.active.teamIds[i], post = api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId).posts.find(p => p.id === postId);
  s = atNode(s, id, post.nodeId); const hold = api.commandWarAssaultOrderV236(s, id, "hold", rules); if (hold.accepted) s = apply(s, hold);
  s = apply(s, api.commandWarAssaultPostV238(s, id, postId, rules));
  for (let i = 0; i < post.work; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert(s.active.assault.mapV238.posts.find(p => p.id === postId).done, postId);
  return s;
}

test("the source contracts require real artisans and preserve the older geometry and archive contracts", () => {
  assert(api.WAR_ASSAULT_SCENARIOS_V238.includes("CW120-A-OR-005") && api.WAR_ASSAULT_SCENARIOS_V238.includes("CW120-A-OR-020"), "both V240 contracts stay admitted alongside later additions");
  for (const scenario of ["CW120-A-OR-005", "CW120-A-OR-020"]) {
    const s = begin(scenario).state; assert.equal(s.active.assault.mapV238.elapsedV239, 0);
    assert.equal(api.warAssaultScenarioV238(scenario).status, "design-only");
    const bad = api.warAssaultScenarioIssueV238(s, s.active.targetId, ["missing-team"], scenario, rules); assert.match(bad, /U20/);
  }
  for (const scenario of [null, "CW120-A-OR-001", "CW120-A-OR-004", "CW120-A-OR-006", "CW120-A-OR-010"]) {
    const s = begin(scenario, ["W3-U07"]).state; assert.equal(s.active.assault.mapV238?.signalV240, undefined);
    assert.equal(save(s).active.assault.mapV238?.scenarioId ?? null, scenario);
  }
});

test("the two signal circuits are independent and the light tunnel never admits a heavy formation", () => {
  let s = deployed("CW120-A-OR-005"); const map = api.warAssaultLayoutV238("CW120-A-OR-005");
  const path = map.edges.find(e => e.id === "service-tunnel"), a = actor(s);
  assert(api.warAssaultEdgeOpenV238(s.active.assault.mapV238, path, a, rules));
  assert(!api.warAssaultEdgeOpenV238(s.active.assault.mapV238, path, { ...a, unitId: "W3-U14" }, rules));
  s = work(s, "main-emitter"); assert(!s.active.assault.mapV238.objectiveDone); assert.equal(s.active.assault.mapV238.signalV240.silencedAt, null);
  assert.match(api.warAssaultTerrainStatusV239(s.active.assault.mapV238), /1 circuit/);
  s = work(s, "reserve-cell"); assert(s.active.assault.mapV238.objectiveDone); assert.equal(s.active.assault.mapV238.signalV240.silencedAt, 7);
  s = atTick(s, 75); assert.equal(api.warAssaultContractFailureV240(s.active.assault), null); assert.equal(save(s).active.assault.mapV238.signalV240.silencedAt, 7);
});

test("an uncut reserve transmits the alarm, settles one defeat and retains actual survivors for rescue", () => {
  let s = deployed("CW120-A-OR-005", ["W3-U20", "W3-U07"], 1); s = work(s, "main-emitter");
  const id = actor(s).teamId, exact = structuredClone(actor(s)); s = atTick(s, 69);
  const lost = api.stepAssaultV115(s, rules); s = save(lost.state); assert.equal(s.active, null);
  assert.equal(s.reports.length, 1); assert.equal(s.reports[0].outcome, "defeat");
  const site = s.strandedAssaultSitesV238[0]; assert.equal(site.elapsedV239, 70); assert.equal(site.signalV240.silencedAt, null);
  const survivor = s.strandedFormationsV238.find(f => f.actor.teamId === id); assert(survivor); assert.equal(survivor.actor.hp, exact.hp);
  assert.deepEqual(survivor.actor.assaultReadinessV237.memberIds, exact.assaultReadinessV237.memberIds);
  assert(!api.stepAssaultV115(s, rules).accepted); assert.equal(s.reports.length, 1);
});

test("finishing the reserve exactly at the alarm deadline remains a failure after reload", () => {
  let s = deployed("CW120-A-OR-005"); s = work(s, "main-emitter"); const id = actor(s).teamId;
  s = atNode(s, id, "reserve"); s = atTick(s, 66); s = apply(s, api.commandWarAssaultPostV238(s, id, "reserve-cell", rules));
  const paused = JSON.stringify(s); assert.equal(JSON.stringify(save(s)), paused, "a save/reload never advances work or the alarm clock");
  for (let i = 0; i < 4; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "defeat");
  assert.equal(s.strandedAssaultSitesV238[0].signalV240.silencedAt, 70);
  assert(s.strandedAssaultSitesV238[0].posts.filter(p => p.id !== "open-maintenance").every(p => p.done));
});

test("only the actual U20 can work and a partial repair remains paid after cancellation", () => {
  let s = deployed("CW120-A-OR-020", ["W3-U20", "W3-U07"]), artisan = actor(s).teamId, guard = actor(s, 1).teamId;
  s = atNode(s, guard, "workshop"); const refused = api.commandWarAssaultPostV238(s, guard, "door-frame", rules); assert(!refused.accepted); assert.equal(refused.state, s);
  s = atNode(s, artisan, "workshop"); s = apply(s, api.commandWarAssaultOrderV236(s, artisan, "hold", rules));
  const start = s.active.assault.ap; s = apply(s, api.commandWarAssaultPostV238(s, artisan, "door-frame", rules)); assert.equal(s.active.assault.ap, start - 4);
  s = save(api.stepAssaultV115(s, rules).state); assert.equal(s.active.assault.mapV238.posts[0].progress, 1);
  const charged = s.active.assault.ap; s = apply(s, api.cancelWarAssaultPostV238(s, artisan, rules)); assert.equal(s.active.assault.ap, charged);
  assert.equal(s.active.assault.mapV238.posts[0].progress, 1); assert(!s.active.assault.mapV238.objectiveDone);
});

test("the power failure interrupts real motor work and the manual circuit lets the same artisan finish", () => {
  let s = deployed(), id = actor(s).teamId; s = work(s, "door-frame"); s = atNode(s, id, "gate"); s = atTick(s, 25);
  const post = api.warAssaultLayoutV238("CW120-A-OR-020").posts.find(p => p.id === "door-drive");
  assert(api.warAssaultPostPoweredV240(s.active.assault.mapV238, post)); s = apply(s, api.commandWarAssaultPostV238(s, id, "door-drive", rules));
  const cut = api.stepAssaultV115(s, rules); s = save(cut.state);
  assert.equal(s.active.assault.mapV238.elapsedV239, 26); assert(!s.active.assault.mapV238.work[id]);
  assert.equal(s.active.assault.mapV238.posts.find(p => p.id === "door-drive").progress, 0);
  assert(cut.assaultStep.mapEventsV238.some(e => e.kind === "interrupted" && e.postId === "door-drive"));
  const refused = api.commandWarAssaultPostV238(s, id, "door-drive", rules); assert(!refused.accepted); assert.equal(refused.state, s);
  assert.match(api.warAssaultTerrainStatusV239(s.active.assault.mapV238), /PANNE/);
  const map = api.warAssaultLayoutV238("CW120-A-OR-020"), path = map.edges.find(e => e.id === "restored-door");
  assert(!api.warAssaultEdgeOpenV238(s.active.assault.mapV238, path, actor(s), rules));
  s = work(s, "manual-drive"); assert(api.warAssaultPostPoweredV240(s.active.assault.mapV238, post));
  s = work(s, "door-drive"); assert(s.active.assault.mapV238.objectiveDone); assert(api.warAssaultEdgeOpenV238(s.active.assault.mapV238, path, actor(s), rules));
  assert.equal(s.active.assault.mapV238.posts.find(p => p.id === "siege-battery").done, false, "battery suppression is a tactical option, not a gratuitous kill");
});

test("the real reader rejects missing or fabricated signal history, wrong work roles and retroactive power", () => {
  let s = deployed("CW120-A-OR-005"); s = work(s, "main-emitter");
  for (const mutate of [x => delete x.active.assault.mapV238.signalV240, x => x.active.assault.mapV238.signalV240.silencedAt = 1,
    x => x.active.assault.mapV238.elapsedV239--]) {
    const bad = structuredClone(s); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
  s = work(s, "reserve-cell"); const future = structuredClone(s); future.active.assault.mapV238.signalV240.silencedAt = 100;
  assert.equal(api.readWarOperationsV115(JSON.stringify(future), rules), null);
  let repair = deployed("CW120-A-OR-020", ["W3-U20", "W3-U07"]); const id = actor(repair).teamId, guard = actor(repair, 1).teamId;
  repair = atNode(repair, id, "workshop"); repair = apply(repair, api.commandWarAssaultPostV238(repair, id, "door-frame", rules));
  const wrong = structuredClone(repair); wrong.active.assault.mapV238.work[guard] = wrong.active.assault.mapV238.work[id]; delete wrong.active.assault.mapV238.work[id];
  assert.equal(api.readWarOperationsV115(JSON.stringify(wrong), rules), null);
  repair = apply(repair, api.cancelWarAssaultPostV238(repair, id, rules)); repair = completeFixturePost(repair, "door-frame"); repair = atNode(repair, id, "gate"); repair = atTick(repair, 25);
  repair = apply(repair, api.commandWarAssaultPostV238(repair, id, "door-drive", rules));
  const powerless = structuredClone(repair); powerless.active.tick = 26; powerless.clock++; powerless.active.assault.mapV238.elapsedV239 = 26;
  assert.equal(api.readWarOperationsV115(JSON.stringify(powerless), rules), null);
  const legacy = begin("CW120-A-OR-004", ["W3-U07"]).state; legacy.active.assault.mapV238.signalV240 = { silencedAt: null };
  assert.equal(api.readWarOperationsV115(JSON.stringify(legacy), rules), null);
});

function nativeRun(scenario) {
  const setup = begin(scenario, ["W3-U07", "W3-U14", "W3-U20"]), { initial, ids, site } = setup;
  let s = setup.state, last = s.active; const commands = [], map = api.warAssaultLayoutV238(scenario);
  const issue = (order, update) => { if (!update.accepted) return false; s = save(update.state); commands.push(order); return true; };
  const priorities = scenario === "CW120-A-OR-005" ? ["main-emitter", "reserve-cell"] : ["manual-drive", "door-frame", "door-drive"];
  for (let turn = 0; s.active && turn < map.limit; turn++) {
    for (const id of ids) if (!s.active.assault.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(s, id, rules));
    const field = s.active.assault.mapV238, next = map.posts.find(post => post.id === priorities.find(id => !field.posts.find(post => post.id === id).done));
    if (next) {
      for (const a of s.active.assault.actors.filter(a => a.side === "ally")) {
        if (a.teamId === ids[2]) {
          if (!issue(["post", a.teamId, next.id], api.commandWarAssaultPostV238(s, a.teamId, next.id, rules)))
            issue(["navigate", a.teamId, next.nodeId], api.commandWarAssaultNavigateV238(s, a.teamId, next.nodeId, rules));
        } else {
          const guardNode = scenario === "CW120-A-OR-005" ? next.id === "reserve-cell" ? "rear" : a.teamId === ids[0] ? "reserve" : "relay" : a.teamId === ids[0] ? "rear" : "gate";
          const near = s.active.assault.actors.some(enemy => enemy.side === "rival" && api.warAssaultDistanceV238(a, enemy, map.id) < 12 && api.warAssaultLineOfSightV238(s.active.assault, a, enemy));
          if (near) issue(["hold-position", a.teamId], api.commandWarAssaultOrderV236(s, a.teamId, "hold", rules));
          else issue(["navigate", a.teamId, guardNode], api.commandWarAssaultNavigateV238(s, a.teamId, guardNode, rules));
          if (a.teamId === ids[1]) issue(["special", a.teamId], api.issueWarAssaultSpecialV117(s, a.teamId, rules));
        }
      }
    } else issue(["retreat"], api.requestWarAssaultRetreatV237(s, rules));
    last = s.active; issue(["tick"], api.stepAssaultV115(s, rules));
  }
  assert.equal(s.active, null);
  assert.equal(s.reports.at(-1).outcome, "victory", JSON.stringify({ scenario, tick: last.tick, posts: last.assault.mapV238.posts, orders: last.assault.mapV238.orders, actors: last.assault.actors.map(a => ({ id: a.id, hp: a.hp, pos: a.assaultPositionV238, status: api.warAssaultNavigationStatusV238(last.assault, a, rules) })) }));
  assert.equal(s.reports.length, 1); assert(s.rav < initial.rav);
  const replay = recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial, startedAt: 0, targetId: site, teamIds: ids, commands, finish: false, assaultScenarioId: scenario });
  assert(verifyAssaultReplayV115(api, replay)); assert.equal(replay.report.outcome, "victory");
  assert(replay.frames.some(frame => frame.map?.objectiveDone && frame.actors.some(a => a.side === "ally")));
  return { s, commands, replay };
}
for (const scenario of ["CW120-A-OR-005", "CW120-A-OR-020"]) test(`${scenario} wins with actual deployment, movement, opponents, paid work, extraction and deterministic replay`, t => {
  const { s, commands, replay } = nativeRun(scenario);
  assert.equal(s.strandedFormationsV238.length, 0);
  t.diagnostic(`${scenario}: ${commands.filter(c => c[0] === "tick").length} exchanges, ${commands.length} accepted commands; native victory, ${replay.frames.length} restorable frames.`);
});

test("rescue reuses the failed signal site and returns the same artisan by native orders and replay", t => {
  let s = deployed("CW120-A-OR-005", ["W3-U20", "W3-U07"], 1); s = work(s, "main-emitter"); s = atTick(s, 69);
  s = save(api.stepAssaultV115(s, rules).state); const site = s.strandedAssaultSitesV238[0], savedActor = structuredClone(s.strandedFormationsV238[0].actor), rescuer = s.teams[1].id;
  const initial = structuredClone(s);
  s = apply(s, api.beginWarOperationV115(s, "assault", site.territoryId, [rescuer], rules, 100, "recon", null, undefined, "CW120-A-OR-019", site.layoutId, [savedActor.teamId]));
  assert.deepEqual(s.active.assault.actors[0], savedActor); assert.equal(s.active.assault.mapV238.elapsedV239, 70);
  assert.equal(api.warAssaultContractFailureV240(s.active.assault), null); assert.equal(s.active.assault.mapV238.signalV240.silencedAt, null);
  const bad = structuredClone(s); bad.active.assault.mapV238.elapsedV239 = 0; assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  const commands = [], issue = (order, update) => { if (!update.accepted) return false; s = save(update.state); commands.push(order); return true; };
  let contacted = false, last = s.active;
  for (let turn = 0; s.active && turn < 180; turn++) {
    if (!s.active.assault.launched.includes(rescuer)) issue(["deploy", rescuer], api.deployAssaultUnitV115(s, rescuer, rules));
    if (s.active.assault.mapV238.isolatedTeamIds.includes(savedActor.teamId)) {
      contacted = issue(["rendezvous", rescuer, savedActor.teamId], api.commandWarAssaultRendezvousV238(s, rescuer, savedActor.teamId, rules)) || contacted;
      if (!contacted) issue(["navigate", rescuer, "relay"], api.commandWarAssaultNavigateV238(s, rescuer, "relay", rules));
    } else if (s.active.assault.actors.some(a => a.side === "rival" && a.hp > 0)) {
      for (const id of [rescuer, savedActor.teamId]) issue(["hold-position", id], api.commandWarAssaultOrderV236(s, id, "hold", rules));
    } else issue(["retreat"], api.requestWarAssaultRetreatV237(s, rules));
    last = s.active; issue(["tick"], api.stepAssaultV115(s, rules));
  }
  assert(contacted); assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "victory", JSON.stringify({last:last.assault, reports:s.reports, stranded:s.strandedFormationsV238, patients:s.strandedPatientsV237}));
  assert.equal(s.reports[0].outcome, "defeat", "the earlier alarm failure is never rewritten");
  assert.equal(s.strandedFormationsV238.length, 0); assert.equal(s.strandedAssaultSitesV238.length, 0);
  assert.equal(last.assault.mapV238.signalV240.silencedAt, null, "rescue does not pretend the second signal circuit was cut");
  const replay = recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial, startedAt: 100, targetId: site.territoryId,
    teamIds: [rescuer], commands, finish: false, assaultScenarioId: "CW120-A-OR-019", recoveryLayoutId: site.layoutId, recoveryTeamIds: [savedActor.teamId] });
  assert(verifyAssaultReplayV115(api, replay));
  t.diagnostic(`OR005 rescue: preserved field clock70, ${commands.filter(c => c[0] === "tick").length} exchanges, same ${savedActor.assaultReadinessV237.memberIds.length} artisan identities.`);
});

test("a rescue keeps the repaired frame, partial work and failed power supply without resetting its field clock", () => {
  let s = deployed("CW120-A-OR-020", ["W3-U20", "W3-U07"], 1); s = work(s, "door-frame");
  const id = actor(s).teamId; s = atNode(s, id, "gate"); s = atTick(s, 23);
  s = apply(s, api.commandWarAssaultPostV238(s, id, "door-drive", rules));
  for (let i = 0; i < 3; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active.assault.mapV238.posts.find(p => p.id === "door-drive").progress, 2);
  const territoryId = s.active.targetId, before = structuredClone(actor(s));
  s = save(api.recordWarOperationOutcomeV116(s, s.active.id, "assault", null, territoryId, s.active.teamIds, "defeat", [], rules, "Fixture: sortie interrompue après la panne."));
  const rescuer = s.teams[1].id;
  s = apply(s, api.beginWarOperationV115(s, "assault", territoryId, [rescuer], rules, 100, "recon", null, undefined, "CW120-A-OR-019", "CW120-A-OR-020", [id]));
  assert.deepEqual(s.active.assault.actors[0], before); assert.equal(s.active.assault.mapV238.elapsedV239, 26);
  assert.equal(s.active.assault.mapV238.posts.find(p => p.id === "door-drive").progress, 2);
  const post = api.warAssaultLayoutV238("CW120-A-OR-020").posts.find(p => p.id === "door-drive");
  assert(!api.warAssaultPostPoweredV240(s.active.assault.mapV238, post));
  for (const mutate of [x => x.active.assault.mapV238.elapsedV239 = 0, x => x.active.assault.mapV238.posts.find(p => p.id === "door-drive").progress = 0,
    x => delete x.strandedAssaultSitesV238[0].elapsedV239]) {
    const bad = structuredClone(s); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
});
