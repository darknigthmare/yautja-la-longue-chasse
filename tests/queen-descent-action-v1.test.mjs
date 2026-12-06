import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/queenDescentActionV1';
export * as D from './app/game/systems/queenDescent';
export * as Q from './app/game/systems/queenHuntV163';
export { validateHuntCustomLevelV1, huntCustomLevelFingerprintV1 } from './app/game/systems/huntCustomLevelV1';
export { enemyV7ForId, enemyV7ForWave, isEnemyV7RosterEncounter } from './app/game/enemyRosterV7';
export { MISSION_BY_ID } from './app/game/data';
export { defaultSave, normalizeSave, parseSaveImport, exportSave } from './app/game/save';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

/** Fixed seeds: small, large, negative, fractional and the 32-bit edges. */
const SEEDS = [0, 1, 2, 7, 42, 1337, 65535, 20261205, 2147483647, 4294967295, -5, 3.7];
const DATA = m.QUEEN_DESCENT_ACTION_DATA_V1;
const MAX = m.QUEEN_DESCENT_ACTION_MAX_CLEARED_V1;
const OWNER = "2026-11-20T08:00:00.000Z";
const SHIP = { personalShipAvailable: true };
const HOST = m.MISSION_BY_ID[DATA.hostMissionId];
/** Host objective ids in palier order (scan, hunt, boss). */
const PALIER_IDS = DATA.paliers.map((palier) => HOST.objectives.find((objective) => objective.kind === palier.objectiveKind).id);
const DEATH = { id: DATA.deathHonourEventId, label: "Défaite", value: -15, kind: "violation" };
const result = (outcome, done = 0, honorEvents = []) => ({ outcome, completedObjectiveIds: PALIER_IDS.slice(0, done), honorEvents });

function eliteSave() {
  const save = m.defaultSave(OWNER);
  delete save.prologue;
  save.profile = { ...save.profile, rankId: "elite", honor: 5000 };
  return save;
}

/** The button version, played by hand with the policy of tests/queen-hunt-v163.test.mjs (strike at the opening, else guard). */
function playButtons(start, cleared, ending) {
  let state = start;
  const act = (action) => {
    const update = m.D.advanceQueenDescent(state, action, state.revision);
    assert.equal(update.changed, true, `${action}: ${update.message}`);
    state = update.state;
  };
  const clearFloor = () => {
    for (let turn = 0; turn < 40 && state.run.enemyHealth; turn += 1) {
      act(state.run.lane === m.D.queenDescentDanger(state.run.floor, state.run.turn).opening ? "strike" : "guard");
    }
    assert.equal(state.run.enemyHealth, 0);
  };
  act("enter");
  for (let floor = 1; floor <= cleared; floor += 1) { clearFloor(); if (floor < cleared) act("advance"); }
  if (ending === "extracted") { act("extract"); return state; }
  if (cleared > 0) act("advance");
  // Stand unguarded in the threatened passage until the emergency return.
  for (let turn = 0; turn < 200 && state.run; turn += 1) {
    const { lane, floor, turn: encounterTurn } = state.run;
    const threat = m.D.queenDescentDanger(floor, encounterTurn).threat;
    const move = ["left", "right"].find((action) => threat.includes(lane + (action === "left" ? -1 : 1)))
      ?? (lane === 0 ? "right" : "left");
    act(move);
  }
  assert.equal(state.run, null);
  return state;
}
const withoutRevision = (state) => Object.fromEntries(Object.entries(state).filter(([key]) => key !== "revision"));

test("the tuning file is valid and rejects broken copies", () => {
  assert.deepEqual(m.validateQueenDescentActionDataV1(), []);
  const broken = structuredClone(DATA);
  broken.encounterRun = 3;
  broken.waves[0].count = 0;
  broken.waves[1].archetype = "colonial-marine";
  broken.paliers[1].objectiveKind = "recover";
  broken.segments.passage.variants[0].hazards[0].width = 400;
  broken.layout.tail = "nowhere";
  const errors = m.validateQueenDescentActionDataV1(broken);
  for (const pattern of [/encounterRun/, /invalid numbers/, /not a hive creature/, /objective the host lacks/, /at most 130 wide/, /unknown segment nowhere/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
  assert.ok(m.validateQueenDescentActionDataV1(null).length > 0);
});

test("every seed yields a level the hunt runtime accepts, on its first layout", () => {
  for (const seed of SEEDS) {
    const descent = m.createQueenDescentActionV1({ seed });
    assert.deepEqual(descent.errors, [], `seed ${seed}`);
    assert.deepEqual(m.validateHuntCustomLevelV1(descent.level, descent.host), [], `seed ${seed}`);
    assert.ok(!/-r\d+$/.test(descent.level.id), `seed ${seed}: no retry`);
    assert.equal(descent.level.backdrop, undefined, `seed ${seed}: the host's own ice backdrop is used`);
    assert.equal(descent.level.world.missionId, descent.mission.id);
    assert.equal(descent.mission.id, DATA.hostMissionId);
  }
});

test("levels respect the authored hive rules", () => {
  for (const seed of SEEDS) {
    const descent = m.createQueenDescentActionV1({ seed });
    const { world, id } = descent.level;
    const label = `seed ${seed}`;
    assert.equal(world.minY, undefined, label);
    assert.ok(world.platforms.every((platform) => platform.collision === "one-way"), `${label}: nothing walls the gallery`);
    assert.ok(world.hazards.every((hazard) => hazard.cycle && hazard.cycle.activeSeconds < hazard.cycle.periodSeconds),
      `${label}: every hazard is cyclic, so each passage reopens`);
    for (const climbable of world.climbables) {
      assert.equal(climbable.y + climbable.height, 624, `${label}: ${climbable.id} reaches the floor`);
      assert.ok(world.platforms.some((platform) => platform.y === climbable.y &&
        climbable.dismounts[0].x >= platform.x && climbable.dismounts[0].x <= platform.x + platform.width),
      `${label}: ${climbable.id} dismounts on a ledge`);
    }
    assert.ok(world.surfaces.length >= 1 && world.surfaces[0].x === 0 && world.surfaces[0].width === world.width, label);
    assert.ok(world.extraction.x > world.bossArena.x + world.bossArena.width, `${label}: the lift cable lies past the lair`);
    const kinds = descent.briefing.chambers.map((chamber) => chamber.kind);
    assert.equal(kinds[0], DATA.layout.head, label);
    assert.equal(kinds.at(-1), DATA.layout.tail, label);
    assert.ok(DATA.layout.arenas.includes(kinds.at(-2)), label);
    for (const guaranteed of DATA.layout.guaranteed) assert.ok(kinds.includes(guaranteed), `${label}: ${guaranteed} present`);
    assert.equal(descent.briefing.chambers.reduce((total, chamber) => total + chamber.width, 0), world.width, label);
    // Three passages (floor, ledge, vault): where the three hazards share a column, at most one is active at any time.
    const columns = Map.groupBy(world.hazards, (hazard) => hazard.x);
    let tripleColumns = 0;
    for (const column of columns.values()) {
      if (column.length < 3) continue;
      tripleColumns += 1;
      assert.equal(new Set(column.map((hazard) => hazard.y)).size, 3, `${label}: one hazard per passage`);
      for (let t = 0; t < column[0].cycle.periodSeconds; t += 0.25) {
        const active = column.filter(({ cycle }) =>
          (((t + cycle.phaseSeconds) % cycle.periodSeconds) + cycle.periodSeconds) % cycle.periodSeconds < cycle.activeSeconds);
        assert.ok(active.length <= 1, `${label}: two passages threatened at t=${t}`);
      }
    }
    assert.ok(tripleColumns >= 2, `${label}: at least two three-passage crossings`);
    // The lair's pillars carry the id prefix the ice host's charge mechanic looks for.
    const pillars = world.covers.filter((cover) => cover.id.startsWith(DATA.world.pillar.idPrefix));
    assert.ok(pillars.length >= 2, label);
    assert.ok(pillars.every((pillar) => pillar.x >= world.bossArena.x && pillar.x + pillar.width <= world.bossArena.x + world.bossArena.width), label);
    assert.ok([...world.platforms, ...world.climbables, ...world.hazards, ...world.trapSockets].every((feature) => feature.id.startsWith(`${id}-`)), label);
  }
});

test("the same seed is deterministic and returns the same level identity", () => {
  const first = m.createQueenDescentActionV1({ seed: 42 });
  assert.equal(m.createQueenDescentActionV1({ seed: 42 }).level, first.level, "cached identity");
  assert.equal(m.createQueenDescentActionV1({ seed: 42.9 }).level, first.level, "seed is floored");
  for (let seed = 1000; seed < 1040; seed += 1) m.createQueenDescentActionV1({ seed });
  const rebuilt = m.createQueenDescentActionV1({ seed: 42 });
  assert.notEqual(rebuilt.level, first.level, "the cache was evicted");
  assert.deepEqual(rebuilt.level, first.level);
  assert.deepEqual(rebuilt.mission, first.mission);
  assert.deepEqual(rebuilt.briefing, first.briefing);
  assert.equal(m.huntCustomLevelFingerprintV1(rebuilt.level), m.huntCustomLevelFingerprintV1(first.level));
  assert.equal(m.queenDescentActionSeedV1(OWNER, 7), m.queenDescentActionSeedV1(OWNER, 7));
  assert.notEqual(m.queenDescentActionSeedV1(OWNER, 7), m.queenDescentActionSeedV1(OWNER, 8), "each archived run changes the hive");
});

test("different seeds give different hives", () => {
  const fingerprints = new Set(), layouts = new Set();
  for (const seed of SEEDS.slice(0, 10)) {
    const descent = m.createQueenDescentActionV1({ seed });
    fingerprints.add(m.huntCustomLevelFingerprintV1(descent.level));
    layouts.add(JSON.stringify(descent.level.world.platforms.map((platform) => [platform.x, platform.y, platform.width])));
  }
  assert.equal(fingerprints.size, 10);
  assert.ok(layouts.size >= 4, `only ${layouts.size} distinct ledge layouts over 10 seeds`);
});

test("the host mission keeps its identity and fields only the hive creatures the Queen Hunt already names", () => {
  const { mission, briefing, encounterRun } = m.createQueenDescentActionV1({ seed: 5 });
  assert.equal(mission.id, m.Q.QUEEN_HUNT_SUPPORT_MISSION_V163, "same host as the Queen Hunt contracts");
  assert.deepEqual(mission.objectives.map((objective) => [objective.id, objective.kind, objective.required, objective.targetCount]),
    HOST.objectives.map((objective) => [objective.id, objective.kind, objective.required, objective.targetCount]));
  assert.deepEqual(mission.boss, HOST.boss, "the host's boss is fielded under its own name: no queen is claimed");
  assert.equal(mission.targetName, HOST.targetName);
  assert.deepEqual(mission.baseRewards, { honor: 0, clanMarks: 0 });
  assert.deepEqual(mission.codexUnlockIds, []);
  assert.ok(mission.objectives.every((objective) => objective.honorBonus === 0));
  assert.ok(mission.honorRules.every((rule) => rule.bonus === 0 && rule.violationPenalty === 0), "the Descent writes no honour");
  assert.ok(m.isEnemyV7RosterEncounter(mission.id, encounterRun), "the host planet's ecology deck is not dealt");
  for (const wave of mission.enemyWaves) {
    assert.ok(m.Q.QUEEN_HUNT_SUPPORT_XENO_IDS_V163.includes(wave.archetype), `${wave.id}: ${wave.archetype}`);
    assert.equal(m.enemyV7ForId(wave.archetype).missionId, mission.id, `${wave.id}: an existing roster entry of the host`);
    assert.equal(m.enemyV7ForWave(wave.id, 0), null, `${wave.id}: no roster wave overrides the archetype`);
    if (wave.trigger === "objective") assert.ok(mission.objectives.some((objective) => objective.id === wave.triggerId));
  }
  assert.equal(briefing.paliers.length, MAX);
  assert.deepEqual(briefing.paliers.map((palier) => palier.objectiveId), PALIER_IDS);
  const texts = [mission.title, mission.briefing, mission.debrief.success, briefing.queenNote,
    ...mission.objectives.flatMap((objective) => [objective.label, objective.description])];
  assert.ok(texts.every((text) => typeof text === "string" && text.trim() && !/[{}]/.test(text)), "no unfilled placeholder");
  assert.ok(!/reine/i.test(mission.objectives.map((objective) => objective.label).join(" ")), "no objective promises a queen");
  assert.ok(MAX < m.D.QUEEN_DESCENT_QUEEN_INTERVAL, "the on-foot descent stops above the queen's floor");
});

test("the hunt result maps to the button version's receipt: depth is the unbroken run of secured paliers", () => {
  assert.deepEqual(m.queenDescentActionOutcomeV1(result("success", 3)), { outcome: "extracted", cleared: 3 });
  assert.deepEqual(m.queenDescentActionOutcomeV1(result("abandoned", 0)), { outcome: "extracted", cleared: 0 });
  assert.deepEqual(m.queenDescentActionOutcomeV1(result("abandoned", 2)), { outcome: "extracted", cleared: 2 });
  assert.deepEqual(m.queenDescentActionOutcomeV1(result("failed", 1)), { outcome: "lost", cleared: 1 });
  assert.deepEqual(m.queenDescentActionOutcomeV1(result("failed", 3)), { outcome: "lost", cleared: 3 });
  // Abandoning from the death screen is not a free climb: the runtime's death event makes it an emergency return.
  assert.deepEqual(m.queenDescentActionOutcomeV1(result("abandoned", 2, [DEATH])), { outcome: "lost", cleared: 2 });
  // The extraction objective is the climb itself, not a palier; a gap stops the count.
  const extractId = HOST.objectives.find((objective) => objective.kind === "extract").id;
  assert.deepEqual(m.queenDescentActionOutcomeV1({ outcome: "success", completedObjectiveIds: [...PALIER_IDS, extractId], honorEvents: [] }),
    { outcome: "extracted", cleared: 3 });
  assert.deepEqual(m.queenDescentActionOutcomeV1({ outcome: "abandoned", completedObjectiveIds: [PALIER_IDS[0], PALIER_IDS[2]], honorEvents: [] }),
    { outcome: "extracted", cleared: 1 });
  for (const malformed of [null, undefined, {}, { outcome: "success" }, { outcome: "?", completedObjectiveIds: "x" }]) {
    const mapped = m.queenDescentActionOutcomeV1(malformed);
    assert.equal(mapped.cleared, 0);
    assert.equal(mapped.outcome, malformed?.outcome === "success" ? "extracted" : "lost");
  }
});

test("applying a receipt yields exactly the state the buttons produce, for every depth and both endings", () => {
  const seasoned = playButtons(playButtons(m.D.emptyQueenDescent(), 5, "extracted"), 1, "lost");
  for (const [name, start] of [["fresh", m.D.emptyQueenDescent()], ["seasoned", seasoned]]) {
    for (const outcome of ["extracted", "lost"]) for (let cleared = 0; cleared <= MAX; cleared += 1) {
      const label = `${name}/${outcome}/${cleared}`;
      const applied = m.applyQueenDescentActionV1(start, { outcome, cleared });
      assert.equal(applied.changed, true, `${label}: ${applied.message}`);
      const buttons = playButtons(start, cleared, outcome);
      assert.deepEqual(withoutRevision(applied.state), withoutRevision(buttons), label);
      assert.deepEqual(applied.state.last, { outcome, cleared }, label);
      assert.equal(applied.state.run, null, label);
      assert.ok(applied.state.revision > start.revision, label);
      assert.deepEqual(m.D.parseQueenDescent(applied.state), applied.state, `${label}: the save parser accepts it unchanged`);
      // The command script is the proof: replaying it through the untouched reducer gives the same state.
      let replay = start;
      for (const action of m.queenDescentActionScriptV1(start, { outcome, cleared })) {
        const step = m.D.advanceQueenDescent(replay, action, replay.revision);
        assert.equal(step.changed, true, `${label}: ${action} refused`);
        replay = step.state;
      }
      assert.deepEqual(replay, applied.state, label);
    }
  }
  const extracted = m.applyQueenDescentActionV1(m.D.emptyQueenDescent(), { outcome: "extracted", cleared: 3 }).state;
  assert.deepEqual(withoutRevision(extracted), { run: null, bestExtracted: 3, chitine: 3, fragments: 0, last: { outcome: "extracted", cleared: 3 } });
  const lost = m.applyQueenDescentActionV1(extracted, { outcome: "lost", cleared: 2 }).state;
  assert.deepEqual(withoutRevision(lost), { run: null, bestExtracted: 3, chitine: 3, fragments: 0, last: { outcome: "lost", cleared: 2 } });
});

test("a receipt is refused, and nothing changes, when the buttons would refuse it", () => {
  const running = m.D.advanceQueenDescent(m.D.emptyQueenDescent(), "enter", 0).state;
  const refused = m.applyQueenDescentActionV1(running, { outcome: "extracted", cleared: 2 });
  assert.equal(refused.changed, false);
  assert.equal(refused.state, running, "a button descent in progress is never overwritten");
  for (const bad of [{ outcome: "extracted", cleared: MAX + 1 }, { outcome: "extracted", cleared: -1 }, { outcome: "extracted", cleared: 1.5 },
    { outcome: "won", cleared: 1 }, null]) {
    const update = m.applyQueenDescentActionV1(m.D.emptyQueenDescent(), bad);
    assert.equal(update.changed, false, JSON.stringify(bad));
    assert.deepEqual(update.state, m.D.emptyQueenDescent());
  }
});

test("settling through the Queen Hunt register keeps its gates and the save round-trips with no schema change", () => {
  const save = eliteSave();
  const at = "2026-11-20T09:00:00.000Z";
  const settled = m.settleQueenDescentActionV1(null, save, SHIP, { outcome: "extracted", cleared: 3 });
  assert.equal(settled.accepted, true, settled.message);
  assert.equal(settled.changed, true);
  assert.deepEqual(settled.state.descent.last, { outcome: "extracted", cleared: 3 });
  assert.equal(settled.state.firstQueenResolved.value, "non_resolu", "the Descent never writes the first-queen milestone");
  assert.deepEqual(settled.state.results, []);
  assert.deepEqual(Object.keys(settled.state).sort(), Object.keys({ ...m.Q.emptyQueenHuntV163(OWNER), descent: 1 }).sort(), "no new field");
  const next = { ...save, queenHuntV163: settled.state };
  assert.deepEqual(m.normalizeSave(next).queenHuntV163, settled.state);
  const imported = m.parseSaveImport(m.exportSave(next));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.queenHuntV163, settled.state);
  assert.deepEqual(m.normalizeSave(next).inventory, m.normalizeSave(save).inventory, "inventory untouched");
  // The button version continues from the settled state.
  const entered = m.Q.playQueenDescentV163(settled.state, save, SHIP, "enter", settled.state.descent.revision);
  assert.equal(entered.changed, true);
  // Gates: no ship, an active contract, a button descent in progress.
  assert.equal(m.settleQueenDescentActionV1(null, save, { personalShipAvailable: false }, { outcome: "extracted", cleared: 1 }).changed, false);
  const contractSave = { ...save, missionProgress: { ...save.missionProgress,
    "ice-cryostalker": { ...save.missionProgress["ice-cryostalker"], status: "available" } } };
  const contract = m.Q.takeQueenHuntContractV163(null, contractSave, SHIP, "queen-hunt-petite", at);
  assert.equal(contract.accepted, true);
  const blocked = m.settleQueenDescentActionV1(contract.state, contractSave, SHIP, { outcome: "extracted", cleared: 1 });
  assert.equal(blocked.changed, false);
  assert.equal(blocked.state, contract.state);
  const inProgress = m.settleQueenDescentActionV1(entered.state, save, SHIP, { outcome: "lost", cleared: 1 });
  assert.equal(inProgress.changed, false);
  assert.equal(inProgress.state, entered.state);
  assert.equal(m.queenDescentActionAvailableV1(entered.state.descent), false);
  assert.equal(m.queenDescentActionAvailableV1(settled.state.descent), true);
  assert.equal(m.queenDescentActionAvailableV1(undefined), true);
});
