import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Real modules (Black God V162 rules, hunt custom level validator, save, missions); nothing is mocked.
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/blackGodActionV1';
export * as BG from './app/game/systems/blackGodV162';
export { validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
export { MISSION_BY_ID } from './app/game/data';
export { defaultSave } from './app/game/save';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const SEEDS = [0, 1, 7, 42, 1337, 20261206, 2147483647, 4294967295, -5, 3.7];
const OWNER = "2026-11-19T09:00:00.000Z";
const WON = "2026-11-19T10:00:00.000Z";
const DEATH = { id: m.BLACK_GOD_ACTION_DATA_V1.deathHonourEventId, label: "Défaite", value: -15, kind: "violation" };
function legend(createdAt = OWNER) {
  const save = m.defaultSave(createdAt);
  save.profile = { ...save.profile, hunterName: "Kha’ra", honor: 40_000, rankId: "elder" };
  // V214: the trial also requires the Philosopher title (Level 9).
  save.endgameV213 = { philosopher: true };
  return save;
}
/** The text trial's own winning run (same answers as tests/black-god-v162.test.mjs). */
function textWin(save) {
  let run = m.BG.startBlackGodTrialV162(save).run;
  run = m.BG.actBlackGodTrialV162(run, "blesser-les-deux");
  run = m.BG.actBlackGodTrialV162(run, "achever-reine");
  const counter = { queue: "esquiver", "sang-acide": "frapper-a-distance", cri: "tenir-la-position" };
  for (let i = 0; i < 3; i++) run = m.BG.actBlackGodTrialV162(run, counter[m.BG.blackGodCurrentAttackV162(run)]);
  run = m.BG.actBlackGodTrialV162(run, "piste-vraie");
  for (let i = 0; i < 3; i++) run = m.BG.actBlackGodTrialV162(run, "point-faible");
  return m.BG.actBlackGodTrialV162(run, "coup-final");
}

test("tuning data is valid and every text phase has an in-person stage", () => {
  assert.deepEqual(m.validateBlackGodActionDataV1(), []);
  assert.deepEqual([...m.BLACK_GOD_ACTION_DATA_V1.stages.map((stage) => stage.phase)].sort(),
    [...m.BG.BLACK_GOD_PHASES_V162.map((phase) => phase.id)].sort());
  assert.notDeepEqual(m.validateBlackGodActionDataV1({ ...m.BLACK_GOD_ACTION_DATA_V1, encounterRun: 1 }), []);
});

test("every seed builds a level the hunt runtime accepts, with roster, backdrop and texts", () => {
  for (const seed of SEEDS) {
    const trial = m.createBlackGodActionV1({ seed });
    assert.deepEqual(trial.errors, [], `seed ${seed}`);
    assert.deepEqual(m.validateHuntCustomLevelV1(trial.level, { ...trial.host, waveIds: trial.mission.enemyWaves.map((wave) => wave.id) }), []);
    assert.equal(trial.mission.id, "volcano-bad-blood");
    assert.equal(trial.mission.boss.name, "L’Ancienne déchue");
    assert.equal(trial.level.backdrop.variant, "ash-plain");
    assert.deepEqual(Object.keys(trial.level.roster.waveSpecies), trial.mission.enemyWaves.map((wave) => wave.id));
    assert.ok(trial.level.world.pits.length >= 1, "the living ground opens");
    assert.ok(trial.mission.honorRules.every((rule) => rule.bonus === 0 && rule.violationPenalty === 0));
    assert.deepEqual(trial.mission.baseRewards, { honor: 0, clanMarks: 0 });
  }
});

test("generation is deterministic: same seed same level, other attempt other seed", () => {
  const a = m.createBlackGodActionV1({ seed: 42 });
  assert.equal(m.createBlackGodActionV1({ seed: 42 }), a, "stable identity");
  assert.equal(m.blackGodActionSeedV1(OWNER, 1), m.blackGodActionSeedV1(OWNER, 1));
  assert.notEqual(m.blackGodActionSeedV1(OWNER, 1), m.blackGodActionSeedV1(OWNER, 2));
  assert.notEqual(m.blackGodActionSeedV1(OWNER, 1), m.blackGodActionSeedV1("2026-11-20T09:00:00.000Z", 1));
  const json = JSON.stringify(a.level);
  assert.equal(JSON.stringify(m.createBlackGodActionV1({ seed: 42 + 2 ** 32 }).level), json, "seeds normalise to 32 bits");
});

test("hunt result maps onto victoire, defaite or nothing", () => {
  assert.equal(m.blackGodActionOutcomeV1({ outcome: "success", honorEvents: [] }), "victoire");
  assert.equal(m.blackGodActionOutcomeV1({ outcome: "failed", honorEvents: [] }), "defaite");
  assert.equal(m.blackGodActionOutcomeV1({ outcome: "abandoned", honorEvents: [DEATH] }), "defaite");
  assert.equal(m.blackGodActionOutcomeV1({ outcome: "abandoned", honorEvents: [] }), null);
  assert.equal(m.blackGodActionOutcomeV1(null), null);
  assert.equal(m.blackGodActionOutcomeV1({ outcome: "abandoned", honorEvents: "x" }), null);
});

test("victory produces the text trial's terminal run and records the same state", () => {
  const save = legend();
  const run = m.blackGodActionRunV1(save, "victoire");
  assert.equal(run.phase, "victoire");
  assert.equal(run.wounds, 0);
  assert.deepEqual(Object.keys(run).sort(), Object.keys(textWin(save)).sort(), "same run shape as the text trial");
  const fromAction = m.BG.recordBlackGodTrialV162(save, run, WON);
  const fromText = m.BG.recordBlackGodTrialV162(save, textWin(save), WON);
  assert.equal(fromAction.ok, true, fromAction.reason);
  assert.deepEqual(fromAction, fromText, "identical register change and message");
});

test("defeat records one lost attempt, exactly like the text retreat", () => {
  const save = legend();
  const run = m.blackGodActionRunV1(save, "defaite");
  assert.equal(run.phase, "defaite");
  assert.equal(run.wounds, m.BG.BLACK_GOD_MAX_WOUNDS_V162);
  const change = m.BG.recordBlackGodTrialV162(save, run, WON);
  assert.equal(change.ok, true, change.reason);
  assert.deepEqual(change.state, { version: 1, ownerCreatedAt: OWNER, failedAttempts: 1, victoryAt: null, sacrifice: null });
  const second = { ...save, blackGodV162: change.state };
  const again = m.blackGodActionRunV1(second, "victoire");
  assert.equal(again.attempt, 2, "the next attempt number follows the register");
  assert.equal(m.BG.recordBlackGodTrialV162(second, again, WON).state.victoryAt, WON);
});

test("leaving alive or a closed trial writes nothing", () => {
  const save = legend();
  assert.equal(m.blackGodActionRunV1(save, null), null);
  const locked = m.defaultSave(OWNER);
  assert.equal(m.blackGodActionRunV1(locked, "victoire"), null, "access gate of the text trial applies");
  const won = { ...save, blackGodV162: m.BG.recordBlackGodTrialV162(save, textWin(save), WON).state };
  assert.equal(m.blackGodActionRunV1(won, "victoire"), null, "already won");
});
