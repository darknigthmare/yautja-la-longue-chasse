// Hive contracts played in the hunt runtime: generation, rooted queen, one settlement, old saves.
import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const S = source.load("app/game/save.ts");
const Q = source.load("app/game/systems/queenHuntV163.ts");
const C = source.load("app/game/systems/queenContractV1.ts");
const R = source.load("app/game/systems/huntRootedBossV1.ts");
const L = source.load("app/game/systems/huntCustomLevelV1.ts");
const H = source.load("app/game/systems/honorSourcesV169.ts");
const D = source.load("app/game/systems/harvestInventoryV112.ts");
const { enemyV7ForId } = source.load("app/game/enemyRosterV7.ts");
const { ecologyV8EnemyForId } = source.load("app/game/ecologyV8.ts");

const SIZES = ["petite", "moyenne", "grande"];
const OWNER = "2026-12-20T08:00:00.000Z", TAKEN = "2026-12-20T09:00:00.000Z", DONE = "2026-12-20T09:20:00.000Z";
const SEEDS = [0, 1, 7, 42, 1337, 20261223, 4294967295];

const storage = () => { const values = new Map(); return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)),
  removeItem: (k) => values.delete(k), clear: () => values.clear(), key: (i) => [...values.keys()][i] ?? null, get length() { return values.size; } }; };
/** Elite campaign with the contract of `size` taken, as an older version of the game wrote it. */
function campaign(size = "petite") {
  const save = S.defaultSave(OWNER);
  delete save.prologue;
  save.profile = { ...save.profile, rankId: "elite", honor: 5000 };
  save.queenHuntV163 = { version: 1, ownerCreatedAt: OWNER, results: [], firstQueenResolved: { value: "non_resolu", eventId: null, zoneId: null, at: null },
    activeContract: { contractId: `queen-hunt-${size}`, missionId: "ice-cryostalker", encounterRun: 4, takenAt: TAKEN } };
  return S.normalizeSave(save);
}
const hunted = (over = {}) => ({ outcome: "success", completedObjectiveIds: ["defeat-cryostalker", "extract-ice-trophy"], honorEvents: [], score: 12,
  difficultyId: "hunter", completedAt: DONE, trophyClaims: [{ id: "claim", definitionId: "trophy-hive-queen", targetName: "x", targetKind: "beast",
    partId: "skull-and-spine", condition: "intact", quality: "elite" }], ...over });
const report = (save, over) => C.queenContractReportV1(save.queenHuntV163.activeContract, hunted(over));

test("three sizes: valid, deterministic, and the queen can always be reached on foot", () => {
  for (const size of SIZES) for (const seed of SEEDS) {
    const hive = C.createQueenContractV1(size, seed), { level } = hive;
    assert.deepEqual(hive.errors, [], `${size} ${seed}`);
    assert.deepEqual(L.validateHuntCustomLevelV1(level, hive.host), []);
    assert.deepEqual(C.createQueenContractV1(size, seed), hive, "same seed, same hive");
    const { world, rootedBoss: queen } = level;
    assert.ok(world.spawn.x < world.bossArena.x && world.extraction.x > queen.x + queen.width, "in on the left, out behind her");
    // The floor is one open corridor: nothing solid stands on it, and her body can be touched before she holds the way.
    assert.ok(world.covers.every((cover) => !cover.solid) && world.platforms.every((platform) => platform.collision === "one-way"));
    assert.ok(R.huntRootedBossHoldXV1(queen) > queen.x);
    assert.ok(world.platforms.some((ledge) => ledge.x + ledge.width > queen.mouthX - queen.breath.range && ledge.x < queen.mouthX &&
      ledge.y <= world.floorY - queen.breath.height), "a ledge above the breath");
  }
  assert.notEqual(L.huntCustomLevelFingerprintV1(C.createQueenContractV1("petite", 1).level), L.huntCustomLevelFingerprintV1(C.createQueenContractV1("petite", 2).level));
});

test("contents follow the sizes, with creatures that exist; the young queen is smaller and weaker", () => {
  const hives = SIZES.map((size) => C.createQueenContractV1(size, 7));
  const count = (hive, id) => hive.mission.enemyWaves.filter((wave) => (hive.level.roster?.waveSpecies?.[wave.id] ?? wave.archetype) === id).reduce((n, wave) => n + wave.count, 0);
  assert.deepEqual(hives.map((hive) => count(hive, "xeno-praetorian")), [0, 1, 2]);
  assert.deepEqual(hives.map((hive) => count(hive, "nivalis-k--frost-xeno") > 0), [false, false, true]);
  for (const hive of hives) for (const wave of hive.mission.enemyWaves) {
    const id = hive.level.roster?.waveSpecies?.[wave.id] ?? wave.archetype;
    assert.ok(enemyV7ForId(id) ?? ecologyV8EnemyForId(id), id);
  }
  const [young, middle, adult] = hives;
  for (const [small, big] of [[young, middle], [middle, adult]]) {
    assert.ok(small.level.rootedBoss.height < big.level.rootedBoss.height && small.level.rootedBoss.width < big.level.rootedBoss.width);
    assert.ok(small.mission.boss.maxHealth < big.mission.boss.maxHealth && small.level.rootedBoss.breath.damage < big.level.rootedBoss.breath.damage);
  }
  assert.deepEqual(hives.map((hive) => hive.mission.parTimeSeconds), [600, 1080, 1500]);
  assert.deepEqual(hives.map((hive) => hive.mission.objectives.map((objective) => objective.kind)), Array(3).fill(["boss", "extract"]));
});

test("the queen warns before every strike, opens after her breath and never moves", () => {
  for (const size of SIZES) {
    const { level } = C.createQueenContractV1(size, 3), queen = level.rootedBoss, before = structuredClone(queen), step = 1 / 60;
    const play = (hunterX, seconds) => {
      let state = R.createHuntRootedBossStateV1(); const log = [], phases = [];
      for (let t = 0; t < seconds; t += step) {
        const next = R.stepHuntRootedBossV1(state, queen, { deltaSeconds: step, hunterX });
        for (const event of next.events) log.push([event, t]);
        if (next.state.phase !== phases.at(-1)) phases.push(next.state.phase);
        state = next.state;
      }
      return { log, phases };
    };
    for (const [distance, warn, seconds, after] of [[queen.bite.range - 5, "warn-bite", queen.bite.warnSeconds, "recoil"], [queen.breath.range - 5, "warn-breath", queen.breath.warnSeconds, "open"]]) {
      const { log, phases } = play(queen.mouthX - distance, 40);
      const strikes = log.flatMap(([event, at], index) => event === "strike" ? [[log[index - 1], at]] : []);
      assert.ok(strikes.length >= 3);
      for (const [[event, at], struck] of strikes) { assert.equal(event, warn); assert.ok(struck - at >= seconds - 2 * step); }
      assert.deepEqual(phases.slice(0, 5), ["rest", "warn", "strike", after, "rest"]);
    }
    assert.deepEqual(play(queen.mouthX - queen.sightRange - 1, 20).phases, ["rest"], "asleep out of sight");
    assert.ok(queen.vulnerability.open > 1 && queen.vulnerability.rest < 0.5);
    assert.deepEqual(queen, before, "her body is data: no step may move it");
  }
});

test("a rooted boss that is unwarned, off the arena or mixed with another motion is refused", () => {
  const { level, host } = C.createQueenContractV1("petite", 7);
  const refused = (over, pattern) => assert.ok(L.validateHuntCustomLevelV1({ ...level, ...over }, host).some((error) => pattern.test(error)));
  refused({ rootedBoss: { ...level.rootedBoss, breath: { ...level.rootedBoss.breath, warnSeconds: 0 } } }, /breath/);
  refused({ rootedBoss: { ...level.rootedBoss, x: 0 } }, /arena/);
  refused({ rootedBoss: { ...level.rootedBoss, art: undefined } }, /not readable/);
  refused({ rootedBoss: 4 }, /not readable|speciesId/);
  refused({ bossMotion: { mode: "flying" } }, /excludes/);
});

test("a win pays honour, skull and materials once, through the real save, without touching ranks", () => {
  const expected = { petite: [400, ["chitin"]], moyenne: [700, ["chitin", "frozen-acid"]], grande: [1100, ["royal-crest", "frozen-acid", "royal-resin"]] };
  for (const size of SIZES) {
    const store = storage(), start = campaign(size);
    assert.equal(S.replaceSaveWithStatus(start, store).persisted, true);
    const before = S.loadSaveWithStatus(store).save, won = report(before), settled = C.settleQueenContractV1(before, won);
    assert.equal(settled.changed, true, settled.message);
    const written = S.writeSaveWithStatus({ ...before, ...settled.patch }, store);
    assert.equal(written.persisted, true, String(written.failure));
    const after = S.loadSaveWithStatus(store).save, [honor, parts] = expected[size];
    assert.equal(after.profile.honor - before.profile.honor, honor);
    assert.equal(H.honorForCampaignRankV169(after.profile.honor, after.honorSourcesV169), H.honorForCampaignRankV169(before.profile.honor, before.honorSourcesV169));
    assert.equal(after.profile.rankId, before.profile.rankId);
    assert.deepEqual(after.trophies.map((trophy) => [trophy.definitionId, trophy.partId, trophy.quality]), [["trophy-hive-queen", "skull-and-spine", "elite"]]);
    assert.deepEqual(D.normalizeHarvestInventoryV112(after.inventory.harvestV112).specimens.map((specimen) => specimen.partId), parts);
    assert.equal(after.queenHuntV163.activeContract, null);
    assert.equal(after.queenHuntV163.firstQueenResolved.value, "non_resolu");
    // Second settlement, another save of the same campaign, and a reload: nothing more.
    const again = C.settleQueenContractV1(after, won);
    assert.deepEqual([again.accepted, again.changed, again.patch], [true, false, {}]);
    const idle = S.writeSaveWithStatus({ ...after, codex: after.codex }, store);
    assert.equal(idle.save.profile.honor, after.profile.honor);
    assert.equal(S.parseSaveImport(S.exportSave(after)).save.profile.honor, after.profile.honor);
  }
});

test("contracts repeat: the honour receipt accumulates per size and stays valid", () => {
  const store = storage(); S.replaceSaveWithStatus(campaign("petite"), store);
  for (let n = 1; n <= 3; n += 1) {
    const save = S.loadSaveWithStatus(store).save;
    save.queenHuntV163.activeContract = { ...campaign("petite").queenHuntV163.activeContract, takenAt: `2026-12-2${n}T09:00:00.000Z` };
    const settled = C.settleQueenContractV1(save, report(save));
    assert.equal(S.writeSaveWithStatus({ ...save, ...settled.patch }, store).persisted, true);
    const after = S.loadSaveWithStatus(store).save;
    assert.equal(after.profile.honor, 5000 + 400 * n);
    assert.deepEqual(after.honorSourcesV169.entries.filter((entry) => entry.source === "queen-hunt").map((entry) => [entry.id, entry.delta]), [["queen-hunt:petite", 400 * n]]);
    assert.equal(after.trophies.length, n);
  }
  const forged = { version: 1, entries: [{ id: "queen-hunt:enorme", source: "queen-hunt", delta: 9 }] };
  assert.equal(H.honorSourcesStatusV169(forged), "invalid");
});

test("retreat, death and an exit without the queen close the contract and pay nothing", () => {
  for (const [over, outcome] of [
    [{ outcome: "abandoned" }, "replie"],
    [{ outcome: "abandoned", honorEvents: [{ id: "hunt-failed", label: "", value: 0, kind: "violation" }] }, "echoue"],
    [{ outcome: "failed", trophyClaims: [] }, "echoue"],
    [{ completedObjectiveIds: ["extract-ice-trophy"] }, "echoue"],
    [{ trophyClaims: [] }, "echoue"],
  ]) {
    const store = storage(), save = campaign("grande"); S.replaceSaveWithStatus(save, store);
    const settled = C.settleQueenContractV1(save, report(save, over));
    assert.deepEqual(Object.keys(settled.patch), ["queenHuntV163"], JSON.stringify(over));
    const after = S.writeSaveWithStatus({ ...save, ...settled.patch }, store).save;
    assert.equal(after.queenHuntV163.results.at(-1).outcome, outcome);
    assert.equal(after.queenHuntV163.activeContract, null);
    assert.deepEqual([after.profile.honor, after.trophies.length], [5000, 0]);
  }
});

test("old saves: a contract already taken is playable, an old success is never paid afterwards", () => {
  const save = campaign("moyenne");
  save.queenHuntV163.results = [{ eventId: "run-old", contractId: "queen-hunt-grande", outcome: "reussi", score: 90, xenoEncountered: false, at: TAKEN }];
  const store = storage();
  assert.equal(S.replaceSaveWithStatus(save, store).persisted, true);
  const loaded = S.loadSaveWithStatus(store).save;
  assert.deepEqual(loaded.queenHuntV163, save.queenHuntV163);
  assert.equal(S.writeSaveWithStatus(loaded, store).save.profile.honor, 5000);
  assert.equal(C.settleQueenContractV1(loaded, report(loaded)).changed, true);
  const stranger = { ...report(loaded), eventId: "queen-contract:1" };
  assert.equal(C.settleQueenContractV1(loaded, stranger).accepted, false, "a result of another contract is refused");
  const forged = { ...save.queenHuntV163, results: [{ ...save.queenHuntV163.results[0], outcome: "echoue", queenSlain: true }] };
  assert.equal(Q.inspectQueenHuntV163(forged, OWNER).status, "invalid");
});

test("no room for the rewards: the departure is refused, the win is never lost", () => {
  const save = campaign("grande");
  assert.equal(C.queenContractDepartureRefusalV1(save), null);
  const filler = (n) => Array.from({ length: n }, (_, i) => ({ id: `s${i}:hide`, sourceId: `s${i}`, speciesId: "x", partId: "hide", label: "x", quality: 1, massKg: 1, volumeUnits: 1, stage: "raw" }));
  const depot = { ...D.emptyHarvestInventoryV112(), specimens: filler(254) };
  const full = { ...save, inventory: { ...save.inventory, harvestV112: depot } };
  assert.match(C.queenContractDepartureRefusalV1(full), /plein/);
  const settled = C.settleQueenContractV1(full, report(full));
  assert.deepEqual([settled.accepted, settled.changed], [false, false]);
});
