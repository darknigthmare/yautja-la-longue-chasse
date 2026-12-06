import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/homeworldRegionHuntV1';
export { validateHuntCustomLevelV1, huntCustomLevelFingerprintV1 } from './app/game/systems/huntCustomLevelV1';
export { safeCheckpointPositions } from './app/game/systems/worldBlueprints';
export { ENEMY_V7_IDS_BY_WAVE, isEnemyV7RosterEncounter } from './app/game/enemyRosterV7';
export { MISSION_BY_ID } from './app/game/data';
export { ecologyV8EnemyForId } from './app/game/ecologyV8';
export { HOMEWORLD_REGIONS } from './app/game/systems/homeworld';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

/** The one region this foundation implements; the others are added as data. */
const REGION = "cold-crown";
/** Fixed seeds: small, large, negative, fractional and the 32-bit edges. */
const SEEDS = [0, 1, 2, 7, 42, 1337, 65535, 20261205, 2147483647, 4294967295, -5, 3.7];
const HUNTER_HEIGHT = 116;
const JUMP_APEX = Math.floor((720 * 720) / (2 * 1850));
const result = (outcome, honorEvents = []) => ({ outcome, honorEvents });
const violation = (id) => ({ id, label: "Code rompu", value: -10, kind: "violation" });
const everySeed = (visit) => { for (const seed of SEEDS) visit(m.createHomeworldRegionHuntV1({ regionId: REGION, seed }), `${REGION}/${seed}`); };

test("the tuning file is valid and rejects broken copies", () => {
  assert.deepEqual(m.validateHomeworldRegionHuntDataV1(), []);
  const broken = structuredClone(m.HOMEWORLD_REGION_HUNT_DATA_V1);
  const region = broken.regions.find((item) => item.id === REGION);
  broken.encounterRun = 3;
  region.hostMissionId = "ruins-ancient-guardian";
  region.roster.waves[0].count = 0;
  region.roster.waves[1].archetype = "rifle-soldier";
  region.layout.tail = "nowhere";
  region.text.controlActionIds.push("hunt.left");
  region.layout.guaranteed = region.layout.guaranteed.filter((kind) => !region.segments[kind].features?.includes("chasm"));
  const errors = m.validateHomeworldRegionHuntDataV1(broken);
  for (const pattern of [/encounterRun/, /host mission is not allowed/, /invalid numbers/, /not listed in its fauna/, /unknown segment nowhere/, /guarantee a chasm/, /control action hunt\.left/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
  assert.ok(m.validateHomeworldRegionHuntDataV1(null).length > 0);
});

test("every region id of the data file is a homeworld region, and only implemented ones are playable", () => {
  const known = m.HOMEWORLD_REGIONS.map((region) => region.id);
  for (const region of m.HOMEWORLD_REGION_HUNT_DATA_V1.regions) assert.ok(known.includes(region.id), region.id);
  assert.deepEqual(m.homeworldRegionHuntRegionIdsV1(), [REGION]);
  assert.equal(m.homeworldRegionHuntAvailableV1(REGION), true);
  for (const other of ["pillar-jungle", "ash-marches", "inconnu", "", null, undefined, 12, {}]) {
    assert.equal(m.homeworldRegionHuntAvailableV1(other), false, String(other));
    assert.equal(m.createHomeworldRegionHuntV1({ regionId: other, seed: 1 }), null, String(other));
  }
});

test("every seed yields a level the hunt runtime accepts without a retry", () => {
  everySeed((hunt, label) => {
    assert.deepEqual(hunt.errors, [], label);
    assert.deepEqual(m.validateHuntCustomLevelV1(hunt.level, hunt.host), [], label);
    assert.ok(!/-r\d+$/.test(hunt.level.id), `${label}: the seed's first layout must validate without a retry`);
    assert.equal(hunt.level.world.missionId, hunt.mission.id, label);
    assert.equal(hunt.level.backdrop?.variant, "high-massif", `${label}: the region's own massif replaces the host colony panorama`);
    assert.equal(hunt.level.backdrop?.image, undefined, `${label}: no painted panorama exists yet, the code drawing is used`);
    assert.ok(hunt.level.id.startsWith(`homeworld-hunt-${REGION}-`), label);
    assert.equal(m.safeCheckpointPositions(hunt.level.world, hunt.host.checkpointCount, { hazardMargin: 72 }).length, hunt.host.checkpointCount, label);
  });
});

test("the same request is deterministic and returns the same objects; seeds vary the terrain", () => {
  const first = m.createHomeworldRegionHuntV1({ regionId: REGION, seed: 42 });
  const again = m.createHomeworldRegionHuntV1({ regionId: REGION, seed: 42 });
  assert.equal(first, again);
  assert.equal(first.level, again.level);
  assert.equal(m.huntCustomLevelFingerprintV1(first.level), m.huntCustomLevelFingerprintV1(structuredClone(first.level)));
  assert.deepEqual(JSON.parse(JSON.stringify(first.level)), JSON.parse(JSON.stringify(structuredClone(first.level))));
  const fingerprints = new Set(SEEDS.map((seed) =>
    m.huntCustomLevelFingerprintV1(m.createHomeworldRegionHuntV1({ regionId: REGION, seed }).level)));
  assert.ok(fingerprints.size >= 4, `only ${fingerprints.size} distinct layouts over ${SEEDS.length} seeds`);
  assert.equal(m.createHomeworldRegionHuntV1({ regionId: REGION, seed: 3.7 }).level,
    m.createHomeworldRegionHuntV1({ regionId: REGION, seed: 3 }).level);
  assert.equal(m.createHomeworldRegionHuntV1({ regionId: REGION, seed: Number.NaN }).level,
    m.createHomeworldRegionHuntV1({ regionId: REGION, seed: 0 }).level);
});

test("every level has stacked ledges, a bridged chasm and a tunnel the hunter fits in", () => {
  everySeed((hunt, label) => {
    const { world } = hunt.level;
    const terrain = m.homeworldRegionHuntTerrainV1(world);
    assert.ok(terrain.ledgeTiers >= 3, `${label}: ${terrain.ledgeTiers} ledge tiers`);
    assert.ok(terrain.highestLedgeY <= 296, `${label}: highest ledge at ${terrain.highestLedgeY}`);
    assert.ok(terrain.chasms.length >= 1, `${label}: no chasm`);
    assert.ok(terrain.tunnels.length >= 1, `${label}: no tunnel`);
    assert.ok(world.climbables.length >= 1, `${label}: nothing to climb`);
    for (const chasm of terrain.chasms) {
      // Arrange: the ledges standing over the chasm, west lip first.
      const ledges = world.platforms.filter((platform) => platform.collision === "one-way" &&
        platform.x < chasm.x + chasm.width + 200 && platform.x + platform.width > chasm.x - 200)
        .sort((a, b) => a.x - b.x);
      // Assert: a chain of jumps (never higher than the jump apex) crosses it without touching the floor.
      assert.ok(ledges[0].x < chasm.x && ledges[0].y >= world.floorY - JUMP_APEX, `${label}: no west lip`);
      assert.ok(ledges.at(-1).x + ledges.at(-1).width > chasm.x + chasm.width, `${label}: no east lip`);
      for (let index = 1; index < ledges.length; index += 1) {
        assert.ok(ledges[index - 1].y - ledges[index].y <= JUMP_APEX, `${label}: ledge ${index} is too high to reach`);
        assert.ok(ledges[index].x - (ledges[index - 1].x + ledges[index - 1].width) <= 120, `${label}: gap before ledge ${index} is too wide`);
      }
      assert.ok((world.pits ?? []).some((pit) => pit.id === chasm.id), `${label}: the chasm must be a real pit, not a floor hazard`);
    }
    for (const roof of terrain.tunnels) {
      assert.ok(world.floorY - (roof.y + roof.height) >= HUNTER_HEIGHT + 20, `${label}: tunnel too low for the hunter`);
      assert.ok(roof.width >= 360, `${label}: tunnel shorter than a real section`);
    }
    // The first ledge of every stack is reachable from the floor with a plain jump.
    assert.ok(world.platforms.some((platform) => world.floorY - platform.y <= JUMP_APEX), label);
  });
});

test("the crevasse is a real pit: no relay, objective or spawn stands in it, and a fall costs integrity", () => {
  everySeed((hunt, label) => {
    // Arrange
    const { world } = hunt.level;
    const pits = world.pits ?? [];
    const inPit = (x) => pits.some((pit) => x >= pit.x && x <= pit.x + pit.width);
    // Assert
    assert.ok(pits.length >= 1, `${label}: no pit`);
    for (const pit of pits) {
      assert.ok(pit.width >= 240 && pit.damage > 0 && pit.lethal === false && pit.label === "la crevasse", label);
      assert.ok(!world.hazards.some((hazard) => hazard.x < pit.x + pit.width && hazard.x + hazard.width > pit.x && hazard.y + hazard.height >= world.floorY - 1 && hazard.cycle === null && hazard.width >= 240),
        `${label}: no permanent floor hazard fakes the chasm any more`);
    }
    for (const x of m.safeCheckpointPositions(world, hunt.host.checkpointCount, { hazardMargin: 72 })) assert.ok(!inPit(x), `${label}: relay at ${x} in a pit`);
    assert.ok(!inPit(world.spawn.x) && !inPit(world.extraction.x), label);
  });
});

test("the climb rises above the first view: a taller world, a summit over y 0, every tier within a jump", () => {
  everySeed((hunt, label) => {
    const { world } = hunt.level;
    const terrain = m.homeworldRegionHuntTerrainV1(world);
    assert.equal(world.minY, -480, label);
    assert.ok(terrain.highestLedgeY < -100, `${label}: summit at ${terrain.highestLedgeY}`);
    assert.ok(world.platforms.every((platform) => platform.y >= world.minY), label);
    // Every ledge above the view has another ledge or the floor at most one jump below it, horizontally near.
    const ledges = world.platforms.filter((platform) => platform.collision === "one-way");
    for (const ledge of ledges.filter((item) => item.y < 296)) {
      assert.ok(ledges.some((below) => below !== ledge && below.y > ledge.y && below.y - ledge.y <= JUMP_APEX &&
        below.x < ledge.x + ledge.width + 120 && below.x + below.width > ledge.x - 120), `${label}: ledge ${ledge.id} unreachable`);
    }
  });
});

test("solid ice blocks and readable thin ice are part of the trail", () => {
  everySeed((hunt, label) => {
    const { world } = hunt.level;
    assert.ok(world.covers.some((cover) => cover.solid === true), `${label}: no solid cover`);
    assert.ok(world.hazards.some((hazard) => hazard.kind === "thin-ice" && hazard.width <= 120), `${label}: no thin ice`);
  });
});

test("the roster is the host's own cold predators, bound to the wave ids, with no human or imported creature", () => {
  const region = m.HOMEWORLD_REGION_HUNT_DATA_V1.regions.find((item) => item.id === REGION);
  everySeed((hunt, label) => {
    assert.equal(hunt.mission.id, "ice-cryostalker", label);
    assert.equal(m.isEnemyV7RosterEncounter(hunt.mission.id, hunt.encounterRun), true, `${label}: the ecology deck (mixed with humans) must stay off`);
    assert.ok(hunt.mission.enemyWaves.length >= 2, label);
    for (const wave of hunt.mission.enemyWaves) {
      assert.ok(region.roster.fauna.some((entry) => entry.archetype === wave.archetype), `${label}: ${wave.archetype}`);
      assert.ok(!["rifle-soldier", "scout", "heavy", "bad-blood-initiate"].includes(wave.archetype), `${label}: ${wave.archetype}`);
      assert.equal(m.ENEMY_V7_IDS_BY_WAVE[wave.id], undefined, `${label}: wave ${wave.id} would be replaced by a campaign roster`);
      assert.ok(wave.trigger === "start" || hunt.mission.objectives.some((objective) => objective.id === wave.triggerId), label);
    }
    assert.equal(hunt.mission.boss.silhouette, "beast", label);
    assert.equal(hunt.mission.boss.name, region.roster.alpha.name, label);
    assert.deepEqual(hunt.mission.baseRewards, { honor: 0, clanMarks: 0 }, label);
    assert.deepEqual(hunt.mission.codexUnlockIds, [], label);
    assert.equal(hunt.mission.prerequisiteMissionId, null, label);
    assert.equal(hunt.mission.presentation, undefined, label);
    // The region's own species: snow trackers for the pack, a beast species for the Alpha.
    assert.equal(hunt.level.roster.waveSpecies["couronne-meute"], "nivalis-k--snow-prowler", label);
    assert.equal(hunt.level.roster.waveSpecies["couronne-renfort"], "nivalis-k--snow-prowler", label);
    assert.equal(hunt.level.roster.waveSpecies["couronne-brutes"], undefined, label);
    assert.equal(hunt.level.roster.bossSpecies, "nivalis-k--kalisk-juvenile", label);
    assert.equal(m.ecologyV8EnemyForId(hunt.level.roster.bossSpecies).category, "fauna", label);
    assert.equal(hunt.level.roster.speciesLabels["nivalis-k--snow-prowler"], "Pisteur des neiges", label);
    assert.equal(hunt.level.roster.speciesLabels["nivalis-k--kalisk-juvenile"], region.roster.alpha.name, label);
  });
});

test("the tuning file refuses an unknown species or a pit without its rule", () => {
  const broken = structuredClone(m.HOMEWORLD_REGION_HUNT_DATA_V1);
  const region = broken.regions.find((item) => item.id === REGION);
  region.roster.fauna[0].species = "nivalis-k--snow-bloom";
  region.roster.alpha.species = "inconnu";
  delete region.pit;
  region.minY = -5000;
  const errors = m.validateHomeworldRegionHuntDataV1(broken);
  for (const pattern of [/fauna species nivalis-k--snow-bloom/, /alpha species inconnu/, /pit without a region pit rule/, /minY is out of range/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
});

test("the briefing is French, names the region of the homeworld and never the host planet", () => {
  const hunt = m.createHomeworldRegionHuntV1({ regionId: REGION, seed: 7 });
  const region = m.HOMEWORLD_REGIONS.find((item) => item.id === REGION);
  assert.equal(hunt.briefing.regionName, region.name);
  const text = JSON.stringify([hunt.briefing, hunt.mission.title, hunt.mission.subtitle, hunt.mission.planetName,
    hunt.mission.briefing, hunt.mission.debrief, hunt.mission.objectives, hunt.mission.honorRules, hunt.mission.trophy]);
  for (const foreign of ["Nivalis", "colonie", "{region}", "{alpha}", "undefined"]) assert.ok(!text.includes(foreign), foreign);
  assert.deepEqual(hunt.briefing.objectives.map((objective) => objective.id), hunt.mission.objectives.map((objective) => objective.id));
  assert.equal(hunt.briefing.terrain.length, hunt.level.world.width > 0 ? hunt.briefing.terrain.length : 0);
  assert.ok(hunt.briefing.terrain.some((segment) => segment.features.includes("chasm")));
  assert.ok(hunt.briefing.terrain.some((segment) => segment.features.includes("tunnel")));
  for (const outcome of ["trophy-taken", "withdrawn", "fallen"]) {
    assert.ok(hunt.briefing.debrief[outcome].title && hunt.briefing.debrief[outcome].body, outcome);
  }
});

test("outcome mapping: success takes the region trophy, abandon withdraws, death falls", () => {
  const trophyId = m.HOMEWORLD_REGION_HUNT_DATA_V1.regions.find((item) => item.id === REGION).roster.trophy.id;
  assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("success"), REGION),
    { regionId: REGION, outcome: "trophy-taken", trophyId, dishonour: 0 });
  assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("abandoned"), REGION),
    { regionId: REGION, outcome: "withdrawn", trophyId: null, dishonour: 0 });
  assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("failure"), REGION),
    { regionId: REGION, outcome: "fallen", trophyId: null, dishonour: 0 });
  assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("anything-else"), REGION).outcome, "fallen");
});

test("outcome mapping: dishonour counts distinct violations and survives malformed results", () => {
  const events = [violation("a"), violation("a"), violation("b"), { id: "c", label: "Bonus", value: 5, kind: "objective" }];
  assert.equal(m.homeworldRegionHuntOutcomeV1(result("success", events), REGION).dishonour, 2);
  assert.equal(m.homeworldRegionHuntOutcomeV1(result("abandoned", events), REGION).dishonour, 2);
  assert.deepEqual(m.homeworldRegionHuntOutcomeV1({ outcome: "success" }, REGION).dishonour, 0);
  assert.deepEqual(m.homeworldRegionHuntOutcomeV1(null, REGION).outcome, "fallen");
  assert.equal(m.homeworldRegionHuntOutcomeV1(result("success"), "pillar-jungle"), null);
});

test("the text seed helper is stable, unsigned and spreads distinct inputs", () => {
  const a = m.homeworldRegionHuntSeedV1("2026-12-05T10:00:00.000Z:cold-crown:0");
  assert.equal(a, m.homeworldRegionHuntSeedV1("2026-12-05T10:00:00.000Z:cold-crown:0"));
  assert.ok(Number.isInteger(a) && a >= 0 && a <= 0xffffffff);
  assert.notEqual(a, m.homeworldRegionHuntSeedV1("2026-12-05T10:00:00.000Z:cold-crown:1"));
});
