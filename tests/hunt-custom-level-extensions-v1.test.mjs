// Hosted-level V1.1 extensions: materials, water strips, escort (convoy + hold zones),
// flying / swimming boss motion, and the predator sense that makes hive species engage.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const ecologyModule = process.env.HUNT_EXT_ECOLOGY_MODULE ?? "./app/game/ecologyEncounterV8";
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/huntCustomLevelV1';
export * from './app/game/systems/huntCustomRuntimeV1';
export { ecologyV8RuntimeProfile, ecologyV8PredatorContact } from '${ecologyModule}';
export { ecologyV8EnemyForId } from './app/game/ecologyV8';
export { createAiBrain, stepAiBrain } from './app/game/systems/huntSystems';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const HOST = "volcano-bad-blood";
const WIDTH = 5200;
/** Factory: a small original level (same shape as tests/hunt-custom-level-v1.test.mjs). */
const level = (extra = {}) => ({
  id: "test-ext-deck",
  world: {
    missionId: HOST, biome: "volcano", width: WIDTH, height: 720, floorY: 624,
    spawn: { x: 220, y: 624 }, extraction: { x: 4980, y: 624 },
    bossArena: { x: 3600, y: 200, width: 1100, height: 424 },
    wind: { direction: 1, baseStrength: 0, gustStrength: 0, gustPeriodSeconds: 8, verticalTurbulence: 0 },
    platforms: [{ id: "test-ext-gantry", x: 900, y: 470, width: 420, height: 22, material: "metal",
      routeId: "ground", collision: "one-way", noiseMultiplier: 1.2, trackPersistence: 0.4 }],
    climbables: [], hazards: [], covers: [], trapSockets: [],
    surfaces: [{ id: "test-ext-plate", x: 0, y: 584, width: WIDTH, height: 40, material: "metal", footprintPersistenceSeconds: 8, scentRetention: 0.4, movementMultiplier: 1, baseNoise: 0.3, mudDepth: 0 }],
    routes: [{ id: "ground", label: "Pont", startX: 0, endX: WIDTH, waypointIds: ["test-ext-gantry"], requirements: ["none"], advantages: ["speed"], risk: 1 }],
  },
  ...extra,
});
const errorsOf = (candidate) => m.validateHuntCustomLevelV1(candidate, { missionId: HOST });
const ESCORT = {
  convoy: { label: "Convoi du clan", checkpoints: [400, 1200, 2000], speed: 100, integrity: 100, damagePerSecond: 10, exposureRange: 200 },
  holds: { label: "Point d’évacuation", points: [2400, 3000], radius: 120, holdSeconds: 4, perPoint: 3, casualtyEverySeconds: 2, maxCasualties: 2 },
};

test("materials, waters, escort and boss motion are accepted when well formed", () => {
  const candidate = level({ materials: { ledge: "sandstone", cover: "volcanic-glass", roof: "cave-basalt" },
    terrain: { waters: [{ id: "test-inlet", x: 2600, width: 300, depth: 50 }] }, escort: ESCORT,
    bossMotion: { mode: "swimming", waterBand: { x: 3800, width: 500 } } });
  assert.deepEqual(errorsOf(candidate), []);
  assert.deepEqual(errorsOf(level({ bossMotion: { mode: "flying", altitude: 220 } })), []);
});

test("malformed extensions are reported, never thrown", () => {
  const has = (candidate, pattern) => assert.ok(errorsOf(candidate).some((error) => pattern.test(error)), JSON.stringify(errorsOf(candidate)));
  has(level({ materials: { ledge: "marble" } }), /materials/);
  has(level({ materials: { cover: "sandstone" } }), /materials/);
  has(level({ terrain: { waters: [{ id: "w", x: 100, width: 300 }] } }), /too close to the spawn/);
  has(level({ terrain: { waters: [{ id: "w", x: 2000, width: 10 }] } }), /terrain/);
  has(level({ terrain: { lava: [] } }), /terrain/);
  has(level({ escort: {} }), /escort needs/);
  has(level({ escort: { convoy: { ...ESCORT.convoy, checkpoints: [900, 800] } } }), /escort convoy/);
  has(level({ escort: { holds: { ...ESCORT.holds, perPoint: 1.5 } } }), /escort holds/);
  has(level({ bossMotion: { mode: "burrowing" } }), /bossMotion/);
  has(level({ bossMotion: { mode: "swimming", waterBand: { x: 100, width: 300 } } }), /bossMotion/);
});

test("a water strip becomes the last, slow water surface of the resolved world", () => {
  const candidate = level({ terrain: { waters: [{ id: "test-inlet", x: 2600, width: 300, movementMultiplier: 0.5 }] } });
  const world = m.resolveHuntWorldV1(HOST, { version: 1 }, candidate);
  const water = world.surfaces.at(-1);
  assert.equal(water.id, "test-inlet--water");
  assert.equal(water.material, "water");
  assert.equal(water.movementMultiplier, 0.5);
  assert.equal(world.surfaces.length, 2);
});

test("the fingerprint of a level without extensions is unchanged; gameplay extensions change it, materials do not", () => {
  const plain = level();
  const withLook = level({ materials: { ledge: "storm-slate" } });
  const withEscort = level({ escort: ESCORT });
  assert.equal(m.huntCustomLevelFingerprintV1(plain), m.huntCustomLevelFingerprintV1(withLook));
  assert.notEqual(m.huntCustomLevelFingerprintV1(plain), m.huntCustomLevelFingerprintV1(withEscort));
});

test("convoy waits for a cleared road, rolls, halts and is hit near hostiles, then opens the holds", () => {
  let state = m.createHuntEscortStateV1(ESCORT);
  assert.equal(state.phase, "convoy");
  let step = m.stepHuntEscortV1(state, ESCORT, { hunterX: 300, threatXs: [], deltaSeconds: 1 });
  assert.equal(step.state.convoyMotion, "waiting");
  step = m.stepHuntEscortV1(step.state, ESCORT, { hunterX: 1300, threatXs: [], deltaSeconds: 1 });
  assert.equal(step.state.convoyMotion, "rolling");
  assert.equal(step.state.convoyX, 500);
  step = m.stepHuntEscortV1(step.state, ESCORT, { hunterX: 1300, threatXs: [600, 650, 640, 610], deltaSeconds: 1 });
  assert.equal(step.state.convoyMotion, "halted");
  assert.equal(step.state.convoyX, 500);
  assert.equal(step.state.integrity, 70, "four hostiles count as three");
  assert.ok(step.events.includes("convoy-hit"));
  state = step.state;
  for (let i = 0; i < 40 && state.phase === "convoy"; i += 1) {
    ({ state } = m.stepHuntEscortV1(state, ESCORT, { hunterX: 2100, threatXs: [], deltaSeconds: 1 }));
  }
  assert.equal(state.phase, "holds");
  assert.equal(state.convoyStage, 2);
});

test("convoy integrity at zero fails the escort (convoy-lost)", () => {
  const state = { ...m.createHuntEscortStateV1(ESCORT), integrity: 5 };
  const step = m.stepHuntEscortV1(state, ESCORT, { hunterX: 300, threatXs: [420], deltaSeconds: 1 });
  assert.equal(step.state.phase, "failed");
  assert.equal(step.state.failure, "convoy-lost");
});

test("hold zone: calm time accumulates, hostiles near the point pause it and cost evacuees, overrun fails", () => {
  const holdsOnly = { holds: ESCORT.holds };
  let state = m.createHuntEscortStateV1(holdsOnly);
  ({ state } = m.stepHuntEscortV1(state, holdsOnly, { hunterX: 2400, threatXs: [], deltaSeconds: 2 }));
  assert.equal(m.huntEscortHoldProgressV1(state, holdsOnly), 0.5);
  ({ state } = m.stepHuntEscortV1(state, holdsOnly, { hunterX: 2900, threatXs: [], deltaSeconds: 2 }));
  assert.equal(state.heldSeconds, 2, "leaving pauses, never resets");
  let step = m.stepHuntEscortV1(state, holdsOnly, { hunterX: 2400, threatXs: [2500], deltaSeconds: 2 });
  assert.equal(step.state.casualties, 1);
  assert.equal(step.state.heldSeconds, 2);
  step = m.stepHuntEscortV1(step.state, holdsOnly, { hunterX: 2400, threatXs: [], deltaSeconds: 2 });
  assert.ok(step.events.includes("point-held"));
  assert.equal(step.state.delivered, 2);
  step = m.stepHuntEscortV1(step.state, holdsOnly, { hunterX: 3000, threatXs: [3050], deltaSeconds: 4 });
  assert.equal(step.state.phase, "failed");
  assert.equal(step.state.failure, "overrun");
});

test("flying boss: air patrol is hard to hit, swoops on the hunter, grounded window is vulnerable, then climbs", () => {
  const motion = { mode: "flying", altitude: 200 };
  const t = m.HUNT_BOSS_MOTION_TUNING_V1.flying;
  let state = m.createHuntBossMotionStateV1(motion);
  let frame = m.stepHuntBossMotionV1(state, motion, { deltaSeconds: 0.1, hunterX: 4000, bodyHeight: 120, stunned: false });
  assert.equal(frame.state.phase, "air");
  assert.ok(frame.lift > 150);
  assert.ok(frame.vulnerability < 0.5);
  frame = m.stepHuntBossMotionV1({ ...frame.state, seconds: t.airSeconds }, motion, { deltaSeconds: 0.01, hunterX: 4000, bodyHeight: 120, stunned: false });
  assert.equal(frame.state.phase, "swoop");
  assert.equal(frame.steerToX, 4000);
  let strikes = 0;
  for (let i = 0; i < 200 && frame.state.phase === "swoop"; i += 1) {
    frame = m.stepHuntBossMotionV1(frame.state, motion, { deltaSeconds: 1 / 60, hunterX: 4100, bodyHeight: 120, stunned: false });
    if (frame.strike) strikes += 1;
  }
  assert.equal(strikes, 1, "one impact per swoop");
  assert.equal(frame.state.phase, "grounded");
  assert.equal(frame.lift, 0);
  assert.ok(frame.vulnerability > 1);
  assert.ok(frame.hold);
  const stunned = m.stepHuntBossMotionV1({ ...frame.state, seconds: t.groundedSeconds + 1 }, motion, { deltaSeconds: 0.1, hunterX: 0, bodyHeight: 120, stunned: true });
  assert.equal(stunned.state.phase, "grounded", "a restraint keeps it down");
  const climb = m.stepHuntBossMotionV1({ ...frame.state, seconds: t.groundedSeconds }, motion, { deltaSeconds: 0.01, hunterX: 0, bodyHeight: 120, stunned: false });
  assert.equal(climb.state.phase, "climb");
});

test("swimming boss: untouchable submerged, lunges once on surfacing, vulnerable surfaced, dives", () => {
  const motion = { mode: "swimming" };
  const t = m.HUNT_BOSS_MOTION_TUNING_V1.swimming;
  let frame = m.stepHuntBossMotionV1(m.createHuntBossMotionStateV1(motion), motion, { deltaSeconds: 0.1, hunterX: 0, bodyHeight: 100, stunned: false });
  assert.equal(frame.state.phase, "submerged");
  assert.equal(frame.vulnerability, 0);
  assert.ok(frame.lift < -80);
  frame = m.stepHuntBossMotionV1({ ...frame.state, seconds: t.submergedSeconds }, motion, { deltaSeconds: 0.01, hunterX: 0, bodyHeight: 100, stunned: false });
  assert.equal(frame.state.phase, "surfacing");
  frame = m.stepHuntBossMotionV1({ ...frame.state, seconds: t.surfacingSeconds }, motion, { deltaSeconds: 0.01, hunterX: 0, bodyHeight: 100, stunned: false });
  assert.equal(frame.state.phase, "surfaced");
  assert.ok(frame.strike);
  assert.ok(frame.vulnerability > 1);
  frame = m.stepHuntBossMotionV1(frame.state, motion, { deltaSeconds: 0.1, hunterX: 0, bodyHeight: 100, stunned: false });
  assert.equal(frame.strike, false, "the lunge happens once per surfacing");
  frame = m.stepHuntBossMotionV1({ ...frame.state, seconds: t.surfacedSeconds }, motion, { deltaSeconds: 0.01, hunterX: 0, bodyHeight: 100, stunned: false });
  assert.equal(frame.state.phase, "diving");
});

test("hive species of the Black God start wave are predators whose close sense engages a hunter behind low cover", () => {
  for (const id of ["naraka-delta--swamp-xeno-spitter", "common--wandering-xeno-drone"]) {
    const profile = m.ecologyV8RuntimeProfile(m.ecologyV8EnemyForId(id));
    assert.equal(profile.aggression, "predator", id);
    // Engage threshold of stepAiBrain is visual signal ≥ 0.46.
    assert.ok(m.ecologyV8PredatorContact(profile, 150, 1, 1, false) >= 0.46, id);
    assert.equal(m.ecologyV8PredatorContact(profile, 150, 1, 1, true), 0, "walls still block");
  }
  const grazer = m.ecologyV8RuntimeProfile(m.ecologyV8EnemyForId("cinder-12--basalt-ram"));
  assert.equal(m.ecologyV8PredatorContact(grazer, 50, 1, 1, false), 0);
});

test("HuntCanvas feeds the predator sense to the AI and keeps it out of sliced imports", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function updateRegularEnemy("), source.indexOf("function spawnBossSupport("));
  assert.match(body, /ecologyProfile\?\.aggression === "predator"/);
  assert.match(body, /predatorContact: predatorContact > 0 \? predatorContact : undefined/);
  assert.doesNotMatch(body, /ecologyV8PredatorContact\(/);
});

/** Factory: one AI observation of a hunter 120 px away, nothing heard, no ally. */
const observation = (extra = {}) => ({
  deltaSeconds: 1 / 60, elapsedSeconds: 1, self: { x: 1000, y: 570 }, target: { x: 880, y: 566 }, healthRatio: 1,
  visualContact: 0, thermalContact: 0, heardNoise: null, scentStrength: 0, trackStrength: 0,
  underRangedThreat: false, alliesInRange: [], alliesEngaged: 0, nearbyCovers: [], ...extra,
});

test("a predator's close-range contact engages and attacks (beast vision weight 0.42 alone never could)", () => {
  const step = m.stepAiBrain(m.createAiBrain("hive-queen", "beast"), observation({ predatorContact: 0.71 }));
  assert.equal(step.brain.mode, "engage");
  assert.equal(step.intent.action, "attack");
  assert.deepEqual(step.brain.lastKnownTarget, { x: 880, y: 566 });
});

test("a beast without the predator observation behaves as before the sense: absent and zero predatorContact are identical", () => {
  const step = m.stepAiBrain(m.createAiBrain("grazer", "beast"), observation({ visualContact: 1, thermalContact: 1 }));
  // Perception weighting (V180 branch): sensitivity only changes how suspicion builds, so a fully
  // visible target is reachable by a beast's 0.42 vision weight and now engages directly.
  assert.equal(step.brain.mode, "engage");
  const same = m.stepAiBrain(m.createAiBrain("grazer", "beast"), observation({ visualContact: 1, thermalContact: 1, predatorContact: 0 }));
  assert.deepEqual(same, step);
});

test("HuntCanvas passes the predator sense unweighted, only for predator species", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function updateRegularEnemy("), source.indexOf("function spawnBossSupport("));
  assert.match(body, /predatorContact: predatorContact > 0 \? predatorContact : undefined/);
});

test("a hosted level's own backdrop replaces the host's jungle foreground plants and jungle ledge sprites", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const render = source.slice(source.indexOf("function renderGame("), source.indexOf("function activeSurface("));
  // Foreground ferns, reeds and hanging vines are host decoration: campaign terrain only.
  const ferns = render.indexOf("assets.foregroundFerns, x, FLOOR_Y - 110");
  assert.ok(ferns > 0);
  assert.match(render.slice(Math.max(0, ferns - 900), ferns), /if \(mission\.biome === "jungle" && !state\.customLevel\) \{/);
  // The jungle ledge sprites (scaled to the ledge width) are not used when the level brings its own backdrop.
  assert.match(render, /\(mission\.biome === "jungle" && !state\.customLevel\?\.backdrop\) \|\| canopyRoot/);
  // Host panorama and the legacy lake stay behind the custom backdrop guard.
  assert.match(render, /if \(assets\.background && !customBackdropV1\)/);
});

test("campaign (non-custom) terrain never sets the predator sense: only hosted levels do", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function updateRegularEnemy("), source.indexOf("function spawnBossSupport("));
  const declaration = body.slice(body.indexOf("const predatorContact ="), body.indexOf("const aiStep = stepAiBrain("));
  assert.match(declaration, /^const predatorContact = state\.customLevel && ecologyProfile\?\.aggression === "predator"/);
  assert.match(declaration, /\n\s*: 0;/, "without a custom level the value is 0, so predatorContact is passed as undefined");
});
