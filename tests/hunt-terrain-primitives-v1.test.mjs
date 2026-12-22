// Hosted-level terrain primitives (V1.2): schema, resolved world, pure step logic, HuntCanvas wiring
// and the Homeworld generator turning each segment's `wantsPrimitive` into level entries.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/huntCustomLevelV1';
export * from './app/game/systems/huntCustomRuntimeV1';
export { mappedHuntGatesV1 } from './app/game/fps/huntGateV1';
export { createHomeworldRegionHuntV1 } from './app/game/systems/homeworldRegionHuntV1';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const HOST = "volcano-bad-blood";
const WIDTH = 5200;
const FLOOR = 624;
const DT = 1 / 60;
/** Factory: a small original level, one gantry, no pit except where a test adds one. */
const level = (primitives, worldExtra = {}) => ({
  id: "test-prim-deck",
  world: {
    missionId: HOST, biome: "volcano", width: WIDTH, height: 720, floorY: FLOOR,
    spawn: { x: 220, y: FLOOR }, extraction: { x: 4980, y: FLOOR },
    bossArena: { x: 3600, y: 200, width: 1100, height: 424 },
    wind: { direction: 1, baseStrength: 0, gustStrength: 0, gustPeriodSeconds: 8, verticalTurbulence: 0 },
    platforms: [{ id: "test-prim-gantry", x: 900, y: 470, width: 420, height: 22, material: "metal",
      routeId: "ground", collision: "one-way", noiseMultiplier: 1.2, trackPersistence: 0.4 }],
    climbables: [], hazards: [], covers: [], trapSockets: [],
    surfaces: [{ id: "test-prim-plate", x: 0, y: 584, width: WIDTH, height: 40, material: "metal", footprintPersistenceSeconds: 8, scentRetention: 0.4, movementMultiplier: 1, baseNoise: 0.3, mudDepth: 0 }],
    routes: [{ id: "ground", label: "Pont", startX: 0, endX: WIDTH, waypointIds: ["test-prim-gantry"], requirements: ["none"], advantages: ["speed"], risk: 1 }],
    ...worldExtra,
  },
  ...(primitives ? { terrain: { primitives } } : {}),
});
const errorsOf = (candidate) => m.validateHuntCustomLevelV1(candidate, { missionId: HOST });
/** A standing hunter body (72 × 116) whose centre is at `cx`. */
const body = (cx, extra = {}) => ({ x: cx - 36, y: FLOOR - 116, width: 72, height: 116, grounded: true, velocityX: 0, ...extra });
const step = (state, primitives, b, elapsed = 0) => m.stepHuntTerrainV1(state, primitives, { body: b, floorY: FLOOR, elapsed, deltaSeconds: DT });

const ALL = [
  { kind: "lava-flow", id: "p-lava", x: 1400, width: 200, damagePerSecond: 30, cycle: { periodSeconds: 6, activeSeconds: 2 } },
  { kind: "sinking-sand", id: "p-sand", x: 1700, width: 200, sinkPerSecond: 40, maxSink: 40, damagePerSecond: 8 },
  { kind: "mud-depth-floor", id: "p-mud", x: 2000, width: 150, depth: 0.6 },
  { kind: "wind-gust-zone", id: "p-wind", x: 2200, width: 400, force: 300, cycle: { periodSeconds: 6, activeSeconds: 2 } },
  { kind: "rising-tide", id: "p-tide", x: 2700, width: 300, lowDepth: 0, highDepth: 140, periodSeconds: 20, damagePerSecond: 6 },
  { kind: "tide-pool", id: "p-pool", x: 3050, width: 100, depth: 30 },
  { kind: "swim-channel", id: "p-swim", x: 3200, width: 200, depth: 120 },
  { kind: "steam-updraft", id: "p-steam", x: 1300, width: 80, lift: 600, height: 400 },
  { kind: "low-ceiling", id: "p-roof", x: 1600, width: 100, clearance: 200 },
  { kind: "pressure-plate", id: "p-plate", x: 600, width: 80 },
  { kind: "sealed-door", id: "p-door", x: 760, width: 40, height: 300, plateId: "p-plate" },
  { kind: "enclosure-gate", id: "p-gate", x: 3450, width: 40, height: 260, liftSeconds: 1.5 },
  { kind: "observation-glass", id: "p-glass", x: 3520, width: 60, height: 90 },
  { kind: "pillar-column", id: "p-pillar", x: 520, width: 60, height: 100 },
  { kind: "rope-bridge", id: "p-bridge", x: 4720, width: 200, y: 624, sag: 18 },
  { kind: "canopy-sway", id: "p-canopy", x: 1350, width: 160, y: 380, amplitude: 16, periodSeconds: 4 },
  { kind: "dune-slope", id: "p-dune", x: 4300, width: 300, rise: 120 },
  { kind: "ship-gravlift", id: "p-lift", x: 850, width: 100, height: 290, lift: 600, cycle: { periodSeconds: 6, activeSeconds: 2 } },
  { kind: "ship-cabin-lift", id: "p-cabin", x: 1050, width: 90, rise: 262, periodSeconds: 14, travelSeconds: 4, dwellSeconds: 3, phase: 0 },
  { kind: "vacuum-leak", id: "p-leak", x: 3640, width: 120, height: 240, force: -350, damagePerSecond: 17,
    cycle: { periodSeconds: 10, activeSeconds: 9 }, sealPlateId: "p-repair" },
  { kind: "pressure-plate", id: "p-repair", x: 3850, width: 60 },
];

test("every primitive kind is listed and a level using all of them validates", () => {
  assert.deepEqual([...m.HUNT_TERRAIN_PRIMITIVE_KINDS_V1].sort(), [...new Set(ALL.map((p) => p.kind))].sort());
  assert.deepEqual(errorsOf(level(ALL)), []);
});

test("a mapped Amengi door never authorizes other terrain in FPS, even a second unpaired plate", () => {
  const pair = ALL.filter(p => p.id === "p-plate" || p.id === "p-door");
  const mapped = parts => m.mappedHuntGatesV1({ ...level(parts), authoredScene: { missionKey: "AME-P-M05" } });
  assert.equal(mapped(pair), true);
  for (const p of ALL) if (!pair.includes(p)) assert.equal(mapped([...pair, p]), false, p.kind);
});

test("malformed primitives are reported, never thrown", () => {
  const has = (primitives, pattern, worldExtra) => {
    const errors = errorsOf(level(primitives, worldExtra));
    assert.ok(errors.some((error) => pattern.test(error)), JSON.stringify(errors));
  };
  has([{ kind: "quicksand", id: "q", x: 1000, width: 100 }], /primitive/);
  has([{ kind: "lava-flow", id: "q", x: 1000, width: 100, damagePerSecond: 500 }], /lava-flow/);
  has([{ kind: "lava-flow", id: "q", x: 150, width: 200, damagePerSecond: 20 }], /too close to the spawn/);
  has([{ kind: "sealed-door", id: "d", x: 1000, width: 40, height: 300, plateId: "nowhere" }], /plate/);
  // A plate behind its door (further from the spawn) would lock the hunter out.
  has([{ kind: "pressure-plate", id: "pl", x: 1200, width: 80 }, { kind: "sealed-door", id: "d", x: 1000, width: 40, height: 300, plateId: "pl" }], /plate/);
  has([{ kind: "low-ceiling", id: "c", x: 900, width: 300, clearance: 200 }], /low-ceiling/); // the gantry at y 470 sits under it
  has([{ kind: "pillar-column", id: "c", x: 2000, width: 60, height: 300 }], /pillar-column/);
  has([{ kind: "tide-pool", id: "a", x: 2000, width: 100, depth: 30 }, { kind: "tide-pool", id: "a", x: 2400, width: 100, depth: 30 }], /duplicate/);
  has([{ kind: "mud-depth-floor", id: "m", x: 2000, width: 300, depth: 0.5 }], /pit/,
    { pits: [{ id: "gap", x: 2100, width: 160, damage: 10, lethal: false }] });
});

test("bridges, canopies and pillars become platforms of the resolved world; the fingerprint follows the primitives", () => {
  const world = m.resolveHuntWorldV1(HOST, { version: 1 }, level(ALL));
  const bridge = world.platforms.find((p) => p.id === "p-bridge--bridge");
  const canopy = world.platforms.find((p) => p.id === "p-canopy--canopy");
  const pillar = world.platforms.find((p) => p.id === "p-pillar--pillar");
  assert.equal(bridge.collision, "one-way");
  assert.equal(bridge.y, FLOOR); // deck flush with the floor line: a walking hunter steps onto it
  assert.equal(canopy.collision, "one-way");
  assert.equal(pillar.collision, "solid");
  assert.equal(pillar.y, FLOOR - 100);
  assert.notEqual(m.huntCustomLevelFingerprintV1(level(ALL)), m.huntCustomLevelFingerprintV1(level(ALL.slice(1))));
  assert.equal(m.huntCustomLevelFingerprintV1(level(null)), m.huntCustomLevelFingerprintV1(level(null)));
});

test("lava-flow burns a hunter on the floor only while its cycle is active", () => {
  const lava = [ALL[0]];
  const s = m.createHuntTerrainStateV1();
  assert.equal(step(s, lava, body(1500), 1).damagePerSecond, 30);
  assert.equal(step(s, lava, body(1500), 4).damagePerSecond, 0);
  assert.equal(step(s, lava, body(1500, { grounded: false, y: FLOOR - 300 }), 1).damagePerSecond, 0);
  assert.equal(step(s, lava, body(1000), 1).damagePerSecond, 0);
});

test("sinking-sand swallows a standing hunter, slows and weakens the jump, hurts at full depth, and lets go when they jump", () => {
  const sand = [ALL[1]];
  let s = m.createHuntTerrainStateV1();
  let frame = step(s, sand, body(1800));
  assert.ok(frame.state.sink > 0 && frame.movementMultiplier < 1 && frame.jumpMultiplier < 1);
  for (let i = 0; i < 120; i += 1) { frame = step(frame.state, sand, body(1800)); }
  assert.equal(frame.state.sink, 40);
  assert.equal(frame.damagePerSecond, 8);
  const stuck = frame.movementMultiplier;
  assert.ok(stuck <= 0.4, String(stuck));
  for (let i = 0; i < 30; i += 1) frame = step(frame.state, sand, body(1800, { grounded: false, y: FLOOR - 200 }));
  assert.equal(frame.state.sink, 0);
});

test("a wind gust pushes only during its gust window and twice as hard in the air", () => {
  const wind = [ALL[3]];
  const s = m.createHuntTerrainStateV1();
  const ground = step(s, wind, body(2400), 1).pushX;
  const air = step(s, wind, body(2400, { grounded: false, y: FLOOR - 300 }), 1).pushX;
  assert.ok(ground > 0 && air > ground);
  assert.equal(step(s, wind, body(2400), 4).pushX, 0);
  assert.ok(step(s, wind, body(2400), 0).events.includes("gust"));
});

test("a rising tide slows more as it rises and drowns at high water", () => {
  const tide = [ALL[4]];
  const s = m.createHuntTerrainStateV1();
  assert.equal(m.huntTerrainTideLevelV1(ALL[4], 0), 0);
  assert.equal(m.huntTerrainTideLevelV1(ALL[4], 10), 140);
  const low = step(s, tide, body(2800), 0);
  const mid = step(s, tide, body(2800), 5);
  const high = step(s, tide, body(2800), 10);
  assert.equal(low.movementMultiplier, 1);
  assert.ok(high.movementMultiplier < mid.movementMultiplier && mid.movementMultiplier < 1);
  assert.equal(high.damagePerSecond, 6);
  assert.equal(mid.damagePerSecond, 0);
});

test("a steam updraft lifts while active and only inside its column; a low ceiling caps the hunter under it", () => {
  const s = m.createHuntTerrainStateV1();
  assert.equal(step(s, [ALL[7]], body(1340)).liftSpeed, 600);
  assert.equal(step(s, [ALL[7]], body(1340, { y: FLOOR - 116 - 500, grounded: false })).liftSpeed, null);
  assert.equal(step(s, [ALL[7]], body(1200)).liftSpeed, null);
  assert.equal(step(s, [ALL[8]], body(1650)).ceilingY, FLOOR - 200);
  assert.equal(step(s, [ALL[8]], body(1800)).ceilingY, null);
});

test("a sealed door blocks until its plate is pressed, then stays open", () => {
  const pair = [ALL[9], ALL[10]];
  let frame = step(m.createHuntTerrainStateV1(), pair, body(722));
  assert.deepEqual(frame.barriers.map((b) => b.id), ["p-door"]);
  frame = step(frame.state, pair, body(640));
  assert.ok(frame.events.includes("plate-pressed") && frame.events.includes("door-opened"));
  assert.deepEqual(frame.barriers, []);
  frame = step(frame.state, pair, body(1000));
  assert.deepEqual(frame.barriers, []);
  assert.ok(m.huntTerrainOpenProgressV1(frame.state, ALL[10], 5) === 1);
});

test("an enclosure gate lifts when the hunter comes near and blocks until fully lifted; glass always blocks low", () => {
  const gate = [ALL[11]];
  let frame = step(m.createHuntTerrainStateV1(), gate, body(3000), 0);
  assert.deepEqual(frame.barriers.map((b) => b.id), ["p-gate"]);
  frame = step(frame.state, gate, body(3380), 1);
  assert.ok(frame.events.includes("gate-opened"));
  assert.deepEqual(frame.barriers.map((b) => b.id), ["p-gate"]);
  frame = step(frame.state, gate, body(3380), 2.6);
  assert.deepEqual(frame.barriers, []);
  const glass = step(m.createHuntTerrainStateV1(), [ALL[12]], body(3400)).barriers;
  assert.deepEqual(glass, [{ id: "p-glass", x: 3520, width: 60, topY: FLOOR - 90 }]);
});

test("a swaying canopy carries a hunter standing on it; dunes drag uphill only; mud and tide pools slow", () => {
  const canopy = ALL[15];
  const onCanopy = body(1430, { y: canopy.y - 116 });
  const carried = step(m.createHuntTerrainStateV1(), [canopy], onCanopy, 0.1);
  assert.ok(Math.abs(carried.carryX) > 0);
  assert.equal(step(m.createHuntTerrainStateV1(), [canopy], body(1430), 0.1).carryX, 0);
  const s = m.createHuntTerrainStateV1();
  assert.ok(step(s, [ALL[16]], body(4400, { velocityX: 200 })).movementMultiplier < 1);
  assert.equal(step(s, [ALL[16]], body(4400, { velocityX: -200 })).movementMultiplier, 1);
  assert.ok(step(s, [ALL[2]], body(2050)).movementMultiplier < 1);
  assert.ok(step(s, [ALL[5]], body(3100)).movementMultiplier < 1);
  const swim = step(s, [ALL[6]], body(3300, { grounded: false, y: FLOOR - 200 }));
  assert.ok(swim.fallCap !== null && swim.movementMultiplier < 1);
});

test("HuntCanvas wires the primitives behind a hosted-level guard and skips the derived platforms in the ledge pass", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  assert.match(source, /if \(state\.customLevel\?\.terrain\?\.primitives\) stepHuntCustomTerrainV1\(/);
  assert.match(source, /--\(bridge\|canopy\|pillar\)\$/);
  assert.match(source, /drawHuntTerrainPrimitivesBackV1\(/);
  assert.match(source, /drawHuntTerrainPrimitivesFrontV1\(/);
  assert.match(source, /data-hunt-terrain-open/);
});

test("Homeworld regions turn every wantsPrimitive hook into level primitives, and every region stays valid", () => {
  const regions = ["ash-marches", "glass-desert", "pillar-jungle", "luminous-marshes", "storm-chain", "leviathan-coast",
    "thermal-caves", "first-city-ruins", "forbidden-reserve"];
  for (const regionId of regions) {
    for (const seed of [1, 7, 42, 99, 1234, 0xbeef]) {
      const hunt = m.createHomeworldRegionHuntV1({ regionId, seed });
      if (!hunt) continue;
      assert.deepEqual(hunt.errors, [], `${regionId}#${seed}`);
      const kinds = new Set((hunt.level.terrain?.primitives ?? []).map((p) => p.kind));
      for (const segment of hunt.briefing.terrain) {
        for (const wanted of segment.wantsPrimitive) {
          assert.ok(kinds.has(wanted), `${regionId}#${seed} ${segment.kind} wants ${wanted}`);
        }
      }
    }
  }
});
