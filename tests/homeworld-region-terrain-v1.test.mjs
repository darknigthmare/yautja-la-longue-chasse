// Region-specific terrain of the homeworld regional hunts (V1.1, decision 2026-12-06:
// "each region its own segment set and layout rhythm from its lore") and the
// hosted-level extensions the regions use: materials, wading waters, boss motion.
// Rules: app/game/systems/homeworldRegionHuntV1.ts + app/game/data/homeworldRegionHuntV1.json.
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/homeworldRegionHuntV1';
export { validateHuntCustomLevelV1, HUNT_CUSTOM_MATERIAL_THEMES_V1 } from './app/game/systems/huntCustomLevelV1';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const REGIONS = m.homeworldRegionHuntRegionIdsV1();
const SEEDS = [0, 1, 2, 7, 42, 1337, 65535, 20261205, 2147483647, 4294967295, -5, 3.7];
/** Look of each region, as decided with the engine owner (2026-12-06). */
const EXPECTED_MATERIALS = {
  "cold-crown": { ledge: "ice" }, "ash-marches": { ledge: "ash-basalt" },
  "glass-desert": { ledge: "sandstone", cover: "volcanic-glass" }, "pillar-jungle": { ledge: "jungle-wood" },
  "luminous-marshes": { ledge: "marsh-root" }, "storm-chain": { ledge: "storm-slate" },
  "leviathan-coast": { ledge: "wet-rock" }, "thermal-caves": { ledge: "cave-basalt" },
  "first-city-ruins": { ledge: "carved-stone" }, "forbidden-reserve": { ledge: "reserve-metal" },
};
const WATER_REGIONS = ["luminous-marshes", "leviathan-coast"];
const dataFor = (regionId) => m.HOMEWORLD_REGION_HUNT_DATA_V1.regions.find((region) => region.id === regionId);
const hunts = (regionId) => SEEDS.map((seed) => m.createHomeworldRegionHuntV1({ regionId, seed }));

/** Geometry of every authored segment variant, labels and texts left out. */
function geometrySignature(region) {
  return JSON.stringify(Object.values(region.segments).map((segment) => [segment.width, segment.variants.map((variant) => [
    variant.platforms.map((p) => [p.dx, p.y, p.width, p.height ?? 0, p.collision ?? "one-way"]),
    variant.climbables.map((c) => [c.dx, c.y]), variant.covers.map((c) => c.dx),
    variant.hazards.map((h) => [h.dx, h.width]), (variant.pits ?? []).map((p) => [p.dx, p.width]),
    (variant.waters ?? []).map((w) => [w.dx, w.width]),
  ])]));
}

/** Averages over the fixed seeds of what the hunter meets on a region's trail. */
function profile(regionId) {
  const rows = hunts(regionId).map(({ level }) => {
    const { world } = level;
    const solids = world.platforms.filter((p) => p.collision === "solid");
    const ledges = world.platforms.filter((p) => p.collision === "one-way");
    return {
      roofShare: solids.reduce((sum, p) => sum + p.width, 0) / world.width,
      roofs: solids.length,
      ledgeWidth: ledges.reduce((sum, p) => sum + p.width, 0) / ledges.length,
      summit: Math.min(...ledges.map((p) => p.y)),
      pits: (world.pits ?? []).length,
      waters: (level.terrain?.waters ?? []).length,
    };
  });
  const mean = (key) => rows.reduce((sum, row) => sum + row[key], 0) / rows.length;
  return { roofShare: mean("roofShare"), minRoofs: Math.min(...rows.map((row) => row.roofs)), ledgeWidth: mean("ledgeWidth"),
    summit: mean("summit"), pits: mean("pits"), waters: mean("waters") };
}

test("no two regions share segment geometry any more", () => {
  // Arrange
  const signatures = REGIONS.map((regionId) => geometrySignature(dataFor(regionId)));
  // Assert: whole sets differ, and so does each region's guaranteed chasm, tunnel and climb.
  assert.equal(new Set(signatures).size, REGIONS.length);
  for (const feature of ["ledges", "chasm", "tunnel"]) {
    const featureSignatures = REGIONS.map((regionId) => {
      const region = dataFor(regionId);
      const kind = region.layout.guaranteed.find((item) => region.segments[item].features?.includes(feature));
      return geometrySignature({ segments: { [kind]: region.segments[kind] } });
    });
    assert.equal(new Set(featureSignatures).size, REGIONS.length, `${feature} segments are shared`);
  }
  // Built levels differ too: the same seed never yields the same platform layout in two regions.
  const built = REGIONS.map((regionId) => JSON.stringify(m.createHomeworldRegionHuntV1({ regionId, seed: 7 }).level.world.platforms
    .map((p) => [p.x, p.y, p.width, p.collision])));
  assert.equal(new Set(built).size, REGIONS.length);
});

test("the terrain reads as each region's lore", () => {
  // Arrange
  const profiles = Object.fromEntries(REGIONS.map((regionId) => [regionId, profile(regionId)]));
  const others = (regionId) => REGIONS.filter((id) => id !== regionId).map((id) => profiles[id]);
  // Assert
  // Thermal caves: low ceilings everywhere, by far the most roofed trail.
  assert.ok(others("thermal-caves").every((p) => profiles["thermal-caves"].roofShare > 1.5 * p.roofShare), JSON.stringify(profiles));
  assert.ok(profiles["thermal-caves"].minRoofs >= 4, "every cave trail has several low ceilings");
  // First City ruins: sealed halls make it the second most roofed trail.
  assert.ok(others("first-city-ruins").filter((p) => p !== profiles["thermal-caves"]).every((p) => profiles["first-city-ruins"].roofShare > p.roofShare));
  // Storm chain: the narrowest wind ledges and the most ravines.
  assert.ok(others("storm-chain").every((p) => profiles["storm-chain"].ledgeWidth < p.ledgeWidth));
  assert.ok(others("storm-chain").every((p) => profiles["storm-chain"].pits > p.pits));
  // Pillar jungle: the highest canopy.
  assert.ok(others("pillar-jungle").every((p) => profiles["pillar-jungle"].summit < p.summit));
  // Glass desert slabs and reserve catwalks: the two widest-ledge trails.
  const widest = [...REGIONS].sort((a, b) => profiles[b].ledgeWidth - profiles[a].ledgeWidth).slice(0, 2);
  assert.deepEqual(widest.sort(), ["forbidden-reserve", "glass-desert"]);
  // Only the marshes and the coast are wet.
  for (const regionId of REGIONS) {
    assert.equal(profiles[regionId].waters > 0, WATER_REGIONS.includes(regionId), regionId);
  }
});

test("every trail keeps one open mount trail and lists its future primitives", () => {
  for (const regionId of REGIONS) {
    const region = dataFor(regionId);
    // Arrange
    const trails = Object.entries(region.segments).filter(([, segment]) => segment.mountTrail);
    // Assert
    assert.ok(trails.some(([kind]) => region.layout.guaranteed.includes(kind)), `${regionId}: the mount trail is guaranteed`);
    for (const hunt of hunts(regionId)) {
      const segment = hunt.briefing.terrain.find((item) => item.mountTrail);
      assert.ok(segment, `${regionId}/${hunt.seed}: no mount trail on the trail`);
      const { world } = hunt.level;
      const end = segment.startX + segment.width;
      assert.ok(!(world.pits ?? []).some((pit) => pit.x < end && pit.x + pit.width > segment.startX), `${regionId}: pit on the mount trail`);
      assert.ok(!world.platforms.some((p) => p.collision === "solid" && p.x < end && p.x + p.width > segment.startX), `${regionId}: roof on the mount trail`);
    }
    for (const segment of Object.values(region.segments)) {
      for (const name of segment.wantsPrimitive ?? []) assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, regionId);
    }
  }
  assert.ok(REGIONS.filter((regionId) => Object.values(dataFor(regionId).segments).some((segment) => segment.wantsPrimitive?.length)).length >= 8,
    "most regions name the primitives they still miss");
});

test("levels carry the region's materials, unique wading waters and Alpha motion, and the validator accepts them", () => {
  for (const regionId of REGIONS) {
    for (const hunt of hunts(regionId)) {
      const label = `${regionId}/${hunt.seed}`;
      const { level } = hunt;
      // Assert: materials
      assert.deepEqual(level.materials, EXPECTED_MATERIALS[regionId], label);
      for (const value of Object.values(level.materials)) assert.ok(m.HUNT_CUSTOM_MATERIAL_THEMES_V1.includes(value), label);
      // Assert: waters
      const waters = level.terrain?.waters ?? [];
      assert.equal(new Set(waters.map((water) => water.id)).size, waters.length, `${label}: water ids collide`);
      for (const water of waters) {
        assert.ok(water.id.startsWith(`${level.id}-`), label);
        assert.ok(!(level.world.pits ?? []).some((pit) => pit.x < water.x + water.width && pit.x + pit.width > water.x), `${label}: water over a pit`);
      }
      // Assert: boss motion
      if (regionId === "storm-chain") assert.deepEqual(level.bossMotion, { mode: "flying", altitude: 220 }, label);
      else if (regionId === "leviathan-coast") {
        const arena = level.world.bossArena;
        const band = level.bossMotion.waterBand;
        assert.equal(level.bossMotion.mode, "swimming", label);
        assert.ok(band.width >= 200 && band.x < arena.x + arena.width && band.x + band.width > arena.x, `${label}: the swim band leaves the arena`);
        assert.ok(waters.some((water) => water.x === band.x && water.width === band.width), `${label}: the Leviathan swims in a drawn water strip`);
      } else assert.equal(level.bossMotion, undefined, label);
      assert.deepEqual(m.validateHuntCustomLevelV1(level, hunt.host), [], label);
    }
  }
});

test("the hosted-level validator refuses broken copies of a regional level", () => {
  // Arrange
  const coast = m.createHomeworldRegionHuntV1({ regionId: "leviathan-coast", seed: 7 });
  const marsh = m.createHomeworldRegionHuntV1({ regionId: "luminous-marshes", seed: 7 });
  const badMaterial = { ...coast.level, materials: { ledge: "molten-gold" } };
  const pit = marsh.level.world.pits[0];
  const wetPit = { ...marsh.level, terrain: { waters: [...marsh.level.terrain.waters, { id: "noyade-0", x: pit.x, width: pit.width }] } };
  const dryBand = { ...coast.level, bossMotion: { mode: "swimming", waterBand: { x: 0, width: 220 } } };
  // Act / Assert
  assert.ok(m.validateHuntCustomLevelV1(badMaterial, coast.host).some((error) => /materials/.test(error)));
  assert.ok(m.validateHuntCustomLevelV1(wetPit, marsh.host).some((error) => /overlaps a pit/.test(error)));
  assert.ok(m.validateHuntCustomLevelV1(dryBand, coast.host).some((error) => /bossMotion/.test(error)));
});

test("the tuning file refuses broken terrain hooks, waters, materials and motion", () => {
  // Arrange
  const broken = structuredClone(m.HOMEWORLD_REGION_HUNT_DATA_V1);
  const marsh = broken.regions.find((region) => region.id === "luminous-marshes");
  const coast = broken.regions.find((region) => region.id === "leviathan-coast");
  const caves = broken.regions.find((region) => region.id === "thermal-caves");
  marsh.segments.roseliere.variants[0].waters[0].depth = 400;
  marsh.segments.chenal.variants[1].waters = [{ dx: 250, width: 120 }];
  marsh.segments.racines.wantsPrimitive = ["Pente Douce"];
  caves.segments.conduite.mountTrail = true;
  caves.materials = { ledge: "lava" };
  for (const variant of coast.segments.greve.variants) delete variant.waters;
  broken.regions.find((region) => region.id === "storm-chain").bossMotion = { mode: "gliding" };
  // Act
  const errors = m.validateHomeworldRegionHuntDataV1(broken);
  // Assert
  for (const pattern of [/water depth/, /water overlaps a pit/, /wantsPrimitive/, /mount trail has no pit and no solid roof/,
    /thermal-caves: materials are invalid/, /swimming Alpha needs water/, /storm-chain: bossMotion is invalid/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
  assert.deepEqual(m.validateHomeworldRegionHuntDataV1(), []);
});

test("no authored text keeps an unfilled placeholder (regression: « { alpha } » after the V1.1 data rewrite)", () => {
  for (const regionId of REGIONS) {
    // Arrange
    const hunt = m.createHomeworldRegionHuntV1({ regionId, seed: 7 });
    // Act
    const text = JSON.stringify([hunt.briefing, hunt.mission.objectives, hunt.mission.honorRules, hunt.mission.debrief, hunt.mission.briefing]);
    // Assert
    assert.ok(!/\{\s*(?:alpha|region)\s*\}/.test(text), `${regionId}: ${text.match(/.{40}\{\s*(?:alpha|region)\s*\}.{10}/)?.[0]}`);
  }
});
