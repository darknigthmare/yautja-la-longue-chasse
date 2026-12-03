import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { canPitPersonalFighterEnterModeV147, pitFightersRequiringPacksV147, PIT_PERSONAL_FIGHTER_BASE_V147 } from "../app/game/systems/pitPersonalFighterV147.ts";

const source = await readFile(new URL("../app/game/PitCanvas.tsx", import.meta.url), "utf8");
const tree = ts.createSourceFile("PitCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function initializer(name) {
  let expression;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === name) expression = node.initializer;
    ts.forEachChild(node, visit);
  };
  visit(tree); assert.ok(expression, `Missing initializer ${name}`);
  return expression;
}
function callback(name, environment) {
  const value = initializer(name);
  const expression = ts.isCallExpression(value) ? value.arguments[0] : value;
  const js = ts.transpileModule(`const callback = ${expression.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  return runInNewContext(`(() => { ${js}; return callback; })()`, {
    pitFightersRequiringPacksV147, PIT_PERSONAL_FIGHTER_BASE_V147,
    canPitPersonalFighterEnterModeV147, personalLiveV147: false, ...environment,
  });
}
const untouched = () => assert.fail("Missing content must not create combat or mutate saved progression");
const state = { fighters: [{ definitionId: "jungle-hunter" }, { definitionId: "city-hunter" }], arenaId: "arena-dlc-jungle-hunter-01", rules: { mode: "training" } };

test("the central match entry checks both fighters and the linked sectors before creating combat", async () => {
  const checks = [];
  const launch = callback("launchLiveMatch", {
    stageJourneyEnabled: true, getPitStageJourneyForArena: () => ({ id: "dlc-pit-jungle-hunter-passage-v1" }),
    pitStageJourneyArtIds: () => ["arena-dlc-jungle-hunter-01", "arena-dlc-jungle-hunter-02"],
    requirePitDlcContent: async (...args) => { checks.push(args); return false; }, createPitCombatState: untouched,
    setReplayNotice: untouched, setAriaAnnouncement: untouched,
  });
  await launch("jungle-hunter", "city-hunter", "arena-dlc-jungle-hunter-01", "cpu");
  assert.deepEqual(JSON.parse(JSON.stringify(checks)), [[["jungle-hunter", "city-hunter"], ["arena-dlc-jungle-hunter-01", "arena-dlc-jungle-hunter-02"]]]);
});

test("only the live campaign avatar can borrow the underlying fighter without its pack", async () => {
  const checks = [];
  const launch = callback("launchLiveMatch", {
    stageJourneyEnabled: false, pitStageJourneyArtIds: id => [id],
    requirePitDlcContent: async (fighters, stages) => { checks.push([[...fighters], [...stages]]); return false; },
  });
  for (const [mode, options] of [["cpu", { campaignAvatar: true }], ["cpu", {}], ["arcade", { campaignAvatar: true }]]) {
    await launch("jungle-hunter", "tracker", "the-pit", mode, undefined, undefined, options);
  }
  assert.deepEqual(checks, [
    [["tracker"], ["the-pit"]],
    [["jungle-hunter", "tracker"], ["the-pit"]],
    [["jungle-hunter", "tracker"], ["the-pit"]],
  ]);
});

test("saved replay and rematch stay untouched when a required pack has been removed", async () => {
  const replay = { fighters: ["jungle-hunter", "city-hunter"], arenaId: state.arenaId, rules: state.rules };
  const replayLaunch = callback("startReplay", {
    normalizePitReplay: value => value, pitStageJourneyArtIds: arena => [arena],
    requirePitDlcContent: async () => false, createPitReplayReader: untouched,
    createPitCombatState: untouched, setReplayNotice: untouched, setAriaAnnouncement: untouched,
  });
  const serialized = JSON.stringify(replay);
  await replayLaunch(replay);
  assert.equal(JSON.stringify(replay), serialized);
  const rematch = callback("startRematch", { narrativeEncounter: null, combatRef: { current: state }, pitStageJourneyArtIds: arena => [arena], requirePitDlcContent: async () => false, rematchPitCombat: untouched });
  await rematch();
});

test("a lesson validates its actual replacement dummy before altering the free training session", async () => {
  const checks = [];
  const freeTraining = { ...state, fighters: [{ definitionId: "wolf" }, { definitionId: "berserker" }] };
  const prepared = { state: { ...state, fighters: [{ definitionId: "wolf" }, { definitionId: "jungle-hunter" }] } };
  const launch = callback("startTrainingLesson", {
    combatRef: { current: freeTraining }, matchResultIdRef: { current: "match-1" },
    getPitTrainingLessonAvailability: () => ({ available: true }), preparePitTrainingBriefing: () => prepared,
    requirePitDlcContent: async (...args) => { checks.push(args); return false; }, clearTrainingActivity: untouched,
  });
  await launch("guard-low");
  assert.deepEqual(JSON.parse(JSON.stringify(checks)), [[["wolf", "jungle-hunter"], [state.arenaId]]]);
  assert.equal(freeTraining.fighters[1].definitionId, "berserker");
});

test("Circuit checks missing fighters before selecting or persisting its next saved fight", async () => {
  const saved = { fighterId: "jungle-hunter", fightIndex: 2, appliedResults: ["kept"], selectedFightId: null };
  const before = JSON.stringify(saved);
  const launch = callback("launchCircuitSnapshot", {
    PIT_CIRCUIT_MAX_RESULTS: 512,
    PIT_CLAN_CIRCUITS: { "jungle-hunter": { fights: [null, null, { id: "fight-3", opponentId: "wolf", arenaId: "the-pit" }] } },
    requirePitDlcContent: async () => false, selectPitCircuitFight: untouched, submitRunTransition: untouched,
  });
  await launch(saved, "circuit-persist");
  assert.equal(JSON.stringify(saved), before);
});

test("Descent cannot replace a route or grant a noncombat reward while its DLC is missing", async () => {
  const saved = { fighterId: "wolf", seed: 4, phase: "active", completedFloors: 0, selectedNodeId: null };
  const node = { id: "relic-1", arenaId: state.arenaId, opponentId: null };
  const before = JSON.stringify(saved);
  const choose = callback("chooseDescentBranch", {
    createPitDescentPlan: () => ({ floors: [{ options: [node] }] }), requirePitDlcContent: async () => false,
    selectPitDescentNode: untouched, submitRunTransition: untouched,
  });
  await choose(saved, 0, "descent-replace");
  const resolve = callback("resolveDescentNonCombat", { requirePitDlcContent: async () => false, createPitResultId: untouched, applyPitDescentResolution: untouched });
  await resolve(saved, node);
  assert.equal(JSON.stringify(saved), before);
});

test("availability is refreshed before a launch and exiting cancels a pending verification", async () => {
  const epoch = { current: 0 }, pending = { current: false }, notices = [];
  let finish;
  const requireContent = callback("requirePitDlcContent", {
    dlcActionEpochRef: epoch, dlcCheckPendingRef: pending,
    pitEntriesNeedDlcScan: () => true, setDlcChecking: () => {}, refreshPitDlc: () => new Promise(resolve => { finish = resolve; }),
    getPitDlcBlockReason: () => null, setReplayNotice: value => notices.push(value), setAriaAnnouncement: value => notices.push(value),
  });
  const attempt = requireContent(["wolf"], ["the-pit"]);
  assert.equal(pending.current, true);
  epoch.current += 1;
  finish();
  assert.equal(await attempt, false);
  assert.equal(pending.current, false);
  assert.deepEqual(notices, []);
});

test("earned boss cosmetics appear on a playable fighter, use three global slots and survive temporary pack removal", async () => {
  const catalogue = JSON.parse(await readFile(new URL("../app/game/systems/pitDlcCatalogue.generated.json", import.meta.url), "utf8"));
  const fighter = catalogue.packs.find(pack => pack.fighterId === "jungle-hunter");
  const boss = catalogue.packs.find(pack => pack.fighterId === "kok-warlord");
  assert.equal(boss.role, "boss");
  const unlocked = [...fighter.rewards, ...boss.rewards];
  const installed = new Set(catalogue.packs.map(pack => pack.fighterId));
  let equipped = [...fighter.rewards];
  const environment = {
    PIT_DLC_CATALOGUE: catalogue,
    PIT_DLC_REWARD_TYPE_ORDER: ["title", "banner", "profile-frame"],
    leftId: fighter.fighterId,
    dlcProgress: { unlockedCosmeticIds: unlocked },
    isPitDlcFighterAvailable: id => installed.has(id),
    setEquippedDlcRewardIds: update => { equipped = update(equipped); },
  };
  const equip = callback("equipDlcReward", environment);
  const project = () => {
    const expression = initializer("selectedDlcPresentation");
    const js = ts.transpileModule(`const visible = ${expression.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
    return JSON.parse(JSON.stringify(runInNewContext(`(() => { ${js}; return visible; })()`, { ...environment, equippedDlcRewardIds: equipped })));
  };
  assert.equal(project().length, 3);
  for (const reward of boss.rewardDefinitions) {
    equip(reward.id);
    assert.equal(equipped.length, 3, "equipping a boss reward replaces the same global cosmetic slot");
    const visible = project();
    assert.equal(visible.filter(entry => entry.type === reward.type).length, 1);
    assert.equal(visible.find(entry => entry.type === reward.type).id, reward.id);
  }
  assert.deepEqual(project().map(reward => reward.type), ["title", "banner", "profile-frame"]);
  assert(project().every(reward => boss.rewards.includes(reward.id)));
  installed.delete(boss.fighterId);
  assert.deepEqual(project(), [], "an absent boss pack hides its presentation without clearing earned IDs");
  assert.equal(equipped.length, 3);
  installed.add(boss.fighterId);
  assert.equal(project().length, 3);
  const other = catalogue.packs.find(pack => pack.fighterId === "city-hunter");
  equip(other.rewards[0]);
  assert(project().every(reward => boss.rewards.includes(reward.id)), "locked cosmetics cannot replace an earned slot");
  equip(boss.rewards[0]);
  assert.equal(project().length, 2, "the equipped cosmetic can be unequipped");
});
