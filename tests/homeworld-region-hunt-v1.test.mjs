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
export * from './app/game/systems/huntCodeV1';
export { ecologyV8EnemyForId } from './app/game/ecologyV8';
export { HOMEWORLD_REGIONS } from './app/game/systems/homeworld';
export { chooseHomeworldRegionTrailR5A, recordHomeworldRegionHuntV1 } from './app/game/systems/homeworldRegionHuntLedgerV1';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

/** Every authored region, in data order; the tests below run over all of them. */
const REGIONS = m.homeworldRegionHuntRegionIdsV1();
/** The foundation region keeps a few exact checks of its own. */
const FIRST = "cold-crown";
/** Fixed seeds: small, large, negative, fractional and the 32-bit edges. */
const SEEDS = [0, 1, 2, 7, 42, 1337, 65535, 20261205, 2147483647, 4294967295, -5, 3.7];
const HUNTER_HEIGHT = 116;
const JUMP_APEX = Math.floor((720 * 720) / (2 * 1850));
const HUMAN_ARCHETYPES = ["rifle-soldier", "scout", "heavy", "bad-blood-initiate"];
const result = (outcome, honorEvents = []) => ({ outcome, honorEvents });
const violation = (id) => ({ id, label: "Code rompu", value: -10, kind: "violation" });
const dataFor = (regionId) => m.HOMEWORLD_REGION_HUNT_DATA_V1.regions.find((item) => item.id === regionId);
/** Visit every (region, seed) hunt. */
const everyHunt = (visit) => {
  for (const regionId of REGIONS) {
    for (const seed of SEEDS) visit(m.createHomeworldRegionHuntV1({ regionId, seed }), `${regionId}/${seed}`, dataFor(regionId));
  }
};

test("the tuning file is valid and rejects broken copies", () => {
  assert.deepEqual(m.validateHomeworldRegionHuntDataV1(), []);
  const broken = structuredClone(m.HOMEWORLD_REGION_HUNT_DATA_V1);
  const region = broken.regions.find((item) => item.id === FIRST);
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

test("all ten homeworld regions have a hunting trail, in data order, and nothing else is playable", () => {
  // Arrange
  const known = m.HOMEWORLD_REGIONS.map((region) => region.id);
  // Assert
  assert.deepEqual([...REGIONS].sort(), [...known].sort());
  assert.deepEqual(REGIONS, m.HOMEWORLD_REGION_HUNT_DATA_V1.regions.map((region) => region.id));
  for (const regionId of REGIONS) assert.equal(m.homeworldRegionHuntAvailableV1(regionId), true, regionId);
  for (const other of ["inconnu", "", null, undefined, 12, {}, "Cold-Crown"]) {
    assert.equal(m.homeworldRegionHuntAvailableV1(other), false, String(other));
    assert.equal(m.createHomeworldRegionHuntV1({ regionId: other, seed: 1 }), null, String(other));
  }
});

test("every region and seed yields a level the hunt runtime accepts without a retry", () => {
  everyHunt((hunt, label, region) => {
    assert.deepEqual(hunt.errors, [], label);
    assert.deepEqual(m.validateHuntCustomLevelV1(hunt.level, hunt.host), [], label);
    assert.ok(!/-r\d+$/.test(hunt.level.id), `${label}: the seed's first layout must validate without a retry`);
    assert.equal(hunt.level.world.missionId, hunt.mission.id, label);
    assert.equal(hunt.level.backdrop?.variant, region.backdrop.variant, `${label}: the region's own backdrop replaces the host colony panorama`);
    assert.equal(hunt.level.backdrop?.image, region.backdrop.image, label);
    assert.ok(hunt.level.id.startsWith(`homeworld-hunt-${region.id}-`), label);
    assert.equal(m.safeCheckpointPositions(hunt.level.world, hunt.host.checkpointCount, { hazardMargin: 72 }).length, hunt.host.checkpointCount, label);
  });
});

test("every region names its painted panorama and keeps a code-drawn fallback palette", () => {
  for (const regionId of REGIONS) {
    const backdrop = dataFor(regionId).backdrop;
    assert.equal(backdrop.image, `/game/homeworld/regions/${regionId}-backdrop.png`, regionId);
    for (const key of ["sky", "far", "near", "accent"]) assert.match(backdrop.palette[key], /^#[0-9a-fA-F]{6}$/, `${regionId}.${key}`);
  }
});

test("the same request is deterministic and returns the same objects; seeds vary the terrain of every region", () => {
  for (const regionId of REGIONS) {
    const first = m.createHomeworldRegionHuntV1({ regionId, seed: 42 });
    const again = m.createHomeworldRegionHuntV1({ regionId, seed: 42 });
    assert.equal(first, again, regionId);
    assert.equal(first.level, again.level, regionId);
    assert.equal(m.huntCustomLevelFingerprintV1(first.level), m.huntCustomLevelFingerprintV1(structuredClone(first.level)), regionId);
    const fingerprints = new Set(SEEDS.map((seed) =>
      m.huntCustomLevelFingerprintV1(m.createHomeworldRegionHuntV1({ regionId, seed }).level)));
    assert.ok(fingerprints.size >= 4, `${regionId}: only ${fingerprints.size} distinct layouts over ${SEEDS.length} seeds`);
    assert.equal(m.createHomeworldRegionHuntV1({ regionId, seed: 3.7 }).level, m.createHomeworldRegionHuntV1({ regionId, seed: 3 }).level, regionId);
    assert.equal(m.createHomeworldRegionHuntV1({ regionId, seed: Number.NaN }).level, m.createHomeworldRegionHuntV1({ regionId, seed: 0 }).level, regionId);
  }
  // Two regions never share a level identity for the same seed.
  const ids = new Set(REGIONS.map((regionId) => m.createHomeworldRegionHuntV1({ regionId, seed: 7 }).level.id));
  assert.equal(ids.size, REGIONS.length);
});

test("every level has stacked ledges, a bridged chasm and a tunnel the hunter fits in", () => {
  everyHunt((hunt, label) => {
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
    assert.ok(world.platforms.some((platform) => world.floorY - platform.y <= JUMP_APEX), label);
  });
});

test("each region's chasm is a real pit with its own name: no relay, objective or spawn stands in it", () => {
  everyHunt((hunt, label, region) => {
    // Arrange
    const { world } = hunt.level;
    const pits = world.pits ?? [];
    const inPit = (x) => pits.some((pit) => x >= pit.x && x <= pit.x + pit.width);
    // Assert
    assert.ok(pits.length >= 1, `${label}: no pit`);
    for (const pit of pits) {
      assert.ok(pit.width >= 240 && pit.damage === region.pit.damage && pit.damage > 0 && pit.lethal === false && pit.label === region.pit.label, label);
      assert.ok(!world.hazards.some((hazard) => hazard.x < pit.x + pit.width && hazard.x + hazard.width > pit.x && hazard.y + hazard.height >= world.floorY - 1 && hazard.cycle === null && hazard.width >= 240),
        `${label}: no permanent floor hazard fakes the chasm`);
    }
    for (const x of m.safeCheckpointPositions(world, hunt.host.checkpointCount, { hazardMargin: 72 })) assert.ok(!inPit(x), `${label}: relay at ${x} in a pit`);
    assert.ok(!inPit(world.spawn.x) && !inPit(world.extraction.x), label);
  });
  assert.equal(new Set(REGIONS.map((regionId) => dataFor(regionId).pit.label)).size, REGIONS.length, "every region names its own chasm");
});

test("the climb rises above the first view: a taller world, a summit over y 0, every tier within a jump", () => {
  everyHunt((hunt, label, region) => {
    const { world } = hunt.level;
    const terrain = m.homeworldRegionHuntTerrainV1(world);
    assert.equal(world.minY, region.minY, label);
    assert.ok(world.minY < 0, label);
    assert.ok(terrain.highestLedgeY < -100, `${label}: summit at ${terrain.highestLedgeY}`);
    assert.ok(world.platforms.every((platform) => platform.y >= world.minY), label);
    const ledges = world.platforms.filter((platform) => platform.collision === "one-way");
    for (const ledge of ledges.filter((item) => item.y < 296)) {
      assert.ok(ledges.some((below) => below !== ledge && below.y > ledge.y && below.y - ledge.y <= JUMP_APEX &&
        below.x < ledge.x + ledge.width + 120 && below.x + below.width > ledge.x - 120), `${label}: ledge ${ledge.id} unreachable`);
    }
  });
});

test("every trail has solid cover, a narrow readable floor danger and the region's timed signature danger", () => {
  everyHunt((hunt, label, region) => {
    const { world } = hunt.level;
    const kinds = new Set(Object.values(region.hazards).map((hazard) => hazard.kind));
    assert.ok(world.covers.some((cover) => cover.solid === true), `${label}: no solid cover`);
    assert.ok(world.hazards.some((hazard) => hazard.cycle === null && hazard.width <= 120), `${label}: no narrow floor danger`);
    assert.ok(world.hazards.every((hazard) => kinds.has(hazard.kind)), `${label}: a hazard is not one of the region's`);
  });
  for (const regionId of REGIONS) {
    const hazards = Object.values(dataFor(regionId).hazards);
    assert.ok(hazards.filter((hazard) => hazard.cycle !== null).length >= 2, `${regionId}: two timed dangers`);
    assert.ok(hazards.every((hazard) => hazard.label.trim().length > 0), regionId);
  }
  // The two icy regions keep the readable thin ice.
  for (const regionId of ["cold-crown", "storm-chain"]) {
    assert.ok(m.createHomeworldRegionHuntV1({ regionId, seed: 7 }).level.world.hazards.some((hazard) => hazard.kind === "thin-ice"), regionId);
  }
});

// Regression (2026-12-06): the host rule « Force contre instinct » (environmental-armor-break)
// needs the charging Alpha to break a plate on a pillar. Region trails had none, so every
// region hunt ended with an unavoidable dishonour mark. Each trail now carries at least one
// breakable pillar where the charging Alpha can actually reach it.
test("every region and seed has a breakable pillar the charging Alpha can reach to break a plate", () => {
  // Boss patrol bounds are bossArena ± 30 (HuntCanvas bossPatrolLeft/Right); the shortest
  // grounded Alpha body is 100 px tall (conservative lower bound of the runtime boss sizes).
  const PATROL_INSET = 30, MIN_BODY = 100;
  everyHunt((hunt, label, region) => {
    const { world, bossMotion } = hunt.level;
    const arena = world.bossArena;
    const band = bossMotion?.mode === "swimming" && bossMotion.waterBand ? bossMotion.waterBand
      : { x: arena.x + PATROL_INSET, width: arena.width - 2 * PATROL_INSET };
    const overlapsX = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x;
    const pillars = world.covers.filter((cover) => cover.destructible === true &&
      m.isArmorBreakPillarV1(cover, true) && overlapsX(cover, band) &&
      cover.y < world.floorY - MIN_BODY / 2 && cover.y + cover.height >= world.floorY - 1 &&
      // A flying Alpha charges at its altitude: the pillar must rise into its body.
      (bossMotion?.mode !== "flying" || cover.y < world.floorY - (bossMotion.altitude ?? 0) - MIN_BODY / 2));
    assert.ok(pillars.length >= 1 && pillars.length <= 2, `${label}: ${pillars.length} reachable breakable pillar(s)`);
    for (const pillar of pillars) {
      assert.ok(!world.covers.some((other) => other !== pillar && overlapsX(other, pillar)), `${label}: ${pillar.id} overlaps another cover`);
      assert.ok(!world.hazards.some((hazard) => overlapsX(hazard, pillar)), `${label}: ${pillar.id} stands in a hazard`);
      assert.ok(!(world.pits ?? []).some((pit) => overlapsX(pit, pillar)), `${label}: ${pillar.id} stands over a pit`);
    }
    assert.ok(region.text.honourRules["environmental-armor-break"].description.length > 0, label);
  });
});

test("the roster is each region's own fauna on the beast host, bound to the wave ids, with no human or invasive creature", () => {
  const alphaSpecies = new Set();
  everyHunt((hunt, label, region) => {
    assert.equal(hunt.mission.id, "ice-cryostalker", label);
    assert.equal(m.isEnemyV7RosterEncounter(hunt.mission.id, hunt.encounterRun), true, `${label}: the ecology deck (mixed with humans) must stay off`);
    assert.ok(hunt.mission.enemyWaves.length >= 2, label);
    for (const wave of hunt.mission.enemyWaves) {
      const spec = region.roster.waves.find((item) => item.id === wave.id);
      assert.ok(region.roster.fauna.some((entry) => entry.archetype === wave.archetype), `${label}: ${wave.archetype}`);
      assert.ok(!HUMAN_ARCHETYPES.includes(wave.archetype), `${label}: ${wave.archetype}`);
      assert.equal(m.ENEMY_V7_IDS_BY_WAVE[wave.id], undefined, `${label}: wave ${wave.id} would be replaced by a campaign roster`);
      assert.ok(wave.trigger === "start" || hunt.mission.objectives.some((objective) => objective.id === wave.triggerId), label);
      assert.equal(hunt.level.roster.waveSpecies?.[wave.id], spec.species, `${label}: wave ${wave.id} species`);
      if (spec.species) {
        assert.equal(m.ecologyV8EnemyForId(spec.species).category, "fauna", label);
        assert.equal(hunt.level.roster.speciesLabels[spec.species], region.roster.speciesLabels[spec.species], label);
      }
    }
    assert.equal(hunt.mission.boss.silhouette, "beast", label);
    assert.equal(hunt.mission.boss.name, region.roster.alpha.name, label);
    assert.equal(hunt.level.roster.bossSpecies, region.roster.alpha.species, label);
    assert.equal(m.ecologyV8EnemyForId(hunt.level.roster.bossSpecies).category, "fauna", label);
    assert.equal(hunt.level.roster.speciesLabels[region.roster.alpha.species], region.roster.alpha.name, label);
    const speciesIds = [region.roster.alpha.species, ...region.roster.fauna.map((entry) => entry.species ?? "")];
    assert.ok(speciesIds.every((id) => !/xeno/.test(id)), `${label}: invasive creatures are never homeworld fauna`);
    assert.deepEqual(hunt.mission.baseRewards, { honor: 0, clanMarks: 0 }, label);
    assert.deepEqual(hunt.mission.codexUnlockIds, [], label);
    assert.equal(hunt.mission.prerequisiteMissionId, null, label);
    assert.equal(hunt.mission.presentation, undefined, label);
    alphaSpecies.add(region.roster.alpha.species);
  });
  assert.equal(alphaSpecies.size, REGIONS.length, "every region has its own Alpha");
  // The foundation region keeps its exact species binding.
  const cold = m.createHomeworldRegionHuntV1({ regionId: FIRST, seed: 7 });
  assert.equal(cold.level.roster.waveSpecies["couronne-meute"], "nivalis-k--snow-prowler");
  assert.equal(cold.level.roster.waveSpecies["couronne-brutes"], undefined);
  assert.equal(cold.level.roster.bossSpecies, "nivalis-k--kalisk-juvenile");
});

test("the tuning file refuses an unknown species, a pit without its rule or a broken access rule", () => {
  const broken = structuredClone(m.HOMEWORLD_REGION_HUNT_DATA_V1);
  const region = broken.regions.find((item) => item.id === FIRST);
  region.roster.fauna[0].species = "nivalis-k--snow-bloom";
  region.roster.alpha.species = "inconnu";
  delete region.pit;
  region.minY = -5000;
  region.access = { requiresExpedition: "nowhere", lockedReason: "" };
  broken.regions.find((item) => item.id === "pillar-jungle").backdrop.image = "../secret.png";
  const errors = m.validateHomeworldRegionHuntDataV1(broken);
  for (const pattern of [/fauna species nivalis-k--snow-bloom/, /alpha species inconnu/, /pit without a region pit rule/, /minY is out of range/, /access rule is invalid/, /pillar-jungle: backdrop image/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
});

test("the Forbidden Reserve trail keeps its village prerequisite: the Glass Desert report", () => {
  // Arrange
  const none = { "ash-marches": null, "glass-desert": null };
  const reported = { "ash-marches": null, "glass-desert": { reportedAt: "2026-12-06" } };
  // Act / Assert
  assert.match(m.homeworldRegionHuntLockedReasonV1("forbidden-reserve", none), /Désert de Verre/);
  assert.match(m.homeworldRegionHuntLockedReasonV1("forbidden-reserve", null), /Désert de Verre/);
  assert.equal(m.homeworldRegionHuntLockedReasonV1("forbidden-reserve", reported), null);
  for (const regionId of REGIONS.filter((id) => id !== "forbidden-reserve")) {
    assert.equal(m.homeworldRegionHuntLockedReasonV1(regionId, none), null, regionId);
  }
  assert.equal(m.homeworldRegionHuntLockedReasonV1("inconnu", none), null);
});

test("every briefing is French, names its homeworld region and never the host planet", () => {
  for (const regionId of REGIONS) {
    const hunt = m.createHomeworldRegionHuntV1({ regionId, seed: 7 });
    const region = m.HOMEWORLD_REGIONS.find((item) => item.id === regionId);
    assert.equal(hunt.briefing.regionName, region.name, regionId);
    assert.ok(hunt.mission.planetName.includes(region.name), regionId);
    const text = JSON.stringify([hunt.briefing.title, hunt.briefing.subtitle, hunt.briefing.text, hunt.briefing.objectives,
      hunt.briefing.honourCode, hunt.briefing.debrief, hunt.briefing.fauna.map((entry) => [entry.label, entry.role]),
      hunt.mission.title, hunt.mission.subtitle, hunt.mission.planetName, hunt.mission.briefing, hunt.mission.debrief,
      hunt.mission.objectives, hunt.mission.honorRules, hunt.mission.trophy]);
    for (const foreign of ["Nivalis", "Cryostalker", "colonie", "Vey", "{region}", "{alpha}", "undefined", "xénomorphe"]) {
      assert.ok(!text.includes(foreign), `${regionId}: ${foreign}`);
    }
    assert.deepEqual(hunt.briefing.objectives.map((objective) => objective.id), hunt.mission.objectives.map((objective) => objective.id), regionId);
    assert.ok(hunt.briefing.terrain.some((segment) => segment.features.includes("chasm")), regionId);
    assert.ok(hunt.briefing.terrain.some((segment) => segment.features.includes("tunnel")), regionId);
    for (const outcome of ["trophy-taken", "withdrawn", "fallen"]) {
      assert.ok(hunt.briefing.debrief[outcome].title && hunt.briefing.debrief[outcome].body, `${regionId}: ${outcome}`);
    }
  }
});

test("outcome mapping for every region: success takes the region trophy, abandon withdraws, death falls", () => {
  const trophies = new Set();
  for (const regionId of REGIONS) {
    const trophyId = dataFor(regionId).roster.trophy.id;
    trophies.add(trophyId);
    assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("success"), regionId), { regionId, outcome: "trophy-taken", trophyId, dishonour: 0 });
    assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("abandoned"), regionId), { regionId, outcome: "withdrawn", trophyId: null, dishonour: 0 });
    assert.deepEqual(m.homeworldRegionHuntOutcomeV1(result("failure"), regionId), { regionId, outcome: "fallen", trophyId: null, dishonour: 0 });
    assert.equal(m.homeworldRegionHuntOutcomeV1(result("anything-else"), regionId).outcome, "fallen");
  }
  assert.equal(trophies.size, REGIONS.length, "trophy ids are distinct");
});

test("outcome mapping: dishonour counts distinct violations and survives malformed results", () => {
  const events = [violation("a"), violation("a"), violation("b"), { id: "c", label: "Bonus", value: 5, kind: "objective" }];
  for (const regionId of REGIONS) {
    assert.equal(m.homeworldRegionHuntOutcomeV1(result("success", events), regionId).dishonour, 2, regionId);
    assert.equal(m.homeworldRegionHuntOutcomeV1(result("abandoned", events), regionId).dishonour, 2, regionId);
    assert.equal(m.homeworldRegionHuntOutcomeV1({ outcome: "success" }, regionId).dishonour, 0, regionId);
    assert.equal(m.homeworldRegionHuntOutcomeV1(null, regionId).outcome, "fallen", regionId);
  }
  assert.equal(m.homeworldRegionHuntOutcomeV1(result("success"), "inconnu"), null);
});

test("the text seed helper is stable, unsigned and spreads distinct inputs", () => {
  const a = m.homeworldRegionHuntSeedV1("2026-12-05T10:00:00.000Z:cold-crown:0");
  assert.equal(a, m.homeworldRegionHuntSeedV1("2026-12-05T10:00:00.000Z:cold-crown:0"));
  assert.ok(Number.isInteger(a) && a >= 0 && a <= 0xffffffff);
  assert.notEqual(a, m.homeworldRegionHuntSeedV1("2026-12-05T10:00:00.000Z:cold-crown:1"));
});


test("SYS-01 R5A returning to an unfinished homeworld hunt recreates the exact playable level geometry", () => {
  const regionId="cold-crown";
  const known=m.HOMEWORLD_REGIONS.map(region=>region.id);
  const first=m.createHomeworldRegionHuntV1({regionId,seed:42});
  assert.ok(first&&first.errors.length===0);
  const event={regionId,outcome:"withdrawn",trophyId:null,dishonour:0};
  const ledger=m.recordHomeworldRegionHuntV1(undefined,event,
    {seed:42,at:"2026-12-07T19:00:00.000Z"},known);
  const choice=m.chooseHomeworldRegionTrailR5A(ledger,regionId,known,1337);
  assert.equal(choice.reusedTerrain,true);
  assert.equal(choice.seed,42);
  const revisit=m.createHomeworldRegionHuntV1({regionId,seed:choice.seed});
  assert.equal(revisit.level.id,first.level.id);
  assert.equal(m.huntCustomLevelFingerprintV1(revisit.level),
    m.huntCustomLevelFingerprintV1(first.level),
    "same seed must restore the same ravines, ascents, platforms and exits");
  assert.deepEqual(m.validateHuntCustomLevelV1(revisit.level,revisit.host),[]);
});
