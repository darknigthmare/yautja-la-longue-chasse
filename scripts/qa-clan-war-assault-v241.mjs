import assert from "node:assert/strict";
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { recordAssaultReplayV115, verifyAssaultReplayV115 } from "./replay-clan-war-assault-v115.mjs";

export async function loadAssaultV241() {
  const modules = ["clanWarBibleV6", "clanWarOperationsV115", "clanWarAssaultMapsV238", "clanWarAssaultNavigationV238",
    "clanWarAssaultMissionsV238", "clanWarAssaultLogisticsV241", "clanWarAssaultCareV237", "clanWarAssaultTerrainV236", "clanWarParallelModesV137"];
  const b = await build({ stdin: { contents: modules.map(name => `export * from './app/game/systems/${name}';`).join("\n"), resolveDir: process.cwd() },
    bundle: true, write: false, format: "esm", platform: "node", target: "node22" });
  return import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].contents).toString("base64"));
}
export function beginAssaultV241(api, scenario, units) {
  const rules = api.DEFAULT_WAR_RULES_V6, initial = api.createWarOperationsV115(rules);
  // Explicit exercise fixture: choose the initial roster only. All positions,
  // resources, readiness, AP, source waves and subsequent commands stay native.
  initial.teams = units.map((unit, index) => api.createWarTeamV6(unit, `v241-team-${index}`, rules));
  const ids = initial.teams.map(team => team.id), target = rules.territories.find(site => site.id !== initial.baseId && !api.warMissionEligibleV115(initial, rules, site.id, ids));
  const begun = api.beginWarOperationV115(initial, "assault", target.id, ids, rules, 0, "recon", null, undefined, scenario);
  assert(begun.accepted, begun.message);
  const state = api.readWarOperationsV115(JSON.stringify(begun.state), rules); assert(state, "initial native save");
  return { initial, state, ids, target: target.id };
}
export function runAssaultV241(api, scenario) {
  const cargo = scenario === "CW120-A-OR-018", rules = api.DEFAULT_WAR_RULES_V6;
  const start = beginAssaultV241(api, scenario, cargo ? ["W3-U19", "W3-U19", "W3-U07", "W3-U07"] : ["W3-U07", "W3-U07"]);
  let state = start.state, last = state.active, maxHeavy = 0;
  const commands = [], checkpoints = [], events = [], snapshots = [];
  function issue(command, update) {
    if (!update.accepted) return false;
    const restored = api.readWarOperationsV115(JSON.stringify(update.state), rules);
    assert(restored, `reader after ${JSON.stringify(command)} at tick ${update.state.active?.tick ?? "ended"}`);
    state = restored; commands.push(command);
    if (!state.active && update.assaultStep) last = update.assaultStep.field;
    if (update.assaultStep?.mapEventsV238) events.push(...update.assaultStep.mapEventsV238.map(event => ({ tick: update.assaultStep.field.tick, ...event })));
    return true;
  }
  const navigate = (id, node) => issue(["navigate", id, node], api.commandWarAssaultNavigateV238(state, id, node, rules));
  const hold = id => issue(["hold-position", id], api.commandWarAssaultOrderV236(state, id, "hold", rules));
  for (let turn = 0; state.active && turn < 250; turn++) {
    let arena = state.active.assault, field = arena.mapV238, map = api.warAssaultLayoutV238(field.layoutId);
    for (const id of start.ids) if (!arena.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(state, id, rules));
    arena = state.active.assault; field = arena.mapV238;
    if (cargo) {
      const lots = field.cargoV241.lots;
      if (lots.every(lot => lot.checkedAtElapsed !== null)) issue(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
      if (state.active.assault.supportV237.retreatRequestedAtTick === null) {
        for (const id of start.ids.slice(2)) {
          const a = state.active.assault.actors.find(actor => actor.teamId === id); if (!a) continue;
          const enemy = state.active.assault.actors.find(other => other.side === "rival" && other.hp > 0 && api.warAssaultDistanceV238(a, other, map.id) < 10 && api.warAssaultTargetableV238(state.active.assault, a, other, rules));
          if (enemy) { hold(id); issue(["special", id], api.issueWarAssaultSpecialV117(state, id, rules)); }
          else navigate(id, "guard");
        }
        const guarded = state.active.assault.actors.some(actor => start.ids.slice(2).includes(actor.teamId) && Math.hypot(api.warAssaultActorPointV238(actor, map.id).x - 74, api.warAssaultActorPointV238(actor, map.id).height) <= 4);
        for (let i = 0; i < 2; i++) {
          const id = start.ids[i], a = state.active.assault.actors.find(actor => actor.teamId === id); if (!a) continue;
          const lot = state.active.assault.mapV238.cargoV241.lots[i];
          if (lot.phase === "waiting") {
            if (!issue(["cargo", id, lot.id], api.commandWarAssaultCargoV241(state, id, lot.id, rules)))
              issue(["cargo-approach", id, lot.id], api.commandWarAssaultCargoApproachV241(state, id, lot.id, rules));
          } else if (lot.phase === "carried") navigate(id, guarded ? "proof" : "upper-west");
        }
      }
    } else if (field.objectiveDone) issue(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
    else {
      for (let i = 0; i < start.ids.length; i++) {
        const id = start.ids[i], a = state.active.assault.actors.find(actor => actor.teamId === id); if (!a) continue;
        const post = i ? "secondary-gate" : "main-gate", node = i ? "secondary" : "main-gate";
        if (state.active.assault.mapV238.posts.find(item => item.id === post).done) { hold(id); continue; }
        if (state.active.assault.mapV238.work[id]) continue;
        const enemy = state.active.assault.actors.find(other => other.side === "rival" && other.hp > 0 && api.warAssaultDistanceV238(a, other, map.id) < 9 && api.warAssaultTargetableV238(state.active.assault, a, other, rules));
        if (enemy) { hold(id); issue(["special", id], api.issueWarAssaultSpecialV117(state, id, rules)); }
        else if (!issue(["post", id, post], api.commandWarAssaultPostV238(state, id, post, rules))) navigate(id, node);
      }
    }
    last = state.active;
    if (cargo) {
      const edge = map.edges.find(edge => edge.id === "cargo-pontoon"), length = api.warAssaultEdgeLengthV238(map, edge);
      const heavy = last.assault.actors.filter(actor => api.warAssaultCarriedCargoV241(last.assault, actor.teamId) && actor.assaultPositionV238.edgeId === edge.id && actor.assaultPositionV238.offset > .001 && actor.assaultPositionV238.offset < length - .001).length;
      maxHeavy = Math.max(maxHeavy, heavy); assert(heavy <= 1, "one loaded formation per pontoon");
    }
    if (turn % 15 === 0) {
      checkpoints.push({ tick: last.tick, ap: last.assault.ap, actors: last.assault.actors.map(actor => ({ id: actor.id, hp: actor.hp, position: actor.assaultPositionV238 })),
        cargo: last.assault.mapV238.cargoV241, interdict: last.assault.mapV238.interdictV241 });
      snapshots.push(structuredClone(state));
    }
    issue(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null, JSON.stringify({ scenario, tick: last.tick, field: last.assault.mapV238, actors: last.assault.actors.map(actor => ({ id: actor.id, hp: actor.hp, pos: actor.assaultPositionV238 })), orders: last.assault.tacticsV236.orders }));
  assert.equal(state.reports.at(-1).outcome, "victory", JSON.stringify({ report: state.reports.at(-1), last: last.assault.mapV238, actors: last.assault.actors }));
  const recipe = { schema: "yautja-assault-recipe-v115", initial: start.initial, startedAt: 0, targetId: start.target, teamIds: start.ids, commands, finish: false, assaultScenarioId: scenario };
  const replay = recordAssaultReplayV115(api, recipe); assert(verifyAssaultReplayV115(api, replay));
  return { scenario, fixture: "Initial exercise roster selected from unchanged V6 roles; no subsequent state mutation, enemy neutralization, coordinate, AP or health edit.",
    exchanges: commands.filter(command => command[0] === "tick").length, acceptedCommands: commands.length,
    commands, checkpoints, events, maxLoadedGroupsOnPontoon: maxHeavy, report: state.reports.at(-1), finalField: last.assault.mapV238,
    finalPeople: state.teams.map(team => ({ id: team.id, memberIds: team.members.map(member => member.id), members: team.members })),
    replayVerified: true, state, initial: start.initial, snapshots };
}

export function runCargoRecoveryV241(api) {
  const rules = api.DEFAULT_WAR_RULES_V6, start = beginAssaultV241(api, "CW120-A-OR-018", ["W3-U19", "W3-U19", "W3-U07", "W3-U07"]);
  let state = start.state, dropped = false;
  const firstCommands = [], rescueCommands = [];
  let recording = firstCommands;
  function issue(command, update) {
    if (!update.accepted) return false;
    state = api.readWarOperationsV115(JSON.stringify(update.state), rules); assert(state, `cargo rescue reader after ${JSON.stringify(command)}`);
    recording.push(command); return true;
  }
  for (let turn = 0; state.active && turn < 240; turn++) {
    const id = start.ids[0];
    if (!state.active.assault.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(state, id, rules));
    if (!dropped && state.active.assault.actors.some(actor => actor.teamId === id)) {
      if (issue(["cargo", id, "portage-lot-1"], api.commandWarAssaultCargoV241(state, id, "portage-lot-1", rules))) {
        issue(["cargo", id, "portage-lot-1"], api.commandWarAssaultCargoV241(state, id, "portage-lot-1", rules)); dropped = true;
      } else issue(["cargo-approach", id, "portage-lot-1"], api.commandWarAssaultCargoApproachV241(state, id, "portage-lot-1", rules));
    }
    if (dropped) issue(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
    issue(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null); assert.equal(state.reports.at(-1).outcome, "retreat");
  assert.equal(state.strandedFormationsV238.length, 0);
  const preservedSite = structuredClone(state.strandedAssaultSitesV238[0]); assert(preservedSite.cargoV241.lots.every(lot => lot.phase === "waiting"));
  const firstReplay = recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial: start.initial, startedAt: 0,
    targetId: start.target, teamIds: start.ids, commands: firstCommands, finish: false, assaultScenarioId: "CW120-A-OR-018" });
  assert(verifyAssaultReplayV115(api, firstReplay));
  const rescueInitial = structuredClone(state), ids = start.ids.slice(0, 2);
  const begun = api.beginWarOperationV115(state, "assault", start.target, ids, rules, 100, "recon", null, undefined, "CW120-A-OR-019", "CW120-A-OR-018");
  assert(begun.accepted, begun.message); state = api.readWarOperationsV115(JSON.stringify(begun.state), rules); assert(state);
  assert.deepEqual(state.active.assault.mapV238.cargoV241, preservedSite.cargoV241);
  recording = rescueCommands;
  for (let turn = 0; state.active && turn < 240; turn++) {
    for (const id of ids) if (!state.active.assault.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(state, id, rules));
    if (state.active.assault.mapV238.cargoV241.lots.every(lot => lot.phase === "carried" || lot.phase === "returned"))
      issue(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
    if (state.active.assault.supportV237.retreatRequestedAtTick === null) for (let i = 0; i < ids.length; i++) {
      const id = ids[i], lot = state.active.assault.mapV238.cargoV241.lots[i];
      if (lot.phase === "waiting") {
        if (!issue(["cargo", id, lot.id], api.commandWarAssaultCargoV241(state, id, lot.id, rules)))
          issue(["cargo-approach", id, lot.id], api.commandWarAssaultCargoApproachV241(state, id, lot.id, rules));
      } else if (lot.phase === "carried") issue(["navigate", id, "upper-west"], api.commandWarAssaultNavigateV238(state, id, "upper-west", rules));
    }
    issue(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null); assert.equal(state.reports.at(-1).outcome, "victory");
  assert.equal(state.reports[0].outcome, "retreat", "cargo rescue never rewrites the failed original objective");
  assert.equal(state.strandedAssaultSitesV238.length, 0);
  const rescueReplay = recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial: rescueInitial, startedAt: 100,
    targetId: start.target, teamIds: ids, commands: rescueCommands, finish: false, assaultScenarioId: "CW120-A-OR-019", recoveryLayoutId: "CW120-A-OR-018" });
  assert(verifyAssaultReplayV115(api, rescueReplay));
  return { fixture: "Initial roster only; native pickup, drop, physical early retreat and later recovery of the same two lots, enemies active throughout.",
    firstExchanges: firstCommands.filter(command => command[0] === "tick").length,
    rescueExchanges: rescueCommands.filter(command => command[0] === "tick").length,
    firstCommands, rescueCommands, preservedSite, reports: state.reports, replaysVerified: true };
}

async function main() {
  const api = await loadAssaultV241(), results = ["CW120-A-OR-002", "CW120-A-OR-018"].map(id => runAssaultV241(api, id)), cargoRecovery = runCargoRecoveryV241(api);
  const dir = resolve("docs/qa/clan-war-assault-v241"); await mkdir(dir, { recursive: true });
  const sources = ["clanWarAssaultMapsV238", "clanWarAssaultMissionsV238", "clanWarAssaultNavigationV238", "clanWarAssaultRegistryV238", "clanWarAssaultLogisticsV241", "clanWarOperationsV115"], hashes = {};
  for (const name of sources) { const path = `app/game/systems/${name}.ts`; hashes[path] = createHash("sha256").update(await readFile(path)).digest("hex"); }
  await writeFile(resolve(dir, "native-routes.json"), JSON.stringify({ schema: "clan-war-assault-native-v241", sourceHashes: hashes,
    browserVictory: false, sourceEnemiesActive: true, cargoRecovery, results: results.map(({ state: _state, initial: _initial, snapshots: _snapshots, ...receipt }) => receipt) }, null, 2) + "\n");
  console.log(JSON.stringify(results.map(result => ({ scenario: result.scenario, exchanges: result.exchanges, acceptedCommands: result.acceptedCommands, outcome: result.report.outcome, replayVerified: result.replayVerified })), null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
