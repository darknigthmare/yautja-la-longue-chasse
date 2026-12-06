import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beginAssaultV241 } from "./qa-clan-war-assault-v241.mjs";
import { recordAssaultReplayV115, verifyAssaultReplayV115 } from "./replay-clan-war-assault-v115.mjs";
export async function loadAssaultV242() {
  const names = ["clanWarBibleV6", "clanWarOperationsV115", "clanWarAssaultMapsV238", "clanWarAssaultNavigationV238", "clanWarAssaultMissionsV238",
    "clanWarAssaultLiaisonV242", "clanWarAssaultCareV237", "clanWarAssaultTerrainV236", "clanWarParallelModesV137", "clanWarAssaultRegistryV238"];
  const b = await build({ stdin: { contents: names.map(name => `export * from './app/game/systems/${name}';`).join("\n"), resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", target: "node22" });
  return import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].contents).toString("base64"));
}
export function runAssaultV242(api, scenario, debug = false) {
  const rules = api.DEFAULT_WAR_RULES_V6, liaison = scenario.endsWith("015");
  const start = beginAssaultV241(api, scenario, liaison ? ["W3-U07", "W3-U01", "W3-U20"] : ["W3-U07", "W3-U07"]);
  let state = start.state, last = state.active;
  const commands = [], snapshots = [], events = [], shots = [];
  function issue(command, update) {
    if (!update.accepted) return false;
    const restored = api.readWarOperationsV115(JSON.stringify(update.state), rules);
    assert(restored, `reader after ${JSON.stringify(command)} at tick ${update.state.active?.tick ?? "ended"}`);
    state = restored; commands.push(command);
    if (update.assaultStep) { last = update.assaultStep.field; events.push(...(update.assaultStep.mapEventsV238 ?? []).map(event => ({ tick: last.tick, ...event }))); shots.push(...update.assaultStep.shots.map(shot => ({ tick: last.tick, ...shot }))); }
    return true;
  }
  const navigate = (id, node) => issue(["navigate", id, node], api.commandWarAssaultNavigateV238(state, id, node, rules));
  const hold = id => issue(["hold-position", id], api.commandWarAssaultOrderV236(state, id, "hold", rules));
  const work = (id, post) => issue(["post", id, post], api.commandWarAssaultPostV238(state, id, post, rules));
  const nearEnemy = id => {
    const arena = state.active.assault, actor = arena.actors.find(actor => actor.teamId === id);
    return actor && arena.actors.some(enemy => enemy.side === "rival" && enemy.hp > 0 && api.warAssaultDistanceV238(actor, enemy, arena.mapV238.layoutId) < 10 && api.warAssaultTargetableV238(arena, actor, enemy, rules));
  };
  for (let turn = 0; state.active && turn < 245; turn++) {
    for (const id of start.ids) if (!state.active.assault.launched.includes(id)) issue(["deploy", id], api.deployAssaultUnitV115(state, id, rules));
    const arena = state.active.assault, field = arena.mapV238;
    if (liaison && field.objectiveDone || !liaison && field.crossingV242.openedAtElapsed !== null) issue(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
    if (state.active.assault.supportV237.retreatRequestedAtTick === null) {
      if (liaison) {
        for (const i of [0, 3]) {
          const id = start.ids[i]; if (!state.active.assault.actors.some(actor => actor.teamId === id)) continue;
          if (nearEnemy(id)) { hold(id); issue(["special", id], api.issueWarAssaultSpecialV117(state, id, rules)); }
          else navigate(id, i ? "rear" : "guard");
        }
        const scout = start.ids[1], artisan = start.ids[2], saved = id => state.active.assault.mapV238.posts.find(post => post.id === id).done;
        if (state.active.assault.actors.some(actor => actor.teamId === scout) && !state.active.assault.mapV238.work[scout]) {
          const post = !saved("contact-guet") ? "contact-guet" : "receive-link", node = post === "contact-guet" ? "garrison" : "receiver";
          if (!work(scout, post)) navigate(scout, node);
        }
        if (state.active.assault.actors.some(actor => actor.teamId === artisan) && !state.active.assault.mapV238.work[artisan]) {
          const post = !saved("clear-frost") ? "clear-frost" : "restore-link", node = post === "clear-frost" ? "west-bank" : "guet";
          if (!saved(post)) { if (!work(artisan, post)) navigate(artisan, node); } else navigate(artisan, "approach");
        }
      } else {
        const window = field.crossingV242;
        for (const id of start.ids) {
          if (!state.active.assault.actors.some(actor => actor.teamId === id) || state.active.assault.mapV238.work[id]) continue;
          if (nearEnemy(id)) { hold(id); issue(["special", id], api.issueWarAssaultSpecialV117(state, id, rules)); }
          else if (!window.musteredTeamIds.includes(id)) navigate(id, "survivors");
          else if (id === start.ids[0] && window.musteredTeamIds.length === start.ids.length) { if (!work(id, "open-window")) navigate(id, "filters"); }
          else navigate(id, "survivors");
        }
      }
    }
    if (turn % 15 === 0) snapshots.push(structuredClone(state));
    if (debug && turn % 10 === 0) console.log(JSON.stringify({ turn, field: state.active.assault.mapV238, actors: state.active.assault.actors.map(actor => ({ id: actor.id, x: actor.x, hp: actor.hp, position: actor.assaultPositionV238 })) }));
    last = state.active; issue(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null, JSON.stringify({ tick: last.tick, field: last.assault.mapV238 }));
  if (debug) console.log(JSON.stringify({ report: state.reports.at(-1), last: last.assault.mapV238, people: last.assault.actors }));
  assert.equal(state.reports.at(-1).outcome, "victory", JSON.stringify({ scenario, report: state.reports.at(-1), last: last.assault.mapV238 }));
  const recipe = { schema: "yautja-assault-recipe-v115", initial: start.initial, startedAt: 0, targetId: start.target, teamIds: start.ids, commands, finish: false, assaultScenarioId: scenario };
  const replay = recordAssaultReplayV115(api, recipe); assert(verifyAssaultReplayV115(api, replay));
  assert.equal(state.teams.length, start.initial.teams.length, "local people are never recruited");
  return { scenario, fixture: "Initial roster selected from unchanged source V6 roles; all subsequent positions, health, AP, source waves, local combat and objectives follow public commands only.",
    exchanges: commands.filter(command => command[0] === "tick").length, acceptedCommands: commands.length, commands, events, shots,
    finalField: last.assault.mapV238, report: state.reports.at(-1), replayVerified: true, state, initial: start.initial, snapshots };
}
export function runCrossingRecoveryV242(api) {
  const rules = api.DEFAULT_WAR_RULES_V6, successful = runAssaultV242(api, "CW120-A-OR-009");
  const initial = structuredClone(successful.initial);
  initial.teams.push(api.createWarTeamV6("W3-U20", "v242-rescue-artisan", rules));
  const ids = initial.teams.slice(0, 2).map(team => team.id), target = successful.report.targetId;
  let state = api.beginWarOperationV115(initial, "assault", target, ids, rules, 0, "recon", null, undefined, "CW120-A-OR-009").state;
  const commands = [], rescueCommands = []; let recording = commands;
  const apply = (command, update) => {
    if (!update.accepted) return false;
    state = api.readWarOperationsV115(JSON.stringify(update.state), rules); assert(state, `recovery reader after ${JSON.stringify(command)}`); recording.push(command); return true;
  };
  // Reuse the public route until the one opening, then deliberately keep the
  // already deployed formations on the far side. This is a real missed window.
  for (const command of successful.commands) {
    if (command[0] === "retreat") break;
    const [kind, id, value] = command;
    const update = kind === "tick" ? api.stepAssaultV115(state, rules) : kind === "deploy" ? api.deployAssaultUnitV115(state, id, rules)
      : kind === "navigate" ? api.commandWarAssaultNavigateV238(state, id, value, rules) : kind === "post" ? api.commandWarAssaultPostV238(state, id, value, rules)
        : kind === "hold-position" ? api.commandWarAssaultOrderV236(state, id, "hold", rules) : api.issueWarAssaultSpecialV117(state, id, rules);
    assert(apply(command, update), update.message);
  }
  for (const id of ids) apply(["hold-position", id], api.commandWarAssaultOrderV236(state, id, "hold", rules));
  while (state.active) apply(["tick"], api.stepAssaultV115(state, rules));
  assert.equal(state.reports.at(-1).outcome, "defeat");
  const savedSite = structuredClone(state.strandedAssaultSitesV238[0]), originalReport = structuredClone(state.reports[0]);
  assert.equal(savedSite.crossingV242.closedAtElapsed, savedSite.crossingV242.openedAtElapsed + 54);
  assert(verifyAssaultReplayV115(api, recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial, startedAt: 0,
    targetId: target, teamIds: ids, commands, finish: false, assaultScenarioId: "CW120-A-OR-009" })));
  const rescueInitial = structuredClone(state), artisan = "v242-rescue-artisan";
  const begun = api.beginWarOperationV115(state, "assault", target, [artisan], rules, 100, "recon", null, undefined, "CW120-A-OR-019", "CW120-A-OR-009");
  assert(begun.accepted, begun.message); state = api.readWarOperationsV115(JSON.stringify(begun.state), rules); assert(state); recording = rescueCommands;
  assert.deepEqual(state.active.assault.mapV238.crossingV242, savedSite.crossingV242);
  for (let turn = 0; state.active && turn < 245; turn++) {
    let arena = state.active.assault, field = arena.mapV238;
    if (!arena.launched.includes(artisan)) apply(["deploy", artisan], api.deployAssaultUnitV115(state, artisan, rules));
    arena = state.active.assault; field = arena.mapV238;
    const post = field.posts.find(post => post.id === "open-maintenance-exit");
    if (arena.supportV237.retreatRequestedAtTick === null) {
      if (!post.done && !field.work[artisan]) {
        if (!apply(["post", artisan, post.id], api.commandWarAssaultPostV238(state, artisan, post.id, rules)))
          apply(["navigate", artisan, "manual"], api.commandWarAssaultNavigateV238(state, artisan, "manual", rules));
      } else if (post.done) {
        const isolated = field.isolatedTeamIds[0];
        if (!isolated) apply(["retreat"], api.requestWarAssaultRetreatV237(state, rules));
        else if (!apply(["rendezvous", artisan, isolated], api.commandWarAssaultRendezvousV238(state, artisan, isolated, rules))) {
          const person = arena.actors.find(actor => actor.teamId === isolated), map = api.warAssaultLayoutV238(field.layoutId), point = api.warAssaultActorPointV238(person, map.id);
          const node = [...map.nodes].sort((a, b) => Math.hypot(a.x - point.x, a.height - point.height) - Math.hypot(b.x - point.x, b.height - point.height))[0];
          apply(["navigate", artisan, node.id], api.commandWarAssaultNavigateV238(state, artisan, node.id, rules));
        }
        // Clear an already joined survivor from the operator's next junction.
        for (const id of field.recoveredTeamIds) if (state.active.assault.supportV237.retreatRequestedAtTick === null) apply(["navigate", id, "guard"], api.commandWarAssaultNavigateV238(state, id, "guard", rules));
      }
    }
    apply(["tick"], api.stepAssaultV115(state, rules));
  }
  assert.equal(state.active, null); assert.equal(state.reports.at(-1).outcome, "victory", JSON.stringify(state.reports.at(-1)));
  assert.deepEqual(state.reports[0], originalReport); assert.equal(state.strandedFormationsV238.length, 0); assert.equal(state.strandedAssaultSitesV238.length, 0);
  assert(verifyAssaultReplayV115(api, recordAssaultReplayV115(api, { schema: "yautja-assault-recipe-v115", initial: rescueInitial, startedAt: 100,
    targetId: target, teamIds: [artisan], commands: rescueCommands, finish: false, assaultScenarioId: "CW120-A-OR-019", recoveryLayoutId: "CW120-A-OR-009" })));
  return { fixture: "Initial roster only; actual regrouping and opening, deliberate wait through the deadline, then a different existing artisan physically opens maintenance and contacts the same two survivors.",
    firstExchanges: commands.filter(c => c[0] === "tick").length, rescueExchanges: rescueCommands.filter(c => c[0] === "tick").length,
    commands, rescueCommands, savedSite, originalReport, reports: state.reports, replaysVerified: true };
}
async function main() {
  const api = await loadAssaultV242(), debug = process.argv.includes("--debug");
  const results = ["CW120-A-OR-015", "CW120-A-OR-009"].map(id => runAssaultV242(api, id, debug));
  const recovery = runCrossingRecoveryV242(api);
  const folder = resolve("docs/qa/clan-war-assault-v242"); await mkdir(folder, { recursive: true });
  await writeFile(resolve(folder, "native-routes.json"), JSON.stringify({ version: 242, routes: results.map(route => Object.fromEntries(Object.entries(route).filter(([key]) => !["state", "initial", "snapshots"].includes(key)))), recovery }, null, 2) + "\n");
  console.log(JSON.stringify(results.map(route => ({ scenario: route.scenario, exchanges: route.exchanges, acceptedCommands: route.acceptedCommands, replayVerified: route.replayVerified }))));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
