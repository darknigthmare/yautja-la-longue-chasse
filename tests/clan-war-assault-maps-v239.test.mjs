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
function begin(scenario = "CW120-A-OR-001", units = ["W3-U14"], count = units.length) {
  const initial = api.createWarOperationsV115(rules); initial.teams = units.map((unit, i) => api.createWarTeamV6(unit, `v239-team-${i}`, rules));
  const ids = initial.teams.slice(0, count).map(t => t.id), site = rules.territories.find(t => t.id !== initial.baseId && !api.warMissionEligibleV115(initial, rules, t.id, ids));
  const result = api.beginWarOperationV115(initial, "assault", site.id, ids, rules, 0, "recon", null, undefined, scenario);
  assert(result.accepted, result.message); return { initial, state: save(result.state), ids, site: site.id };
}
function deployed(scenario = "CW120-A-OR-001", units = ["W3-U14"], count = units.length) {
  let { state: s } = begin(scenario, units, count); s = patch(s, { ap: 100 });
  for (const id of s.active.teamIds) { if (s.active.assault.actors.length) {
    const entering = s.active.assault.actors.find(a => a.side === "ally" && a.x <= 6.5);
    if (entering) s = apply(s, api.commandWarAssaultNavigateV238(s, entering.teamId, "approach", rules));
    s = save(api.stepAssaultV115(s, rules).state);
  } s = apply(s, api.deployAssaultUnitV115(s, id, rules)); }
  return s;
}
function place(s, id, edgeId, offset) {
  const map = api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), position = { edgeId, offset }, p = api.warAssaultPointV238(map, position);
  return patch(s, { actors: s.active.assault.actors.map(a => a.teamId === id ? { ...a, x: p.x, assaultPositionV238: position } : a) });
}
function atNode(s, id, nodeId) { const p = api.warAssaultNodePositionV238(api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), nodeId); return place(s, id, p.edgeId, p.offset); }
function atTick(s, tick) { return save({ ...s, clock: s.clock + tick - s.active.tick, active: { ...s.active, tick, assault: { ...s.active.assault, mapV238: { ...s.active.assault.mapV238, elapsedV239: tick } } } }); }
function close(s) { return save(api.recordWarOperationOutcomeV116(s, s.active.id, "assault", null, s.active.targetId, s.active.teamIds, "defeat", s.active.assault.fallen, rules, "Fixture de clôture réelle V239.")); }
function targetAt(s, nodeId, unitId = "W3-U08", hp = 20) {
  const map = api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), position = api.warAssaultNodePositionV238(map, nodeId), p = api.warAssaultPointV238(map, position);
  return { id: "v239-target", teamId: null, unitId, side: "rival", hp, assaultSpawnHpV236: hp, x: p.x, assaultPositionV238: position };
}

test("the two V120 contracts extend the four physical layouts without migrating V238 geometry", () => {
  assert(["CW120-A-OR-001", "CW120-A-OR-004", "CW120-A-OR-006", "CW120-A-OR-010", "CW120-A-OR-019"].every(id => api.WAR_ASSAULT_SCENARIOS_V238.includes(id)));
  for (const id of ["CW120-A-OR-001", "CW120-A-OR-006"]) { const s = begin(id).state; assert.equal(s.active.assault.mapV238.elapsedV239, 0); assert.equal(api.warAssaultScenarioV238(id).status, "design-only"); }
  for (const id of ["CW120-A-OR-004", "CW120-A-OR-010"]) { const s = begin(id).state; assert.equal(s.active.assault.mapV238.elapsedV239, undefined); assert.equal(save(s).active.assault.mapV238.layoutId, id); }
  const old = begin(null).state; assert(!old.active.assault.mapV238); assert.equal(old.active.assault.tacticsV236.covers.length, 3);
});

test("a paid destructive breach removes its real passage gate and opaque firing screen", () => {
  let s = deployed(), id = actor(s).teamId; s = place(s, id, "front-road", 14); const map = api.warAssaultLayoutV238("CW120-A-OR-001"), target = targetAt(s, "courtyard");
  const goal = api.warAssaultNodePositionV238(map, "courtyard"); assert(!api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), goal, rules));
  assert(!api.warAssaultLineOfSightV238(s.active.assault, actor(s), target)); const ap = s.active.assault.ap;
  s = apply(s, api.commandWarAssaultPostV238(s, id, "breastwork", rules)); assert.equal(s.active.assault.ap, ap - 12);
  const duplicate = api.commandWarAssaultPostV238(s, id, "breastwork", rules); assert(!duplicate.accepted); assert.equal(duplicate.state, s);
  s = save(api.stepAssaultV115(s, rules).state); s = apply(s, api.commandWarAssaultPostV238(s, id, "breastwork", rules));
  assert.equal(s.active.assault.mapV238.posts[0].hp, 0); assert(api.warAssaultLineOfSightV238(s.active.assault, actor(s), target));
  assert(api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), goal, rules).legs.some(leg => leg.edgeId === "breach-lane"));
  assert(!s.active.assault.mapV238.objectiveDone); assert(s.active.assault.supportV237.threatTeamIds.includes(id));
});

test("repairing the broken span is physical optional work and never grants the main objective", () => {
  let s = deployed("CW120-A-OR-001", ["W3-U07"]), id = actor(s).teamId; s = atNode(s, id, "upper-west");
  s = apply(s, api.commandWarAssaultOrderV236(s, id, "hold", rules));
  const map = api.warAssaultLayoutV238("CW120-A-OR-001"), goal = api.warAssaultNodePositionV238(map, "upper-east");
  const before = api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), goal, rules); assert(!before.legs.some(leg => leg.edgeId === "broken-span"));
  s = apply(s, api.commandWarAssaultPostV238(s, id, "repair-span", rules)); s = save(api.stepAssaultV115(s, rules).state);
  s = apply(s, api.cancelWarAssaultPostV238(s, id, rules)); const paid = s.active.assault.ap; s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active.assault.mapV238.posts[2].progress, 1); assert.equal(s.active.assault.ap, Math.min(100, paid + 9));
  s = apply(s, api.commandWarAssaultPostV238(s, id, "repair-span", rules)); for (let i = 0; i < 3; i++) s = save(api.stepAssaultV115(s, rules).state);
  const after = api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), goal, rules); assert(after.legs.some(leg => leg.edgeId === "broken-span")); assert(after.cost < before.cost); assert(!s.active.assault.mapV238.objectiveDone);
});

test("the active battery obeys real cadence, range, cloak, finite cover and casualty handling", () => {
  let s = deployed(), id = actor(s).teamId; s = atNode(s, id, "upper-east"); s = apply(s, api.commandWarAssaultOrderV236(s, id, "hold", rules));
  const initialHp = actor(s).hp; for (let i = 0; i < 2; i++) { const next = api.stepAssaultV115(s, rules); assert(!next.assaultStep.shots.some(hit => hit.attackerId === "defense-battery")); s = save(next.state); }
  const hidden = patch(s, { actors: s.active.assault.actors.map(a => a.teamId === id ? { ...a, assaultCloak: { active: true, energy: 5 } } : a) });
  assert(!api.stepAssaultV115(hidden, rules).assaultStep.shots.some(hit => hit.attackerId === "defense-battery"));
  const hit = api.stepAssaultV115(s, rules); s = save(hit.state); const shot = hit.assaultStep.shots.find(hit => hit.attackerId === "defense-battery"); assert.equal(shot.damage, 2);
  assert.equal(actor(s).hp, initialHp - 2); assert.equal(s.active.assault.tacticsV236.covers.find(c => c.id === "upper-east").integrity, 6);
  assert(s.active.assault.supportV237.threatTeamIds.includes(id)); assert(hit.assaultStep.mapEventsV238.some(event => event.kind === "post-shot" && event.targetTeamId === id));
  s = patch(s, { actors: s.active.assault.actors.map(a => a.teamId === id ? { ...a, hp: 1 } : a) }); s = atTick(s, 5);
  const fatal = api.stepAssaultV115(s, rules); s = save(fatal.state); assert(fatal.assaultStep.defeated.some(a => a.teamId === id));
  assert.equal(s.active.assault.supportV237.patients.length, 1); assert.equal(s.active.assault.supportV237.patients[0].memberId, s.teams[0].members[0].id);
});

test("the gallery closes on its preserved clock and a real five-exchange intervention restores trapped travel", () => {
  let s = deployed("CW120-A-OR-006", ["W3-U14", "W3-U07"]), heavy = actor(s).teamId, worker = actor(s, 1).teamId;
  s = place(s, heavy, "secondary-gallery", 18); s = atNode(s, worker, "lower-west"); s = apply(s, api.commandWarAssaultOrderV236(s, heavy, "hold", rules)); s = apply(s, api.commandWarAssaultOrderV236(s, worker, "hold", rules)); s = atTick(s, 41);
  const exact = structuredClone(actor(s)); const collapse = api.stepAssaultV115(s, rules); s = save(collapse.state);
  assert(collapse.assaultStep.mapEventsV238.some(event => event.kind === "path-collapse")); assert.deepEqual(actor(s), exact); assert(api.warAssaultGalleryCollapsedV239(s.active.assault.mapV238));
  const map = api.warAssaultLayoutV238("CW120-A-OR-006"), exit = api.warAssaultNodePositionV238(map, "entry"); assert.equal(api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), exit, rules), null);
  const failed = api.commandWarAssaultNavigateV238(s, heavy, "entry", rules); assert(!failed.accepted); assert.equal(failed.state, s);
  s = apply(s, api.commandWarAssaultPostV238(s, worker, "shore-gallery", rules)); for (let i = 0; i < 4; i++) { s = save(api.stepAssaultV115(s, rules).state); assert(api.warAssaultGalleryCollapsedV239(s.active.assault.mapV238)); }
  const reopened = api.stepAssaultV115(s, rules); s = save(reopened.state); assert(reopened.assaultStep.mapEventsV238.some(event => event.kind === "path-restored"));
  assert(api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), exit, rules)); assert.equal(s.active.assault.mapV238.elapsedV239, 47); assert(!s.active.assault.mapV238.objectiveDone);
});

test("light pontoons and heavy gallery access remain distinct after closure and military clearance", () => {
  let s = deployed("CW120-A-OR-006", ["W3-U14"]), a = actor(s); s = atNode(s, a.teamId, "approach"); a = actor(s); const map = api.warAssaultLayoutV238("CW120-A-OR-006"), goal = api.warAssaultNodePositionV238(map, "lock");
  assert(api.warAssaultRouteV238(s.active.assault.mapV238, a, goal, rules).legs.some(leg => leg.edgeId === "secondary-gallery")); s = atTick(s, 42);
  assert.equal(api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), goal, rules), null);
  const light = { ...actor(s), unitId: "W3-U07" }; assert(api.warAssaultRouteV238(s.active.assault.mapV238, light, goal, rules).legs.some(leg => leg.edgeId === "west-pontoon"));
  s = atNode(s, a.teamId, "lock"); s = apply(s, api.commandWarAssaultPostV238(s, a.teamId, "military-lock", rules)); for (let i = 0; i < 4; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert(s.active.assault.mapV238.objectiveDone); assert(api.warAssaultRouteV238(s.active.assault.mapV238, actor(s), api.warAssaultNodePositionV238(map, "entry"), rules).legs.some(leg => leg.edgeId === "sealed-gallery"));
});

test("V239 recovery retains the damaged works and rejects a clock reset, repaired damage or missing legacy fields", () => {
  let s = deployed("CW120-A-OR-001", ["W3-U14", "W3-U07"], 1), id = actor(s).teamId; s = place(s, id, "front-road", 14);
  s = apply(s, api.commandWarAssaultPostV238(s, id, "breastwork", rules)); s = save(api.stepAssaultV115(s, rules).state); const site = s.active.targetId; s = close(s);
  const original = structuredClone(s.strandedFormationsV238[0].actor), oldPost = structuredClone(s.strandedAssaultSitesV238[0].posts[0]);
  const recovery = api.beginWarOperationV115(s, "assault", site, [s.teams[1].id], rules, 2, "recon", null, undefined, "CW120-A-OR-019", "CW120-A-OR-001"); s = apply(s, recovery);
  assert.deepEqual(s.active.assault.actors[0], original); assert.deepEqual(s.active.assault.mapV238.posts[0], oldPost); assert.equal(s.active.assault.mapV238.elapsedV239, 1);
  for (const mutate of [x => x.active.assault.mapV238.elapsedV239 = 0, x => delete x.active.assault.mapV238.elapsedV239, x => x.active.assault.mapV238.posts[0].hp++, x => delete x.strandedAssaultSitesV238[0].elapsedV239]) {
    const bad = structuredClone(s); mutate(bad); assert.equal(api.readWarOperationsV115(JSON.stringify(bad), rules), null);
  }
});

test("both new contracts finish by native movement, paid intervention, combat and extraction with restorable replays", t => {
  for (const scenario of ["CW120-A-OR-001", "CW120-A-OR-006"]) {
    const setup = begin(scenario, ["W3-U07", "W3-U14", "W3-U01"]), { initial, ids, site } = setup;
    let s = setup.state, last = s.active, completedWithPeople = false; const commands = [], map = api.warAssaultLayoutV238(scenario);
    const issue = (order, update) => { if (!update.accepted) return false; s = save(update.state); commands.push(order); return true; };
    const priorities = scenario === "CW120-A-OR-001" ? ["breastwork", "defense-battery"] : ["shore-gallery", "military-lock"];
    for (let turn = 0; s.active && turn < map.limit; turn++) {
      for (const id of ids) if (!s.active.assault.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(s, id, rules));
      const field = s.active.assault.mapV238, next = map.posts.find(post => post.id === priorities.find(id => !field.posts.find(post => post.id === id).done));
      if (next) {
        for (const a of s.active.assault.actors.filter(a => a.side === "ally")) {
          if (a.teamId === ids[0] || a.teamId === ids[1] && next.hp > 0) {
            if (!issue(["post", a.teamId, next.id], api.commandWarAssaultPostV238(s, a.teamId, next.id, rules))) {
              if (s.active.assault.actors.some(enemy => enemy.side === "rival" && api.warAssaultDistanceV238(a, enemy, map.id) < 7 && api.warAssaultLineOfSightV238(s.active.assault, a, enemy)))
                issue(["hold-position", a.teamId], api.commandWarAssaultOrderV236(s, a.teamId, "hold", rules));
              else issue(["navigate", a.teamId, next.nodeId], api.commandWarAssaultNavigateV238(s, a.teamId, next.nodeId, rules));
            }
          }
          if (a.teamId === ids[1]) issue(["special", a.teamId], api.issueWarAssaultSpecialV117(s, a.teamId, rules));
        }
      } else {
        completedWithPeople ||= s.active.assault.actors.some(a => a.side === "ally");
        issue(["retreat"], api.requestWarAssaultRetreatV237(s, rules));
      }
      last = s.active; issue(["tick"], api.stepAssaultV115(s, rules));
    }
    assert.equal(s.active, null);
    assert.equal(s.reports.at(-1).outcome, "victory", JSON.stringify({ scenario, tick: last.tick, posts: last.assault.mapV238.posts, orders:last.assault.mapV238.orders,tactics:last.assault.tacticsV236.orders, actors: last.assault.actors.map(a => ({ id: a.id, hp: a.hp, pos: a.assaultPositionV238,status:api.warAssaultNavigationStatusV238(last.assault,a,rules) })) }));
    assert(completedWithPeople); assert(s.rav < initial.rav); assert.equal(s.reports.length, 1);
    const recipe = { schema: "yautja-assault-recipe-v115", initial, startedAt: 0, targetId: site, teamIds: ids, commands, finish: false, assaultScenarioId: scenario };
    const replay = recordAssaultReplayV115(api, recipe); assert.equal(replay.report.outcome, "victory"); assert(verifyAssaultReplayV115(api, replay));
    assert(replay.frames.some(frame => frame.map?.objectiveDone && frame.actors.some(a => a.side === "ally")));
    t.diagnostic(`${scenario}: ${commands.filter(order=>order[0]==="tick").length} exchanges, ${commands.length} accepted commands; native victory and deterministic replay.`);
  }
});

test("three moving allies do not reset their leader when a following clearance is clipped", () => {
  let s = deployed("CW120-A-OR-006", ["W3-U07", "W3-U14", "W3-U01"]); const ids = s.active.teamIds;
  s = patch(s, { mapV238: { ...s.active.assault.mapV238, posts: s.active.assault.mapV238.posts.map(post => post.id === "shore-gallery" ? { ...post, progress: 5, done: true } : post) } });
  for (const [i, offset] of [[0, 20.900000000000002], [1, 19.4], [2, 20.150000000000002]]) s = place(s, ids[i], "secondary-gallery", offset);
  s = apply(s, api.commandWarAssaultNavigateV238(s, ids[0], "lock", rules)); const old = actor(s), normal = save(api.stepAssaultV115(s, rules).state);
  const reversed = save(api.stepAssaultV115(patch(s, { actors: [...s.active.assault.actors].reverse() }), rules).state);
  assert(actor(normal).x > old.x + 2); assert.equal(actor(normal).hp, old.hp);
  const positions = state => state.active.assault.actors.map(a => [a.id, a.hp, a.assaultPositionV238]).sort(([a], [b]) => a.localeCompare(b)); assert.deepEqual(positions(normal), positions(reversed));
});

test("allied return branches merge by bounded physical yielding with stable identity order", () => {
  let s = deployed("CW120-A-OR-001", ["W3-U07", "W3-U14", "W3-U01"]), ids = s.active.teamIds;
  s = patch(s, { mapV238: { ...s.active.assault.mapV238, posts: s.active.assault.mapV238.posts.map(post => post.id !== "repair-span" ? { ...post, hp: 0, done: true } : post), objectiveDone: true } });
  s = place(s, ids[0], "battery-ramp", 1.0580582617584073); s = place(s, ids[1], "battery-ramp", .308058261758406); s = place(s, ids[2], "lower-ascent", 11.5);
  s = apply(s, api.requestWarAssaultRetreatV237(s, rules)); const before = s, next = save(api.stepAssaultV115(s, rules).state), reversed = save(api.stepAssaultV115(patch(s, { actors: [...s.active.assault.actors].reverse() }), rules).state);
  assert(next.active.assault.actors.find(a => a.teamId === ids[2]).assaultPositionV238.offset < 11.5, "one real allied formation yields along its own branch");
  for (const a of next.active.assault.actors) { const prior = before.active.assault.actors.find(old => old.id === a.id); assert.equal(a.hp, prior.hp); assert(api.warAssaultDistanceV238(a, prior, "CW120-A-OR-001") <= 3.25 + .00001); assert.deepEqual(a, reversed.active.assault.actors.find(old => old.id === a.id)); }
  s = next; for (let i = 0; s.active && i < 80; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "victory"); assert.equal(s.strandedFormationsV238.length, 0); assert(s.teams.every(team => api.warTeamExperienceV6(team) === 0));
});

test("two full allied queues can merge and return without trapping all four formations", () => {
  let s = deployed("CW120-A-OR-001", ["W3-U07", "W3-U01", "W3-U03", "W3-U18"]), ids = s.active.teamIds;
  s = patch(s, { mapV238: { ...s.active.assault.mapV238, posts: s.active.assault.mapV238.posts.map(post => post.id !== "repair-span" ? { ...post, hp: 0, done: true } : post), objectiveDone: true } });
  for (const [i, edge, offset] of [[0,"battery-ramp",.3],[1,"battery-ramp",1.05],[2,"lower-ascent",11.5],[3,"lower-ascent",10.75]]) s = place(s, ids[i], edge, offset);
  s = apply(s, api.requestWarAssaultRetreatV237(s, rules)); const identities = s.active.assault.actors.map(a=>[a.id,a.assaultReadinessV237.memberIds]);
  for (let i=0;s.active&&i<90;i++) s=save(api.stepAssaultV115(s,rules).state);
  assert.equal(s.active,null);assert.equal(s.reports.at(-1).outcome,"victory");assert.equal(s.strandedFormationsV238.length,0);
  for(const [id,members]of identities)assert.deepEqual(s.teams.find(team=>team.id===id).members.map(member=>member.id),members);
});

function strandedCarrierInCollapse() {
  let s = deployed("CW120-A-OR-006", ["W3-U01", "W3-U17", "W3-U07"], 2), victim = actor(s), carrier = actor(s, 1);
  s = atNode(s, victim.teamId, "lower-west"); s = place(s, carrier.teamId, "secondary-gallery", 1.3);
  const rival = targetAt(s, "lower-west", "W3-U08", 1); s = patch(s, { actors: [{ ...actor(s), hp: 1 }, actor(s, 1), rival] });
  s = save(api.stepAssaultV115(s, rules).state); assert.equal(s.active.assault.supportV237.patients.length, 1);
  const patient = s.active.assault.supportV237.patients[0]; s = apply(s, api.commandWarAssaultRescueV237(s, carrier.teamId, patient.id, rules)); s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active.assault.supportV237.patients[0].phase, "carried"); s = place(s, carrier.teamId, "secondary-gallery", 18); s = atTick(s, 41);
  s = save(api.stepAssaultV115(s, rules).state); assert(api.warAssaultGalleryCollapsedV239(s.active.assault.mapV238));
  const territoryId = s.active.targetId, exactCarrier = structuredClone(s.active.assault.actors.find(a => a.teamId === carrier.teamId));
  s = close(s); return { state: s, territoryId, carrierId: carrier.teamId, patientId: patient.id, memberId: patient.memberId, exactCarrier };
}

test("a later rescue clears the collapsed gallery, meets the same two porters and extracts their named patient through real commands", t => {
  const original = strandedCarrierInCollapse(); let s = original.state; const initial = structuredClone(s), rescuer = s.teams[2].id;
  const r = api.beginWarOperationV115(s, "assault", original.territoryId, [rescuer], rules, 100, "recon", null, undefined, "CW120-A-OR-019", "CW120-A-OR-006", [original.carrierId]); s = apply(s, r);
  assert.deepEqual(s.active.assault.actors[0], original.exactCarrier); assert.equal(s.active.assault.mapV238.elapsedV239, 42);
  assert.equal(s.active.assault.supportV237.patients[0].id, original.patientId); assert.equal(s.active.assault.supportV237.patients[0].carrierTeamId, original.carrierId);
  const commands = [], issue = (order, update) => { if (!update.accepted) return false; s = save(update.state); commands.push(order); return true; };
  let contacted = false, reopenedAt = null, last = s.active;
  for (let turn = 0; s.active && turn < 180; turn++) {
    if (!s.active.assault.launched.includes(rescuer)) issue(["deploy", rescuer], api.deployAssaultUnitV115(s, rescuer, rules));
    if (!s.active.assault.mapV238.posts.find(post => post.id === "shore-gallery").done) {
      if (!issue(["post", rescuer, "shore-gallery"], api.commandWarAssaultPostV238(s, rescuer, "shore-gallery", rules))) issue(["navigate", rescuer, "lower-west"], api.commandWarAssaultNavigateV238(s, rescuer, "lower-west", rules));
    } else if (s.active.assault.mapV238.isolatedTeamIds.includes(original.carrierId)) {
      reopenedAt ??= s.active.assault.mapV238.elapsedV239;
      contacted = issue(["rendezvous", rescuer, original.carrierId], api.commandWarAssaultRendezvousV238(s, rescuer, original.carrierId, rules)) || contacted;
      if (!contacted) issue(["navigate", rescuer, "lower-east"], api.commandWarAssaultNavigateV238(s, rescuer, "lower-east", rules));
    } else issue(["retreat"], api.requestWarAssaultRetreatV237(s, rules));
    last = s.active; issue(["tick"], api.stepAssaultV115(s, rules));
  }
  assert.equal(s.active, null); assert.equal(s.reports.at(-1).outcome, "victory", JSON.stringify({ lastTick: last.tick, posts: last.assault.mapV238.posts, actors: last.assault.actors, support: last.assault.supportV237 }));
  assert(contacted && reopenedAt > 42); assert.equal(s.strandedPatientsV237.length, 0); assert.equal(s.strandedFormationsV238.length, 0);
  assert.equal(s.teams[0].members.find(member => member.id === original.memberId).status, "wounded", "evacuation does not heal the campaign injury");
  const replay = recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial, startedAt: 100, targetId: original.territoryId, teamIds: [rescuer], commands, finish: false,
    assaultScenarioId: "CW120-A-OR-019", recoveryLayoutId: "CW120-A-OR-006", recoveryTeamIds: [original.carrierId] });
  assert.equal(replay.report.outcome, "victory"); assert(verifyAssaultReplayV115(api, replay));
  t.diagnostic(`OR006 rescue: preserved clock42, reopened at field clock${reopenedAt}, ${commands.filter(order=>order[0]==="tick").length} exchanges to extraction with patient ${original.memberId}.`);
});

test("rescue on the ring reaches the original gunner, completes the same damaged breach and returns without reissuing HP", t => {
  let s = deployed("CW120-A-OR-001", ["W3-U14", "W3-U07"], 1), id = actor(s).teamId; s = place(s, id, "front-road", 14);
  s = patch(s, { actors: [{ ...actor(s), hp: actor(s).hp - 1, assaultCloak: { active: false, energy: 2 } }] });
  s = apply(s, api.commandWarAssaultPostV238(s, id, "breastwork", rules)); s = save(api.stepAssaultV115(s, rules).state); const site = s.active.targetId, issued = structuredClone(actor(s)); s = close(s);
  const initial = structuredClone(s), rescuer = s.teams[1].id; s = apply(s, api.beginWarOperationV115(s,"assault",site,[rescuer],rules,200,"recon",null,undefined,"CW120-A-OR-019","CW120-A-OR-001",[id]));
  assert.deepEqual(s.active.assault.actors[0],issued);const commands=[],issue=(order,update)=>{if(!update.accepted)return false;s=save(update.state);commands.push(order);return true;};let breached=false;
  for(let turn=0;s.active&&turn<180;turn++){
    if(!s.active.assault.launched.includes(rescuer))issue(["deploy",rescuer],api.deployAssaultUnitV115(s,rescuer,rules));
    if(s.active.assault.mapV238.isolatedTeamIds.includes(id)){
      if(!issue(["rendezvous",rescuer,id],api.commandWarAssaultRendezvousV238(s,rescuer,id,rules)))issue(["navigate",rescuer,"breach"],api.commandWarAssaultNavigateV238(s,rescuer,"breach",rules));
    }else if(!s.active.assault.mapV238.posts.find(post=>post.id==="breastwork").done){
      breached=issue(["post",id,"breastwork"],api.commandWarAssaultPostV238(s,id,"breastwork",rules))||breached;
    }else issue(["retreat"],api.requestWarAssaultRetreatV237(s,rules));
    issue(["tick"],api.stepAssaultV115(s,rules));
  }
  assert.equal(s.active,null);assert.equal(s.reports.at(-1).outcome,"victory");assert(breached);assert.equal(s.strandedFormationsV238.length,0);
  const replay=recordAssaultReplayV115(api,{schema:"yautja-assault-recipe-v115",initial,startedAt:200,targetId:site,teamIds:[rescuer],commands,finish:false,assaultScenarioId:"CW120-A-OR-019",recoveryLayoutId:"CW120-A-OR-001",recoveryTeamIds:[id]});assert(verifyAssaultReplayV115(api,replay));
  t.diagnostic(`OR001 rescue: ${commands.filter(order=>order[0]==="tick").length} exchanges, historical HP${issued.hp}, damaged work completed without reset.`);
});
