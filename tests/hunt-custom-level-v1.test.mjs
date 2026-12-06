import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/huntCustomLevelV1';
export { worldBlueprintFor, validateWorldBlueprint, safeCheckpointPositions } from './app/game/systems/worldBlueprints';
export { applyExplorationWorld } from './app/game/systems/explorationRegions';
export { defaultExplorationProgress } from './app/game/systems/explorationProgress';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const HOST = "volcano-bad-blood";
const LEVEL_ID = "test-boarding-deck";
const WIDTH = 5200;
/** Factory: a small original deck — one gantry, one ladder, one cover, one cyclic hazard. */
const level = (overrides = {}) => ({
  id: LEVEL_ID,
  backdrop: { variant: "ship-hull" },
  world: {
    missionId: HOST, biome: "volcano", width: WIDTH, height: 720, floorY: 624,
    spawn: { x: 220, y: 624 }, extraction: { x: 4980, y: 624 },
    bossArena: { x: 3600, y: 200, width: 1100, height: 424 },
    wind: { direction: 1, baseStrength: 0, gustStrength: 0, gustPeriodSeconds: 8, verticalTurbulence: 0 },
    platforms: [{ id: "test-deck-gantry-a", x: 900, y: 470, width: 420, height: 22, material: "metal",
      routeId: "ground", collision: "one-way", noiseMultiplier: 1.2, trackPersistence: 0.4 }],
    climbables: [{ id: "test-deck-ladder-a", kind: "ladder", x: 860, y: 470, width: 34, height: 154,
      routeId: "ground", climbSpeedMultiplier: 1, staminaPerSecond: 4, dismounts: [{ x: 920, y: 470 }] }],
    hazards: [{ id: "test-deck-arc-a", kind: "electrical-surge", x: 2000, y: 560, width: 160, height: 64,
      routeId: "ground", damagePerSecond: 12, movementMultiplier: 1, noisePerSecond: 2, trackMultiplier: 1,
      revealsCloak: true, telegraphSeconds: 1, cycle: { periodSeconds: 6, activeSeconds: 2, phaseSeconds: 0 } }],
    covers: [{ id: "test-deck-crate-a", x: 2600, y: 540, width: 90, height: 84, routeId: "ground",
      protection: 0.6, approach: "either", destructible: false }],
    surfaces: [{ id: "test-deck-plate", x: 0, y: 584, width: WIDTH, height: 40, material: "metal", footprintPersistenceSeconds: 8, scentRetention: 0.4, movementMultiplier: 1, baseNoise: 0.3, mudDepth: 0 }], trapSockets: [],
    routes: [{ id: "ground", label: "Pont principal", startX: 0, endX: WIDTH,
      waypointIds: ["test-deck-gantry-a", "test-deck-ladder-a"], requirements: ["none"], advantages: ["speed"], risk: 1 }],
    ...overrides,
  },
});
const rejects = (candidate, pattern, host = { missionId: HOST }) =>
  assert.ok(m.validateHuntCustomLevelV1(candidate, host).some((error) => pattern.test(error)),
    `${pattern} not reported: ${JSON.stringify(m.validateHuntCustomLevelV1(candidate, host))}`);

test("a well-formed custom level is accepted and is not mutated", () => {
  const candidate = level();
  const before = structuredClone(candidate);
  assert.deepEqual(m.validateHuntCustomLevelV1(candidate, { missionId: HOST }), []);
  assert.deepEqual(m.validateHuntCustomLevelV1(candidate), []);
  assert.deepEqual(candidate, before);
});

test("malformed input is reported, never thrown", () => {
  for (const bad of [null, undefined, 7, "level", [], {}, { id: LEVEL_ID }, { id: LEVEL_ID, world: {} }]) {
    assert.ok(m.validateHuntCustomLevelV1(bad).length > 0);
  }
  const noArrays = level(); delete noArrays.world.platforms;
  rejects(noArrays, /complete WorldBlueprint/);
});

test("the level id is kebab-case and never a campaign mission or biome", () => {
  for (const id of ["", "Deck A", "deck_a", "-deck", "x".repeat(65), 12]) rejects({ ...level(), id }, /level id must be kebab-case/);
  for (const id of [HOST, "jungle-vey", "ice"]) rejects({ ...level(), id }, /must not reuse a campaign/);
});

test("the fixed simulation space of the hunt runtime is enforced", () => {
  rejects(level({ height: 900 }), /height must be 720/);
  rejects(level({ floorY: 600 }), /floorY must be 624/);
  rejects(level({ minY: -2000 }), /minY must be absent or between -1440 and 0/);
  rejects(level({ minY: 20 }), /minY must be absent or between/);
  rejects(level({ width: 1279 }), /width must be at least 1280/);
  rejects(level({ width: NaN }), /width must be at least 1280/);
  rejects(level({ missionId: "jungle-vey" }), /must name the host mission/);
  assert.deepEqual(m.validateHuntCustomLevelV1(level({ minY: 0 }), { missionId: HOST }), []);
  assert.deepEqual(m.validateHuntCustomLevelV1(level({ minY: -720 }), { missionId: HOST }), [], "a taller world is allowed");
});

/** Factory: one 240 px pit between the gantry and the arc hazard. */
const pit = (overrides = {}) => ({ id: "test-deck-shaft", x: 1500, width: 240, damage: 25, lethal: false, label: "le puits", ...overrides });

test("pits are real floor gaps kept away from spawn, extraction, arena and ladder feet", () => {
  assert.deepEqual(m.validateHuntCustomLevelV1(level({ pits: [pit()] }), { missionId: HOST }), []);
  rejects(level({ pits: [pit({ width: 100 })] }), /at least 120 wide/);
  rejects(level({ pits: [pit({ x: 200 })] }), /too close to the spawn/);
  rejects(level({ pits: [pit({ x: 4950 })] }), /boss arena|too close to the extraction/);
  rejects(level({ pits: [pit({ x: 3700 })] }), /lies in the boss arena/);
  rejects(level({ pits: [pit({ x: 820 })] }), /under a climbable foot/);
  rejects(level({ pits: [pit({ lethal: "oui" })] }), /world pits must be a list/);
  rejects(level({ pits: [pit({ damage: -1 })] }), /negative damage/);
  rejects(level({ pits: [pit({ id: "test-deck-gantry-a" })] }), /Duplicate world id/);
});

test("placement helpers keep relays and objectives out of pits and solid covers", () => {
  // Arrange: a pit and a solid crate on the checkpoint corridor.
  const custom = level({ pits: [pit({ x: 1100, width: 600 })] });
  custom.world.covers[0] = { ...custom.world.covers[0], x: 1900, solid: true };
  const world = m.resolveHuntWorldV1(HOST, m.defaultExplorationProgress(), custom);
  // Act
  const relays = m.safeCheckpointPositions(world, 4, { hazardMargin: 72 });
  // Assert
  for (const x of relays) {
    assert.ok(!(x >= 1100 - 72 && x <= 1700 + 72), `relay ${x} in the pit`);
    assert.ok(!(x >= 1900 - 72 && x <= 1990 + 72), `relay ${x} inside the solid cover`);
  }
});

test("a solid cover becomes a solid collision block the renderer never draws as a platform", () => {
  const custom = level();
  custom.world.covers[0] = { ...custom.world.covers[0], solid: true };
  assert.deepEqual(m.validateHuntCustomLevelV1(custom, { missionId: HOST }), []);
  const world = m.resolveHuntWorldV1(HOST, m.defaultExplorationProgress(), custom);
  const block = world.platforms.find((platform) => platform.id === "test-deck-crate-a--cover-block");
  assert.deepEqual([block.x, block.y, block.width, block.height, block.collision], [2600, 540, 90, 84, "solid"]);
  assert.equal(custom.world.platforms.length, 1, "the authored level is never mutated");
  assert.deepEqual(m.huntCustomCoverBlocksV1(level().world), [], "soft covers add nothing");
  const blocking = level();
  blocking.world.covers[0] = { ...blocking.world.covers[0], x: 200, solid: true };
  rejects(blocking, /spawn overlaps a solid platform/);
  const malformed = level();
  malformed.world.covers[0] = { ...malformed.world.covers[0], solid: "yes" };
  rejects(malformed, /cover solid must be a boolean/);
});

test("a roster names existing ecology species for waves and boss", () => {
  const host = { missionId: HOST, waveIds: ["test-wave"] };
  const ok = { ...level(), roster: { waveSpecies: { "test-wave": "nivalis-k--snow-prowler" },
    bossSpecies: "nivalis-k--kalisk-juvenile", speciesLabels: { "nivalis-k--snow-prowler": "Pisteur des neiges" } } };
  assert.deepEqual(m.validateHuntCustomLevelV1(ok, host), []);
  rejects({ ...level(), roster: { waveSpecies: { "test-wave": "nivalis-k--inconnu" } } }, /names an unknown species/, host);
  rejects({ ...level(), roster: { waveSpecies: { "other-wave": "nivalis-k--snow-prowler" } } }, /not a wave of the host/, host);
  rejects({ ...level(), roster: { bossSpecies: "nivalis-k--snow-bloom" } }, /not flora/);
  rejects({ ...level(), roster: { bossSpecies: "boss-ice-cryostalker" } }, /bossSpecies names an unknown species/);
  rejects({ ...level(), roster: { speciesLabels: { "nivalis-k--snow-prowler": "" } } }, /speciesLabels/);
  rejects({ ...level(), roster: { boss: "x" } }, /roster accepts only/);
});

test("text overrides are short French lines for the host's place-bound mechanics", () => {
  assert.deepEqual(m.validateHuntCustomLevelV1({ ...level(), text: { revealAnnouncement: "Une fusée te révèle.",
    purgeTitle: "Couper la purge", purgeAnnouncement: "PURGE : trois consoles." } }, { missionId: HOST }), []);
  rejects({ ...level(), text: { purgeTitle: "" } }, /text accepts only/);
  rejects({ ...level(), text: { briefing: "x" } }, /text accepts only/);
});

test("spawn, extraction, arena and platforms must fit the world", () => {
  rejects(level({ spawn: { x: WIDTH + 1, y: 624 } }), /spawn escapes/);
  rejects(level({ extraction: { x: -1, y: 624 } }), /extraction escapes/);
  rejects(level({ extraction: { x: 100, y: 624 } }), /extraction must lie east/);
  rejects(level({ bossArena: { x: 4600, y: 200, width: 1100, height: 424 } }), /bossArena escapes/);
  rejects(level({ bossArena: { x: 3600, y: 200, width: 500, height: 424 } }), /at least 640 wide/);
  rejects(level({ bossArena: { x: 3600, y: 100, width: 1100, height: 200 } }), /must reach the floor/);
  rejects(level({ bossArena: { x: 1200, y: 200, width: 1100, height: 424 } }), /1150 px after the spawn/);
  const escaping = level(); escaping.world.platforms[0].x = WIDTH - 10;
  rejects(escaping, /platform\/test-deck-gantry-a escapes/);
  const duplicated = level(); duplicated.world.covers[0].id = "test-deck-gantry-a";
  rejects(duplicated, /Duplicate world id/);
});

test("the insertion point must be clear of solid geometry", () => {
  const blocked = level();
  blocked.world.platforms.push({ id: "test-deck-wall", x: 200, y: 500, width: 80, height: 124, material: "metal",
    routeId: "ground", collision: "solid", noiseMultiplier: 1, trackPersistence: 0 });
  rejects(blocked, /spawn overlaps a solid platform/);
});

test("campaign geometry ids are refused so no campaign prop is inherited", () => {
  const campaignId = m.worldBlueprintFor(HOST).platforms[0].id;
  const colliding = level(); colliding.world.platforms[0].id = campaignId;
  colliding.world.routes[0].waypointIds = [campaignId, "test-deck-ladder-a"];
  rejects(colliding, /collides with campaign geometry/);
});

test("the checkpoint and recovery corridors must be placeable", () => {
  const flooded = level();
  flooded.world.hazards = [{ ...flooded.world.hazards[0], id: "test-deck-flood", x: 0, width: WIDTH, cycle: null }];
  rejects(flooded, /cannot be placed/);
});

test("backdrop hints are closed and palette colours are #rrggbb", () => {
  rejects({ ...level(), backdrop: { variant: "jungle" } }, /backdrop variant is unknown/);
  rejects({ ...level(), backdrop: { variant: "ship-hull", palette: { rib: "red" } } }, /backdrop palette/);
  rejects({ ...level(), backdrop: { variant: "high-massif", palette: { glow: "#ffffff" } } }, /backdrop palette/);
  for (const variant of m.HUNT_CUSTOM_BACKDROP_VARIANTS_V1) {
    assert.deepEqual(m.validateHuntCustomLevelV1({ ...level(), backdrop: { variant } }, { missionId: HOST }), [], variant);
  }
  assert.deepEqual(m.validateHuntCustomLevelV1({ ...level(), backdrop: { variant: "high-massif",
    image: "/game/backgrounds/homeworld/cold-crown-v1.webp", imageParallax: 0.1, palette: { sky: "#081522" } } }, { missionId: HOST }), []);
  for (const image of ["https://x.test/a.png", "/game/../secret.png", "/game/a.gif", "game/a.png", 7]) {
    rejects({ ...level(), backdrop: { variant: "high-massif", image } }, /backdrop image must be/);
  }
  rejects({ ...level(), backdrop: { variant: "dune-sea", imageParallax: 2 } }, /imageParallax/);
  assert.deepEqual(m.validateHuntCustomLevelV1(
    { ...level(), backdrop: { variant: "ship-hull", palette: { emergency: "#c2261c" } } }, { missionId: HOST }), []);
});

test("without a custom level the world is exactly the historical mission world", () => {
  const exploration = m.defaultExplorationProgress();
  for (const missionId of ["jungle-vey", "ice-cryostalker", HOST, "ruins-ancient-guardian"]) {
    assert.deepEqual(m.resolveHuntWorldV1(missionId, exploration),
      m.applyExplorationWorld(m.worldBlueprintFor(missionId), exploration), missionId);
    assert.deepEqual(m.resolveHuntWorldV1(missionId, exploration, null),
      m.resolveHuntWorldV1(missionId, exploration, undefined));
  }
  assert.equal(m.huntCampaignTerrainActiveV1(undefined), true);
  assert.equal(m.huntCampaignTerrainActiveV1(null), true);
});

test("a custom level replaces the terrain and takes the host mission identity", () => {
  const custom = level({ missionId: "jungle-vey", biome: "jungle" });
  const before = structuredClone(custom);
  const world = m.resolveHuntWorldV1(HOST, m.defaultExplorationProgress(), custom);
  assert.equal(world.missionId, HOST);
  assert.equal(world.biome, "volcano");
  assert.equal(world.width, WIDTH);
  assert.deepEqual(world.platforms, custom.world.platforms);
  assert.deepEqual(world.routes, custom.world.routes, "no campaign exploration or canopy route is grafted");
  assert.deepEqual(world.climbables, custom.world.climbables);
  assert.equal(m.resolveHuntWorldV1(HOST, m.defaultExplorationProgress(), custom), world, "stamped world is cached");
  assert.deepEqual(custom, before, "the authored level is never mutated");
  assert.deepEqual(m.validateWorldBlueprint(world), []);
  assert.equal(m.huntCampaignTerrainActiveV1(custom), false);
});

test("the fingerprint follows geometry, not key order, backdrop or stamped identity", () => {
  const a = level();
  const reordered = { backdrop: undefined, world: Object.fromEntries(Object.entries(a.world).reverse()), id: a.id };
  assert.match(m.huntCustomLevelFingerprintV1(a), /^[0-9a-f]{16}$/);
  assert.equal(m.huntCustomLevelFingerprintV1(reordered), m.huntCustomLevelFingerprintV1(a));
  assert.equal(m.huntCustomLevelFingerprintV1(level({ missionId: "jungle-vey", biome: "jungle" })), m.huntCustomLevelFingerprintV1(a));
  const moved = level(); moved.world.platforms[0].x += 1;
  assert.notEqual(m.huntCustomLevelFingerprintV1(moved), m.huntCustomLevelFingerprintV1(a));
  assert.notEqual(m.huntCustomLevelFingerprintV1({ ...level(), id: "test-other-deck" }), m.huntCustomLevelFingerprintV1(a));
});

test("a suspended hunt resumes only on the terrain it was suspended on", () => {
  const custom = level();
  const binding = m.huntCustomLevelBindingV1(custom);
  assert.deepEqual(Object.keys(binding).sort(), ["fingerprint", "id"]);
  assert.equal(m.huntCustomLevelBindingV1(undefined), undefined, "campaign checkpoints carry no binding");
  assert.equal(m.huntCustomLevelResumeIssueV1(undefined, undefined), null, "campaign archive on campaign terrain");
  assert.equal(m.huntCustomLevelResumeIssueV1(binding, level()), null, "same level, rebuilt object");
  assert.equal(m.huntCustomLevelResumeIssueV1(JSON.parse(JSON.stringify(binding)), custom), null, "binding survives JSON");
  assert.equal(m.huntCustomLevelResumeIssueV1(binding, undefined), "custom-level-unexpected", "never onto the base mission terrain");
  assert.equal(m.huntCustomLevelResumeIssueV1(undefined, custom), "custom-level-required", "campaign archive never onto a custom level");
  const edited = level(); edited.world.bossArena.x += 40;
  assert.equal(m.huntCustomLevelResumeIssueV1(binding, edited), "custom-level-mismatch");
  assert.equal(m.huntCustomLevelResumeIssueV1(binding, { ...level(), id: "test-other-deck" }), "custom-level-mismatch");
  for (const malformed of [7, "x", [], {}, { id: LEVEL_ID }, { ...binding, extra: 1 }, { id: 1, fingerprint: "a" }]) {
    assert.equal(m.huntCustomLevelResumeIssueV1(malformed, custom), "custom-level-binding-malformed");
  }
});

test("hosted levels never inherit the host's place-bound flare and purge lines", async () => {
  // Source contract: the campaign text survives only behind a campaign-terrain guard.
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  for (const campaignLine of ["\"La fusée de Vey révèle ta signature.\"", "\"Interrompre la purge du sanctuaire\"",
    "\"AUTODESTRUCTION : neutralise les trois consoles avec [E].\""]) {
    const at = source.indexOf(campaignLine);
    assert.ok(at > 0, campaignLine);
    assert.match(source.slice(Math.max(0, at - 320), at), /state\.customLevel\s*\?/, `${campaignLine} is not guarded for hosted levels`);
  }
});
