import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beginAssaultV241 } from "./qa-clan-war-assault-v241.mjs";
import { recordAssaultReplayV115, verifyAssaultReplayV115 } from "./replay-clan-war-assault-v115.mjs";

export async function loadAssaultV243() {
  const names = ["clanWarBibleV6", "clanWarOperationsV115", "clanWarAssaultMapsV238", "clanWarAssaultNavigationV238", "clanWarAssaultMissionsV238",
    "clanWarAssaultDiversionV243", "clanWarAssaultLiaisonV242", "clanWarAssaultLogisticsV241", "clanWarAssaultCareV237", "clanWarAssaultTerrainV236", "clanWarParallelModesV137", "clanWarAssaultRegistryV238"];
  const b = await build({ stdin: { contents: names.map(name => `export * from './app/game/systems/${name}';`).join("\n"), resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", target: "node22" });
  return import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].contents).toString("base64"));
}
export function runAssaultV243(api, scenario, debug = false) {
  const rules = api.DEFAULT_WAR_RULES_V6, diversion = scenario === "CW120-A-OR-003";
  const start = beginAssaultV241(api, scenario, diversion ? ["W3-U01", "W3-U01", "W3-U07"] : ["W3-U07", "W3-U01", "W3-U20"]);
  let state = start.state, last = state.active;
  const commands = [], snapshots = [], events = [], shots = [];
  function issue(command, update) {
    if (!update.accepted) return false;
    const restored = api.readWarOperationsV115(JSON.stringify(update.state), rules);
    assert(restored, `V243 reader after ${JSON.stringify(command)} at tick ${update.state.active?.tick ?? "ended"}`);
    state = restored; commands.push(command);
    if (update.assaultStep) { last = update.assaultStep.field; events.push(...(update.assaultStep.mapEventsV238 ?? []).map(event => ({ tick: last.tick, ...event }))); shots.push(...update.assaultStep.shots.map(shot => ({ tick: last.tick, ...shot }))); }
    return true;
  }
  const navigate = (id, node) => issue(["navigate", id, node], api.commandWarAssaultNavigateV238(state, id, node, rules));
  const hold = id => issue(["hold-position", id], api.commandWarAssaultOrderV236(state, id, "hold", rules));
  const work = (id, post) => issue(["post", id, post], api.commandWarAssaultPostV238(state, id, post, rules));
  const exists = id => state.active?.assault.actors.some(actor => actor.teamId === id && actor.hp > 0);
  const saved = id => state.active.assault.mapV238.posts.find(post => post.id === id).done;
  const nearEnemy = id => {
    const arena = state.active.assault, actor = arena.actors.find(actor => actor.teamId === id);
    return actor && arena.actors.some(enemy => enemy.side === "rival" && enemy.hp > 0 && api.warAssaultDistanceV238(actor, enemy, arena.mapV238.layoutId) < 10 && api.warAssaultTargetableV238(arena, actor, enemy, rules));
  };
  for (let turn = 0; state.active && turn < 270; turn++) {
    for (const id of start.ids) if (!state.active.assault.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(state, id, rules));
    const field = state.active.assault.mapV238;
    if (field.objectiveDone) issue(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
    if (state.active.assault.supportV237.retreatRequestedAtTick === null) {
      if (diversion) {
        const [maker, observer, guard] = start.ids, observed = !!field.diversionV243.observedDisplacement;
        if (exists(maker) && !field.work[maker]) {
          if (!saved("lay-trail")) { if (!work(maker, "lay-trail")) navigate(maker, "decoy"); }
          else navigate(maker, "observer");
        }
        if (exists(observer) && !field.work[observer]) {
          if (!observed) navigate(observer, "upper-west");
          else if (!saved("silence-watch")) { if (!work(observer, "silence-watch")) navigate(observer, "watch"); }
          else hold(observer);
        }
        if (exists(guard)) {
          if (observed && nearEnemy(guard)) { hold(guard); issue(["special", guard], api.issueWarAssaultSpecialV117(state, guard, rules)); }
          else navigate(guard, saved("lay-trail") ? "observer" : "approach");
        }
      } else {
        const [guard, scout, artisan] = start.ids;
        if (exists(guard) && !field.work[guard]) {
          if (nearEnemy(guard)) { hold(guard); issue(["special", guard], api.issueWarAssaultSpecialV117(state, guard, rules)); }
          else if (saved("cut-distribution")) { if (!work(guard, "watch-arsenal")) navigate(guard, "guard"); }
          else navigate(guard, "guard");
        }
        if (exists(scout) && !field.work[scout]) {
          if (!saved("inspect-rack")) { if (!work(scout, "inspect-rack")) navigate(scout, "service"); }
          else navigate(scout, "guard");
        }
        if (exists(artisan) && !field.work[artisan]) {
          if (!saved("cut-distribution")) { if (!work(artisan, "cut-distribution")) navigate(artisan, saved("inspect-rack") ? "distribution" : "survey"); }
          else hold(artisan);
        }
      }
    }
    if (turn % 15 === 0) snapshots.push(structuredClone(state));
    if (debug && turn % 10 === 0) console.log(JSON.stringify({ turn, ap: state.active.assault.ap, field: state.active.assault.mapV238, actors: state.active.assault.actors.map(actor => ({ id: actor.id, x: actor.x, hp: actor.hp, position: actor.assaultPositionV238 })) }));
    last = state.active; issue(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null, JSON.stringify({ scenario, tick: last.tick, field: last.assault.mapV238 }));
  assert.equal(state.reports.at(-1).outcome, "victory", JSON.stringify({ scenario, report: state.reports.at(-1), last: last.assault.mapV238 }));
  const recipe = { schema: "yautja-assault-recipe-v115", initial: start.initial, startedAt: 0, targetId: start.target, teamIds: start.ids, commands, finish: false, assaultScenarioId: scenario };
  const replay = recordAssaultReplayV115(api, recipe); assert(verifyAssaultReplayV115(api, replay));
  assert.equal(state.teams.length, start.initial.teams.length, "no patrol or weapon becomes a recruited team");
  return { scenario, fixture: "Initial roster selected from unchanged source V6 roles; all subsequent positions, health, AP, source waves and objectives follow public commands only.",
    exchanges: commands.filter(command => command[0] === "tick").length, acceptedCommands: commands.length, commands, events, shots,
    finalField: last.assault.mapV238, report: state.reports.at(-1), replayVerified: true, state, initial: start.initial, snapshots };
}
export function runArsenalRecoveryV243(api, debug = false) {
  const rules = api.DEFAULT_WAR_RULES_V6, start = beginAssaultV241(api, "CW120-A-OR-024", ["W3-U07", "W3-U01", "W3-U20"]);
  const [guard, scout, artisan] = start.ids, commands = [], rescueCommands = [], shots = [];
  let state = start.state, recording = commands;
  const apply = (command, update) => {
    if (!update.accepted) return false;
    state = api.readWarOperationsV115(JSON.stringify(update.state), rules); assert(state, `arsenal recovery reader after ${JSON.stringify(command)}`);
    recording.push(command); if (update.assaultStep) shots.push(...update.assaultStep.shots.map(shot => ({ tick: update.assaultStep.field.tick, ...shot })));
    return true;
  };
  const navigate = (id, node) => apply(["navigate", id, node], api.commandWarAssaultNavigateV238(state, id, node, rules));
  for (let turn = 0; state.active && turn < 90; turn++) {
    for (const id of [guard, scout]) if (!state.active.assault.launched.includes(id)) apply(["deploy", id], api.deployAssaultUnitV115(state, id, rules));
    const arena = state.active.assault, actor = arena.actors.find(actor => actor.teamId === guard);
    const near = actor && arena.actors.some(enemy => enemy.side === "rival" && enemy.hp > 0 && api.warAssaultDistanceV238(actor, enemy, arena.mapV238.layoutId) < 10 && api.warAssaultTargetableV238(arena, actor, enemy, rules));
    if (near) { apply(["hold-position", guard], api.commandWarAssaultOrderV236(state, guard, "hold", rules)); apply(["special", guard], api.issueWarAssaultSpecialV117(state, guard, rules)); }
    else navigate(guard, "guard");
    const maker = arena.actors.find(actor => actor.teamId === scout), map = api.warAssaultLayoutV238(arena.mapV238.layoutId);
    if (maker && Math.hypot(api.warAssaultActorPointV238(maker, map.id).x - 50, api.warAssaultActorPointV238(maker, map.id).height - 10) <= 2) {
      apply(["hold-position", scout], api.commandWarAssaultOrderV236(state, scout, "hold", rules));
      if (state.active.tick >= 28) apply(["post", scout, "depot-core"], api.commandWarAssaultPostV238(state, scout, "depot-core", rules));
    } else navigate(scout, "service");
    apply(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null); assert.equal(state.reports.at(-1).outcome, "defeat");
  const savedSite = structuredClone(state.strandedAssaultSitesV238[0]), originalReport = structuredClone(state.reports[0]);
  const savedPeople = structuredClone(state.strandedFormationsV238), firstMembers = state.teams.map(team => ({ teamId: team.id, memberIds: team.members.map(member => member.id) }));
  assert(savedSite.arsenalV243.explodedAtElapsed !== null); assert(shots.some(shot => shot.attackerId === "depot-core" && shot.targetId === scout && shot.damage === 6));
  assert(verifyAssaultReplayV115(api, recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial: start.initial, startedAt: 0,
    targetId: start.target, teamIds: start.ids, commands, finish: false, assaultScenarioId: "CW120-A-OR-024" })));
  const rescueInitial = structuredClone(state), begun = api.beginWarOperationV115(state, "assault", start.target, [artisan], rules, 100, "recon", null, undefined, "CW120-A-OR-019", "CW120-A-OR-024");
  assert(begun.accepted, begun.message); state = api.readWarOperationsV115(JSON.stringify(begun.state), rules); assert(state); recording = rescueCommands;
  const snapshots = [];
  for (let turn = 0; state.active && turn < 260; turn++) {
    if (!state.active.assault.launched.includes(artisan)) apply(["deploy", artisan], api.deployAssaultUnitV115(state, artisan, rules));
    const arena = state.active.assault, field = arena.mapV238;
    if (arena.supportV237.retreatRequestedAtTick === null) {
      if (!field.posts.find(post => post.id === "clear-life-ruins").done) {
        if (!field.work[artisan] && !apply(["post", artisan, "clear-life-ruins"], api.commandWarAssaultPostV238(state, artisan, "clear-life-ruins", rules))) navigate(artisan, "life-west");
      } else {
        const rescuer = arena.actors.find(actor => actor.teamId === artisan);
        const isolated = [...field.isolatedTeamIds].sort((a, b) => {
          const personA = arena.actors.find(actor => actor.teamId === a), personB = arena.actors.find(actor => actor.teamId === b);
          return rescuer ? api.warAssaultDistanceV238(rescuer, personA, field.layoutId) - api.warAssaultDistanceV238(rescuer, personB, field.layoutId) : a.localeCompare(b);
        })[0];
        if (!isolated) apply(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
        else if (!apply(["rendezvous", artisan, isolated], api.commandWarAssaultRendezvousV238(state, artisan, isolated, rules))) {
          const person = arena.actors.find(actor => actor.teamId === isolated), map = api.warAssaultLayoutV238(field.layoutId), point = api.warAssaultActorPointV238(person, map.id);
          const node = [...map.nodes].sort((a, b) => Math.hypot(a.x - point.x, a.height - point.height) - Math.hypot(b.x - point.x, b.height - point.height))[0];
          navigate(artisan, node.id);
        }
        for (const id of field.recoveredTeamIds) if (state.active.assault.supportV237.retreatRequestedAtTick === null) navigate(id, "guard");
      }
    }
    if (turn % 15 === 0) snapshots.push(structuredClone(state));
    if (debug && turn % 10 === 0) console.log(JSON.stringify({ rescueTurn: turn, field: state.active.assault.mapV238, actors: state.active.assault.actors.map(actor => ({ id: actor.id, hp: actor.hp, position: actor.assaultPositionV238 })) }));
    apply(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null); assert.equal(state.reports.at(-1).outcome, "victory", JSON.stringify(state.reports.at(-1)));
  assert.deepEqual(state.reports[0], originalReport); assert.equal(state.strandedFormationsV238.length, 0); assert.equal(state.strandedAssaultSitesV238.length, 0);
  assert.deepEqual(state.teams.map(team => ({ teamId: team.id, memberIds: team.members.map(member => member.id) })), firstMembers);
  assert(verifyAssaultReplayV115(api, recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial: rescueInitial, startedAt: 100,
    targetId: start.target, teamIds: [artisan], commands: rescueCommands, finish: false, assaultScenarioId: "CW120-A-OR-019", recoveryLayoutId: "CW120-A-OR-024" })));
  return { fixture: "Initial source roster only. The existing U20 stays undeployed during the deliberate depot destruction; its later rescue clears real rubble and contacts the same two surviving formations. No HP, AP, position, wave or resource edits.",
    firstExchanges: commands.filter(c => c[0] === "tick").length, rescueExchanges: rescueCommands.filter(c => c[0] === "tick").length,
    commands, rescueCommands, shots, savedSite, savedPeople, originalReport, reports: state.reports, replaysVerified: true, snapshots, state, initial: start.initial, rescueInitial };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const api = await loadAssaultV243(), scenarios = process.argv.includes("--diversion") ? ["CW120-A-OR-003"] : process.argv.includes("--arsenal") ? ["CW120-A-OR-024"] : ["CW120-A-OR-003", "CW120-A-OR-024"];
    const results = process.argv.includes("--recovery") ? [] : scenarios.map(scenario => runAssaultV243(api, scenario, process.argv.includes("--debug")));
    const recovery = process.argv.includes("--diversion") || process.argv.includes("--arsenal") ? null : runArsenalRecoveryV243(api, process.argv.includes("--debug"));
    const dir = resolve("artifacts/clan-war-v243"); await mkdir(dir, { recursive: true });
    const publicResult = result => Object.fromEntries(Object.entries(result).filter(([key]) => !["snapshots", "state", "initial", "rescueInitial"].includes(key)));
    const proof = resolve("docs/qa/clan-war-assault-v243"); await mkdir(proof, { recursive: true });
    await writeFile(resolve(proof, "native-routes.json"), JSON.stringify({ version: 243, routes: results.map(publicResult), recovery: recovery && publicResult(recovery) }, null, 2) + "\n");
    for (const result of results) for (const snapshot of result.snapshots) await writeFile(resolve(dir, `${result.scenario}-tick-${snapshot.active.tick}.json`), JSON.stringify(snapshot, null, 2) + "\n");
    console.log(JSON.stringify({ routes: results.map(result => ({ scenario: result.scenario, exchanges: result.exchanges, outcome: result.report.outcome, replay: result.replayVerified })), recovery: recovery && { firstExchanges: recovery.firstExchanges, rescueExchanges: recovery.rescueExchanges, replays: recovery.replaysVerified } }));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
