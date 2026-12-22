// Hosted-level terrain barriers hold hostiles (V1.2): closed sealed doors and enclosure gates,
// observation glass, and low ceilings for bodies taller than the clearance. Pure logic in
// huntCustomRuntimeV1.ts; HuntCanvas applies it after the regular-enemy update, hosted levels only.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: { contents: "export * from './app/game/systems/huntCustomRuntimeV1';", resolveDir: root },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const FLOOR = 624;
const PLATE = { kind: "pressure-plate", id: "b-plate", x: 600, width: 80 };
const DOOR = { kind: "sealed-door", id: "b-door", x: 760, width: 40, height: 300, plateId: "b-plate" };
const GATE = { kind: "enclosure-gate", id: "b-gate", x: 3450, width: 40, height: 260, liftSeconds: 1.5 };
const GLASS = { kind: "observation-glass", id: "b-glass", x: 3520, width: 60, height: 90 };
const ROOF = { kind: "low-ceiling", id: "b-roof", x: 1600, width: 100, clearance: 200 };
/** Factory: a hostile standing on the floor, `width` × `height`, left edge at `x`. */
const foe = (x, height = 120, width = 80, extra = {}) => ({ x, y: FLOOR - height, width, height, ...extra });
const barriers = (primitives, state = m.createHuntTerrainStateV1(), elapsed = 0) =>
  m.huntTerrainEnemyBarriersV1(state, primitives, FLOOR, elapsed);

test("a closed sealed door holds a hostile walking into it, on the side it came from", () => {
  const list = barriers([PLATE, DOOR]);
  assert.deepEqual(list.map((b) => b.id), ["b-door"]);
  const fromLeft = m.huntTerrainHoldBodyV1(foe(700), 670, list);
  assert.deepEqual(fromLeft, { x: DOOR.x - 80, heldBy: "b-door" });
  const fromRight = m.huntTerrainHoldBodyV1(foe(790), 820, list);
  assert.deepEqual(fromRight, { x: DOOR.x + DOOR.width, heldBy: "b-door" });
});

test("an opened sealed door lets hostiles through, like the hunter", () => {
  const opened = m.stepHuntTerrainV1(m.createHuntTerrainStateV1(), [PLATE, DOOR],
    { body: { x: 604, y: FLOOR - 116, width: 72, height: 116, grounded: true, velocityX: 0 }, floorY: FLOOR, elapsed: 2, deltaSeconds: 1 / 60 }).state;
  assert.deepEqual(barriers([PLATE, DOOR], opened, 2), []);
  assert.deepEqual(m.huntTerrainHoldBodyV1(foe(700), 670, barriers([PLATE, DOOR], opened, 2)), { x: 700, heldBy: null });
});

test("an unpowered door ignores its plate, opens when power returns, and never recloses an acquired opening", () => {
  const input = { body: { x: 604, y: FLOOR - 116, width: 72, height: 116, grounded: true, velocityX: 0 },
    floorY: FLOOR, elapsed: 2, deltaSeconds: 1 / 60 };
  const offline = m.stepHuntTerrainV1(m.createHuntTerrainStateV1(), [PLATE, DOOR],
    { ...input, unpoweredDoorIds: [DOOR.id] });
  assert.ok(offline.state.pressedPlateIds.includes(PLATE.id), "the physical plate is still pressed");
  assert.equal(offline.state.openedAt[DOOR.id], undefined, "its unpowered motor does not open");
  assert.deepEqual(barriers([PLATE, DOOR], offline.state, 2).map(barrier => barrier.id), [DOOR.id]);
  const restored = m.stepHuntTerrainV1(offline.state, [PLATE, DOOR], { ...input, elapsed: 3 });
  assert.equal(restored.state.openedAt[DOOR.id], 3);
  const cutAgain = m.stepHuntTerrainV1(restored.state, [PLATE, DOOR], { ...input, elapsed: 4, unpoweredDoorIds: [DOOR.id] });
  assert.equal(cutAgain.state.openedAt[DOOR.id], 3);
  assert.deepEqual(barriers([PLATE, DOOR], cutAgain.state, 4), []);
});

test("an enclosure gate holds hostiles until fully lifted", () => {
  const state = { ...m.createHuntTerrainStateV1(), openedAt: { "b-gate": 1 } };
  assert.deepEqual(barriers([GATE], m.createHuntTerrainStateV1(), 0).map((b) => b.id), ["b-gate"]);
  assert.equal(m.huntTerrainHoldBodyV1(foe(3400), 3360, barriers([GATE], state, 2)).heldBy, "b-gate");
  assert.equal(m.huntTerrainHoldBodyV1(foe(3400), 3360, barriers([GATE], state, 2.6)).heldBy, null);
});

test("observation glass holds a hostile on the floor; one passing above its top is not held", () => {
  const list = barriers([GLASS]);
  assert.deepEqual(m.huntTerrainHoldBodyV1(foe(3480), 3430, list), { x: GLASS.x - 80, heldBy: "b-glass" });
  const above = foe(3480, 120, 80, { y: FLOOR - 90 - 130 });
  assert.deepEqual(m.huntTerrainHoldBodyV1(above, 3430, list), { x: 3480, heldBy: null });
});

test("a low ceiling holds only hostiles taller than its clearance", () => {
  const list = barriers([ROOF]);
  assert.deepEqual(list.map((b) => b.id), ["b-roof"]);
  const tall = m.huntTerrainHoldBodyV1(foe(1560, 260, 120), 1500, list);
  assert.deepEqual(tall, { x: ROOF.x - 120, heldBy: "b-roof" });
  assert.deepEqual(m.huntTerrainHoldBodyV1(foe(1560, 180, 80), 1500, list), { x: 1560, heldBy: null });
  // Exactly the clearance still fits.
  assert.equal(m.huntTerrainHoldBodyV1(foe(1560, ROOF.clearance, 80), 1500, list).heldBy, null);
  // A tall body coming from the right goes back to the right.
  assert.deepEqual(m.huntTerrainHoldBodyV1(foe(1650, 260, 120), 1720, list), { x: ROOF.x + ROOF.width, heldBy: "b-roof" });
});

test("no barrier, no change; the hunter's own barrier list is unchanged (no low ceiling in it)", () => {
  assert.deepEqual(m.huntTerrainHoldBodyV1(foe(900), 880, []), { x: 900, heldBy: null });
  const frame = m.stepHuntTerrainV1(m.createHuntTerrainStateV1(), [ROOF, GLASS],
    { body: { x: 100, y: FLOOR - 116, width: 72, height: 116, grounded: true, velocityX: 0 }, floorY: FLOOR, elapsed: 0, deltaSeconds: 1 / 60 });
  assert.deepEqual(frame.barriers.map((b) => b.id), ["b-glass"]);
});

test("HuntCanvas holds regular hostiles at barriers after their update, only on hosted levels with primitives", async () => {
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const loop = source.indexOf("updateRegularEnemy(state, enemy, mission, delta, assets);");
  assert.ok(loop > 0);
  const hook = source.indexOf("huntTerrainEnemyBarriersV1(", loop);
  assert.ok(hook > loop && hook - loop < 1200, "hook right after the regular-enemy update");
  assert.match(source.slice(loop - 400, hook), /state\.customLevel\?\.terrain\?\.primitives/);
  assert.match(source, /huntTerrainHoldBodyV1\(/);
});
