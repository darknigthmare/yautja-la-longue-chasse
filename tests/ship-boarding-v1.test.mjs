import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/shipBoardingV1';
export * from './app/game/systems/shipBoardingResolutionV2';
export { validateHuntCustomLevelV1, huntCustomLevelFingerprintV1 } from './app/game/systems/huntCustomLevelV1';
export { safeCheckpointPositions, safeObjectiveGroundPositions } from './app/game/systems/worldBlueprints';
export { ENEMY_V7_IDS_BY_WAVE, isEnemyV7RosterEncounter, enemyV7ForWave } from './app/game/enemyRosterV7';
export { MISSION_BY_ID } from './app/game/data';
export { default as spaceBattleData } from './app/game/data/clanShipSpaceBattleV1.json';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const DIRECTIONS = ["attack", "defence"];
const CLASS_IDS = m.shipBoardingClassIdsV1();
/** Fixed seeds: small, large, negative, fractional and the 32-bit edges. */
const SEEDS = [0, 1, 2, 7, 42, 1337, 65535, 20261205, 2147483647, 4294967295, -5, 3.7];
const every = (visit) => {
  for (const direction of DIRECTIONS) for (const shipClassId of CLASS_IDS) for (const seed of SEEDS) {
    visit(m.createShipBoardingV1({ direction, shipClassId, seed }), `${direction}/${shipClassId}/${seed}`);
  }
};
const result = (outcome, honorEvents = []) => ({ outcome, honorEvents });
const violation = (id) => ({ id, label: "Code rompu", value: -10, kind: "violation" });

test("the tuning file is valid and rejects broken copies", () => {
  assert.deepEqual(m.validateShipBoardingDataV1(), []);
  const broken = structuredClone(m.SHIP_BOARDING_DATA_V1);
  broken.encounterRun = 3;
  broken.classes[0].waves[0].count = 0;
  broken.classes[1].hostMissionId = "ruins-ancient-guardian";
  broken.segments.corridor.variants[1].hazards[0].width = 400;
  broken.scenarios.attack.tail = "nowhere";
  const errors = m.validateShipBoardingDataV1(broken);
  for (const pattern of [/encounterRun/, /invalid numbers/, /host mission is not allowed/, /at most 130 wide/, /unknown segment nowhere/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
  assert.ok(m.validateShipBoardingDataV1(null).length > 0);
});

test("at least three classes exist and every space-battle enemy class is known without fallback", () => {
  assert.ok(CLASS_IDS.length >= 3);
  for (const enemyClass of m.spaceBattleData.enemyClasses) {
    assert.deepEqual(m.resolveShipBoardingClassIdV1(enemyClass.id), { id: enemyClass.id, fallback: false });
  }
});

test("an unknown or malformed class id falls back to the default class", () => {
  const fallbackId = m.SHIP_BOARDING_DATA_V1.defaultClassId;
  for (const bad of ["inconnu", "", null, undefined, 12, {}]) {
    assert.deepEqual(m.resolveShipBoardingClassIdV1(bad), { id: fallbackId, fallback: true });
  }
  assert.deepEqual(m.resolveShipBoardingClassIdV1("  Barge_Ecorcheuse "), { id: "barge-ecorcheuse", fallback: false });
  const boarding = m.createShipBoardingV1({ direction: "attack", shipClassId: "inconnu", seed: 3 });
  assert.equal(boarding.briefing.shipClassId, fallbackId);
  assert.equal(boarding.briefing.classFallback, true);
  assert.deepEqual(boarding.errors, []);
});

test("every direction, class and seed yields a level the hunt runtime accepts", () => {
  every((boarding, label) => {
    assert.deepEqual(boarding.errors, [], label);
    assert.deepEqual(m.validateHuntCustomLevelV1(boarding.level, boarding.host), [], label);
    assert.ok(!/-r\d+$/.test(boarding.level.id), `${label}: the seed's first layout must validate without a retry`);
    assert.equal(boarding.level.backdrop.variant, "ship-hull", label);
    assert.equal(boarding.level.world.missionId, boarding.mission.id, label);
    assert.equal(boarding.host.checkpointCount, 4, label);
  });
});

test("levels respect the authored hull rules", () => {
  every((boarding, label) => {
    const { world, id } = boarding.level;
    const features = [...world.platforms, ...world.climbables, ...world.hazards, ...world.covers, ...world.trapSockets];
    assert.ok(features.every((feature) => feature.id.startsWith(`${id}-`) && feature.routeId === "ground"), label);
    assert.equal(world.minY, undefined, label);
    assert.ok(world.bossArena.x >= world.spawn.x + 1150 && world.bossArena.width >= 640, label);
    assert.ok(world.extraction.x > world.bossArena.x + world.bossArena.width, `${label}: the exit lies past the boss deck`);
    assert.ok(world.hazards.every((hazard) => hazard.cycle && hazard.cycle.activeSeconds < hazard.cycle.periodSeconds),
      `${label}: every hazard is cyclic, so the deck is always crossable`);
    assert.ok(world.platforms.every((platform) => platform.collision === "one-way"), `${label}: nothing walls the corridor`);
    for (const climbable of world.climbables) {
      assert.equal(climbable.y + climbable.height, 624, `${label}: ${climbable.id} reaches the deck`);
      assert.ok(world.platforms.some((platform) => platform.y === climbable.y &&
        climbable.dismounts[0].x >= platform.x && climbable.dismounts[0].x <= platform.x + platform.width),
      `${label}: ${climbable.id} dismounts on a gantry`);
    }
    // Regression: with no surface the runtime's activeSurface() returned undefined and the first frame threw.
    assert.ok(world.surfaces.length >= 1 && world.surfaces[0].x === 0 && world.surfaces[0].width === world.width,
      `${label}: one deck surface spans the hull`);
    const kinds = boarding.briefing.decks.map((deck) => deck.kind);
    const scenario = m.SHIP_BOARDING_DATA_V1.scenarios[boarding.briefing.direction];
    assert.equal(kinds[0], scenario.head, label);
    assert.equal(kinds.at(-1), scenario.tail, label);
    assert.ok(scenario.arenas.includes(kinds.at(-2)), label);
    for (const guaranteed of scenario.guaranteed) assert.ok(kinds.includes(guaranteed), `${label}: ${guaranteed} deck present`);
    assert.equal(boarding.briefing.decks.reduce((total, deck) => total + deck.width, 0), world.width, label);
  });
});

test("the same request is deterministic and returns the same level identity", () => {
  const request = { direction: "attack", shipClassId: "fregate-braise", seed: 42 };
  const first = m.createShipBoardingV1(request);
  assert.equal(m.createShipBoardingV1({ ...request }).level, first.level, "cached identity");
  assert.equal(m.createShipBoardingV1({ ...request, seed: 42.9 }).level, first.level, "seed is floored");
  // Fill the cache past its limit so the first entry is rebuilt from scratch.
  for (let seed = 1000; seed < 1060; seed += 1) m.createShipBoardingV1({ ...request, seed });
  const rebuilt = m.createShipBoardingV1(request);
  assert.notEqual(rebuilt.level, first.level);
  assert.deepEqual(rebuilt.level, first.level);
  assert.deepEqual(rebuilt.mission, first.mission);
  assert.deepEqual(rebuilt.briefing, first.briefing);
  assert.equal(m.huntCustomLevelFingerprintV1(rebuilt.level), m.huntCustomLevelFingerprintV1(first.level));
});

test("different seeds give visibly different hulls", () => {
  for (const direction of DIRECTIONS) for (const shipClassId of CLASS_IDS) {
    const fingerprints = new Set(), deckOrders = new Set();
    for (const seed of SEEDS.slice(0, 10)) {
      const boarding = m.createShipBoardingV1({ direction, shipClassId, seed });
      fingerprints.add(m.huntCustomLevelFingerprintV1(boarding.level));
      deckOrders.add(JSON.stringify(boarding.level.world.platforms.map((platform) => [platform.x, platform.y, platform.width])));
    }
    assert.equal(fingerprints.size, 10, `${direction}/${shipClassId}: every seed has its own level identity`);
    assert.ok(deckOrders.size >= 4, `${direction}/${shipClassId}: only ${deckOrders.size} distinct gantry layouts over 10 seeds`);
  }
  const attack = m.createShipBoardingV1({ direction: "attack", shipClassId: CLASS_IDS[0], seed: 7 });
  const defence = m.createShipBoardingV1({ direction: "defence", shipClassId: CLASS_IDS[0], seed: 7 });
  assert.notEqual(attack.level.id, defence.level.id);
  assert.notDeepEqual(attack.briefing.decks.map((deck) => deck.kind), defence.briefing.decks.map((deck) => deck.kind));
});

test("the host mission keeps its identity and only fields existing enemy definitions", () => {
  every((boarding, label) => {
    const { mission } = boarding;
    const template = m.MISSION_BY_ID[mission.id];
    assert.ok(m.SHIP_BOARDING_HOST_MISSIONS_V1.includes(mission.id), label);
    assert.deepEqual(mission.objectives.map((objective) => [objective.id, objective.kind, objective.required, objective.targetCount]),
      template.objectives.map((objective) => [objective.id, objective.kind, objective.required, objective.targetCount]), label);
    assert.deepEqual(mission.boss.attacks, template.boss.attacks, label);
    assert.deepEqual(mission.boss.phases, template.boss.phases, label);
    assert.deepEqual(mission.honorRules.map((rule) => [rule.id, rule.condition, rule.violationPenalty]),
      template.honorRules.map((rule) => [rule.id, rule.condition, rule.violationPenalty]), `${label}: violations still cost`);
    assert.deepEqual(mission.baseRewards, { honor: 0, clanMarks: 0 }, label);
    assert.deepEqual(mission.codexUnlockIds, [], label);
    assert.notEqual(mission.biome, "jungle", `${label}: no canopy foreground on a hull`);
    assert.ok(m.isEnemyV7RosterEncounter(mission.id, boarding.encounterRun), `${label}: the wave-bound roster is selected`);
    for (const wave of mission.enemyWaves) {
      assert.ok(wave.id in m.ENEMY_V7_IDS_BY_WAVE, `${label}: wave ${wave.id} is an existing roster wave`);
      assert.ok(template.enemyWaves.some((hostWave) => hostWave.archetype === wave.archetype), label);
      if (wave.trigger === "objective") assert.ok(mission.objectives.some((objective) => objective.id === wave.triggerId), label);
      for (let index = 0; index < wave.count; index += 1) {
        const enemy = m.enemyV7ForWave(wave.id, index);
        assert.ok(enemy, `${label}: ${wave.id}[${index}] exists in the roster`);
        assert.notEqual(enemy.category, "flora", `${label}: ${enemy.id} would be a plant on a ship deck`);
      }
    }
    assert.equal(mission.boss.name, boarding.briefing.bossName, label);
    assert.equal(mission.targetName, boarding.briefing.bossName, label);
  });
});

test("the text names the ship and the right leader for each direction", () => {
  const attack = m.createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 5, enemyName: "L’Écharde" });
  const defence = m.createShipBoardingV1({ direction: "defence", shipClassId: "barge-ecorcheuse", seed: 5, enemyName: "L’Écharde" });
  assert.match(attack.mission.title, /L’Écharde/);
  assert.equal(attack.briefing.bossName, "Maître écorcheur");
  assert.equal(defence.briefing.bossName, "Chef d’abordage écorcheur");
  assert.deepEqual(Object.keys(attack.briefing.debrief).sort(), ["captured", "lost", "withdrawn"]);
  assert.deepEqual(Object.keys(defence.briefing.debrief).sort(), ["lost", "repelled"]);
  for (const boarding of [attack, defence]) {
    const texts = [boarding.mission.briefing, boarding.mission.title, boarding.mission.debrief.success,
      ...boarding.mission.objectives.flatMap((objective) => [objective.label, objective.description]),
      ...boarding.mission.honorRules.flatMap((rule) => [rule.label, rule.description]),
      ...Object.values(boarding.briefing.debrief).flatMap((entry) => [entry.title, entry.body])];
    assert.ok(texts.every((text) => !/[{}]/.test(text)), "no unfilled placeholder");
  }
});

test("attack outcomes map success, withdrawal and death", () => {
  assert.deepEqual(m.shipBoardingOutcomeV1(result("success"), "attack"), { outcome: "captured", dishonour: 0 });
  assert.deepEqual(m.shipBoardingOutcomeV1(result("abandoned"), "attack"), { outcome: "withdrawn", dishonour: 0 });
  assert.deepEqual(m.shipBoardingOutcomeV1(result("failed"), { direction: "attack" }), { outcome: "lost", dishonour: 0 });
});

test("defence outcomes are repelled or lost, never withdrawn", () => {
  assert.deepEqual(m.shipBoardingOutcomeV1(result("success"), "defence"), { outcome: "repelled", dishonour: 0 });
  assert.deepEqual(m.shipBoardingOutcomeV1(result("abandoned"), "defence"), { outcome: "lost", dishonour: 0 });
  assert.deepEqual(m.shipBoardingOutcomeV1(result("failed"), { direction: "defence" }), { outcome: "lost", dishonour: 0 });
});

test("dishonour counts each distinct violation once and ignores other honour events", () => {
  const events = [violation("a"), violation("a"), violation("b"), { id: "scan-1", label: "Signature", value: 3, kind: "scan" }];
  assert.deepEqual(m.shipBoardingOutcomeV1(result("success", events), "attack"), { outcome: "captured", dishonour: 2 });
  assert.deepEqual(m.shipBoardingOutcomeV1({ outcome: "failed" }, "defence"), { outcome: "lost", dishonour: 0 });
});

test("the space-battle adapter builds the ship props for both boarding results", () => {
  assert.deepEqual(m.spaceBattleBoardingToShipBoardingV1(
    { outcome: "boarding-attack", targetShipClassId: "fregate-braise", seed: 99, dishonour: 1, hullLeft: 60 }),
  { direction: "attack", shipClassId: "fregate-braise", seed: 99, enemyName: "Frégate Braise", playerHullPercent: 60 });
  assert.deepEqual(m.spaceBattleBoardingToShipBoardingV1(
    { outcome: "boarding-defence", attackerShipClassId: "barge-ecorcheuse", seed: -1, dishonour: 0, hullLeft: 20 }),
  { direction: "defence", shipClassId: "barge-ecorcheuse", seed: 4294967295, enemyName: "Barge écorcheuse", playerHullPercent: 20 });
  const unknown = m.spaceBattleBoardingToShipBoardingV1({ outcome: "boarding-attack", targetShipClassId: "classe-future", seed: NaN });
  assert.deepEqual(unknown, { direction: "attack", shipClassId: m.SHIP_BOARDING_DATA_V1.defaultClassId, seed: 0, enemyName: "Rôdeur Épine" });
});

test("boarding outcomes map onto the encounter outcome", () => {
  assert.equal(m.shipBoardingToEncounterOutcomeV1("captured"), "victory");
  assert.equal(m.shipBoardingToEncounterOutcomeV1({ outcome: "repelled", dishonour: 0 }), "victory");
  assert.equal(m.shipBoardingToEncounterOutcomeV1("lost"), "defeat");
  assert.equal(m.shipBoardingToEncounterOutcomeV1({ outcome: "withdrawn", dishonour: 2 }), "retreat");
});


test("V2 stealth entry changes the live hunt's initial roster without altering legacy assaults", () => {
  const request = { direction: "attack", shipClassId: "fregate-braise", seed: 551 };
  const frontal = m.createShipBoardingV1(request);
  const silent = m.createShipBoardingV1({ ...request, approach: "stealth" });
  assert.deepEqual(frontal.errors, []);
  assert.deepEqual(silent.errors, []);
  assert.notEqual(frontal.level.id, silent.level.id);
  const fronts = frontal.mission.enemyWaves.filter(w => w.trigger === "start");
  const sneaks = silent.mission.enemyWaves.filter(w => w.trigger === "start");
  assert.equal(fronts.length, sneaks.length);
  sneaks.forEach((wave, index) => assert.equal(wave.count, Math.max(1, Math.ceil(fronts[index].count / 2))));
  assert.deepEqual(frontal.mission.enemyWaves.filter(w => w.trigger === "objective").map(w => w.count),
    silent.mission.enemyWaves.filter(w => w.trigger === "objective").map(w => w.count));
  assert.equal(m.createShipBoardingV1(request).level, frontal.level);
  assert.equal(m.shipBoardingToEncounterOutcomeV1("destroyed"), "victory");
  assert.equal(m.shipBoardingToEncounterOutcomeV1("extracted"), "victory");
});

test("real boarding alerts and airlock vitals are carried without changing legacy outcomes", () => {
  const survival = { health: 62, maxHealth: 100, energy: 31, maxEnergy: 120 };
  const advanced = m.shipBoardingOutcomeV1({
    outcome: "success", honorEvents: [], boardingHostileAlertsV2: 3, boardingExitVitalsV2: survival,
  }, "attack");
  assert.deepEqual(advanced, {
    outcome: "captured", dishonour: 0, hostileAlertsV2: 3, exitVitalsV2: survival,
  });
  assert.deepEqual(m.shipBoardingOutcomeV1({ outcome: "success", honorEvents: [] }, "attack"),
    { outcome: "captured", dishonour: 0 });
  assert.deepEqual(m.shipBoardingOutcomeV1({
    outcome: "success", honorEvents: [], boardingHostileAlertsV2: -1,
    boardingExitVitalsV2: { health: Infinity, maxHealth: 100, energy: 20, maxEnergy: 30 },
  }, "attack"), { outcome: "captured", dishonour: 0 });
});

test("each authored ship class has a traversable normal return to its actual first airlock", () => {
  for (const shipClassId of CLASS_IDS) for (const seed of [0, 7, 42, 1337, 20261207]) {
    const built = m.createShipBoardingV1({ direction: "attack", shipClassId, seed });
    for (const approach of ["stealth", "assault"]) {
      let state = m.prepareBoardingReturnV2(built.briefing.decks, seed, approach, 0,
        { health: 100, maxHealth: 100, energy: 100, maxEnergy: 100 });
      assert.equal(state.route.at(-1).kind, "airlock");
      for (let frame = 0; frame < 3000 && state.status === "running"; frame++) {
        state = m.stepBoardingEscapeV2(state, { forward: true, sprint: true, interact: true }, .1);
      }
      assert.equal(state.status, "docked", shipClassId + " / " + seed + " / " + approach);
      assert.equal(m.boardingEscapeDockedV2(state), true);
    }
  }
});

test("stealth does not create artificial patrol damage before an actual raised alarm", () => {
  const built = m.createShipBoardingV1({ direction: "attack", shipClassId: CLASS_IDS[0], seed: 33 });
  const clean = m.prepareBoardingReturnV2(built.briefing.decks, 33, "stealth", 0);
  assert.deepEqual(clean.hazards, []);
  const alerted = m.prepareBoardingReturnV2(built.briefing.decks, 33, "stealth", 3);
  assert.ok(alerted.hazards.every(x => ["security", "bulkhead", "sentry"].includes(x.kind)));
  assert.equal(alerted.hostileAlerts, 3);
});

test("real end-of-hunt survivors pass through without resurrecting invalid or defeated enemies", () => {
  const exposed = [
    { id: "sentinel-1", kind: "human", archetype: "crew-guard", x: 1300, health: 60, maxHealth: 100, damage: 9 },
    { id: "sentinel-2", kind: "yautja", archetype: "hunter", x: 1600, health: 0, maxHealth: 100, damage: 18 },
  ];
  const report = m.shipBoardingOutcomeV1({ outcome: "success", honorEvents: [],
    boardingHostilesV3: exposed }, "attack");
  assert.deepEqual(report.survivingHostilesV3, [exposed[0]]);
  assert.equal(report.outcome, "captured");
  const invalid = m.shipBoardingOutcomeV1({ outcome: "success", honorEvents: [],
    boardingHostilesV3: [{ ...exposed[0], health: NaN }] }, "attack");
  assert.deepEqual(invalid.survivingHostilesV3, []);
});

test("real early-abort coordinates are preserved; unknown coordinates never spoof a location", () => {
  const pos = { x: 1480, worldWidth: 3500 };
  const advanced = m.shipBoardingOutcomeV1({ outcome: "abandoned", honorEvents: [],
    boardingExitPositionV3: pos }, "attack");
  assert.deepEqual(advanced, {
    outcome: "withdrawn", dishonour: 0, exitPositionV3: pos,
  });
  assert.deepEqual(m.shipBoardingOutcomeV1({ outcome: "abandoned", honorEvents: [],
    boardingExitPositionV3: { x: 99999, worldWidth: 3500 } }, "attack"),
    { outcome: "withdrawn", dishonour: 0 });
});

test("piloted boarding carries real player hull condition, not a fictional enemy hull",()=>{
  const entry=m.spaceBattleBoardingToShipBoardingV1({
    outcome:"boarding-attack",targetShipClassId:"rodeur-epine",seed:9,hullLeft:18
  });
  assert.equal(entry.playerHullPercent,18);
  const clipped=m.spaceBattleBoardingToShipBoardingV1({
    outcome:"boarding-defence",attackerShipClassId:"rodeur-epine",seed:9,hullLeft:140
  });
  assert.equal(clipped.playerHullPercent,100);
});
