import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Exercise the real Canvas projectile loop and archive implementation. Only
// expose existing functions to this harness; do not substitute a combat model.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(canvasUrl, "utf8");
const built = await build({
  stdin: {
    contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
      export { makeGameState, updateProjectiles, resultFor, captureCheckpoint,
        serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint };
      export { defaultSave } from "./save";
      export { createShipBoardingV1, shipBoardingOutcomeV1 } from "./systems/shipBoardingV1";
      export { prepareBoardingReturnV2 } from "./systems/shipBoardingResolutionV2";
      export { hurtBoardingCaptiveV12, stepBoardingCaptivesV10,
        stepBoardingReturnCaptivesV10 } from "./systems/shipBoardingCaptivesV10";
      export const parseTestJson = text => JSON.parse(text);
    `,
    resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
    sourcefile: fileURLToPath(canvasUrl), loader: "tsx",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, {
  module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true },
  navigator: { getGamepads: () => [] },
});
const runtime = mod.exports;
const save = runtime.defaultSave("2026-12-08T10:00:00.000Z");
const barge = Array.from({ length: 64 }, (_, seed) => runtime.createShipBoardingV1({
  direction: "attack", shipClassId: "barge-ecorcheuse", seed: seed + 1, approach: "stealth",
})).find(ship => ship.errors.length === 0 && ship.captivesV10.length === 1);
assert.ok(barge, "the fixture uses a real authored cargo-bay captive");

function makeState({ crew = false, isolate = true } = {}) {
  const state = runtime.makeGameState(barge.mission, save.loadout, save.inventory,
    "hunter", save.appearance, false, false, barge.encounterRun, save.exploration,
    crew ? runtime.parseTestJson('{"version":1,"method":"ship","team":"triad","memberIds":["karhek","saketh"]}') : undefined,
    crew ? "boarding-v12-projectile-test" : undefined,
    undefined, barge.level, undefined, barge.captivesV10);
  if (isolate) {
    // Controlled collision geometry, with the actual actors and projectile loop.
    state.world = { ...state.world, covers: [], platforms: [], hazards: [] };
    Object.assign(state.boardingCaptivesV10[0], {
      x: 300, y: state.world.floorY - 94, velocityX: 0, velocityY: 0, grounded: true,
    });
  }
  state.player.x = isolate ? 900 : 0;
  state.player.y = state.world.floorY - state.player.height;
  state.player.invulnerability = 0;
  for (const [index, member] of state.insertion.companions.entries()) {
    member.x = 700 + index * 700;
    member.y = state.world.floorY - member.height;
    member.invulnerability = 0;
  }
  state.projectiles = [];
  return state;
}

function shot(state, changes = {}) {
  const captive = state.boardingCaptivesV10?.[0];
  return {
    id: state.nextProjectileId++, x: 100,
    y: captive ? captive.y + captive.height / 2 : state.player.y + state.player.height / 2,
    velocityX: 10_000, velocityY: 0, radius: 5, damage: 17,
    hostile: true, color: "#78e5ff", life: 2.2, source: "enemy",
    weaponId: null, coverGraceSeconds: 0, ...changes,
  };
}

function fire(state, changes = {}) {
  state.projectiles.push(shot(state, changes));
  runtime.updateProjectiles(state, barge.mission, .1);
}

test("V12 real hostile sweeps wound restrained and freed captives once", () => {
  for (const status of ["restrained", "freed"]) {
    const state = makeState();
    const captive = state.boardingCaptivesV10[0];
    captive.status = status;
    const hunterHealth = state.player.health;
    fire(state);
    assert.equal(captive.health, 43);
    assert.equal(captive.status, status);
    assert.equal(state.boardingCaptivesV10[0], captive, "the witnessed body is not replaced");
    assert.equal(state.player.health, hunterHealth, "the same shot cannot also hit the hunter");
    assert.equal(state.projectiles.length, 0);
    runtime.updateProjectiles(state, barge.mission, .1);
    assert.equal(captive.health, 43, "a consumed projectile never damages twice");
  }
});

test("V12 a captive on another deck is outside the actual projectile sweep", () => {
  const state = makeState();
  const captive = state.boardingCaptivesV10[0];
  captive.y -= 210;
  const before = state.player.health;
  fire(state, { y: state.player.y + state.player.height / 2 });
  assert.equal(captive.health, 60);
  assert.equal(state.player.health, before - 17);
});

test("V12 thin cover and solid structure stop fire before the captive", () => {
  for (const kind of ["cover", "solid"]) {
    const state = makeState();
    const wall = { id: "test-wall", x: 200, y: 450, width: 4, height: 174 };
    if (kind === "cover") state.world.covers = [{ ...wall, protection: 1, destructible: false }];
    else state.world.platforms = [{ ...wall, collision: "solid" }];
    const before = state.player.health;
    fire(state);
    assert.equal(state.boardingCaptivesV10[0].health, 60, kind);
    assert.equal(state.player.health, before, kind);
    assert.equal(state.projectiles.length, 0, kind);
  }
});

test("V12 the nearest hunter, companion or captive takes the single impact", () => {
  for (const first of ["hunter", "companion", "captive"]) {
    const state = makeState({ crew: true });
    const bodies = {
      hunter: state.player,
      companion: state.insertion.companions[0],
      captive: state.boardingCaptivesV10[0],
    };
    const before = Object.fromEntries(Object.entries(bodies).map(([id, actor]) => [id, actor.health]));
    bodies[first].x = 180;
    fire(state, { y: state.world.floorY - 45 });
    for (const [id, actor] of Object.entries(bodies))
      assert.equal(actor.health, before[id] - (id === first ? 17 : 0), `${first} in front of ${id}`);
    assert.equal(state.projectiles.length, 0);
  }
});

test("V12 a structure behind the captive cannot absorb the earlier impact", () => {
  const state = makeState();
  state.world.covers = [{ id: "far-cover", x: 500, y: 450, width: 12, height: 174,
    protection: .2, destructible: true }];
  fire(state, { damage: 30 });
  assert.equal(state.boardingCaptivesV10[0].health, 30);
  assert.equal(state.brokenPillarIds.has("far-cover"), false);
  assert.equal(state.projectiles.length, 0);
});

test("V12 an airborne captive hit to zero becomes downed and falls onto the real floor", () => {
  const state = makeState();
  const captive = state.boardingCaptivesV10[0];
  Object.assign(captive, { health: 4, status: "freed", y: 200, velocityX: 100,
    velocityY: 120, grounded: false });
  const before = { kills: state.kills, honor: state.honor, events: state.honorEvents.length, x: captive.x };
  fire(state, { damage: 8 });
  assert.equal(captive.health, 0);
  assert.equal(captive.status, "downed");
  assert.equal(captive.velocityX, 0);
  assert.equal(captive.velocityY, 120, "damage does not freeze vertical motion");
  runtime.stepBoardingCaptivesV10(state.boardingCaptivesV10, state.world, state.player, 0, .1);
  assert.ok(captive.y > 200);
  for (let frame = 1; frame < 60; frame++)
    runtime.stepBoardingCaptivesV10(state.boardingCaptivesV10, state.world, state.player, frame * .1, .1);
  assert.equal(captive.y + captive.height, state.world.floorY);
  assert.equal(captive.grounded, true);
  assert.equal(captive.x, before.x);
  assert.equal(captive.status, "downed");
  assert.equal(state.kills, before.kills);
  assert.equal(state.honor, before.honor);
  assert.equal(state.honorEvents.length, before.events);
});

test("V12 inactive captives follow the native companion non-target contract", () => {
  for (const status of ["downed", "dead"]) {
    const state = makeState();
    const captive = state.boardingCaptivesV10[0];
    Object.assign(captive, { status, health: 0 });
    const before = state.player.health;
    fire(state);
    assert.equal(captive.health, 0);
    assert.equal(captive.status, status);
    assert.equal(state.player.health, before - 17);
  }
});

test("V12 a last-frame airborne casualty keeps falling after the actual return handoff", () => {
  const state = makeState();
  const captive = state.boardingCaptivesV10[0];
  Object.assign(captive, { health: 4, status: "freed", y: 200,
    velocityY: 120, grounded: false });
  fire(state, { damage: 8 });
  const report = runtime.resultFor(state, barge.mission, "hunter", "abandoned");
  const base = runtime.shipBoardingOutcomeV1(report, "attack");
  const escape = runtime.prepareBoardingReturnV2(barge.briefing.decks, barge.briefing.seed,
    "stealth", base.hostileAlertsV2 ?? 0, base.exitVitalsV2,
    base.survivingHostilesV3 ?? [], base.exitPositionV3, 100,
    report.boardingWorldHazardsV5, report.boardingHazardElapsedV5,
    base.boardingCrewWitnessV6, report.boardingWorldGeometryV7,
    report.boardingCaptivesWitnessV10);
  let actors = escape.captivesV10;
  const startX = actors[0].body.x;
  assert.equal(actors[0].status, "downed");
  assert.equal(actors[0].body.y, 200);
  for (let frame = 0; frame < 60; frame++) {
    actors = runtime.stepBoardingReturnCaptivesV10(actors, {
      dt: .1, progress: escape.progress, distance: escape.distance, elapsed: frame * .1,
      player: escape.returnBodyV7, world: escape.returnWorldV7,
      release: false, carry: false, interact: false, atHatch: false, leave: false, armed: false,
    });
    if (frame === 0) assert.ok(actors[0].body.y > 200);
  }
  assert.equal(actors[0].body.x, startX);
  assert.equal(actors[0].body.y + actors[0].body.height, state.world.floorY);
  assert.equal(actors[0].body.grounded, true);
  assert.equal(actors[0].body.climbing, false);
  assert.equal(actors[0].status, "downed");
  assert.equal(actors[0].health, 0);
  const input = {
    dt: .1, progress: escape.progress, distance: escape.distance, elapsed: 6,
    player: escape.returnBodyV7, world: escape.returnWorldV7,
    release: false, carry: true, interact: false, atHatch: false, leave: false, armed: false,
  };
  actors = runtime.stepBoardingReturnCaptivesV10(actors, input);
  assert.equal(actors[0].status, "downed", "a distant hunter cannot pick up the casualty");
  const player = { ...input.player,
    x: startX + actors[0].body.width / 2 - input.player.width / 2,
    y: state.world.floorY - input.player.height, velocityX: 0, velocityY: 0,
    grounded: true, climbing: false,
  };
  actors = runtime.stepBoardingReturnCaptivesV10(actors, { ...input, player });
  assert.equal(actors[0].status, "carried");
  assert.equal(actors[0].health, 0, "nearby carry does not heal or rescue the captive");
  assert.equal(actors[0].id, captive.id);
});

test("V12 ships without a captive preserve the existing hostile projectile path", () => {
  const state = makeState();
  delete state.boardingCaptivesV10;
  const before = state.player.health;
  fire(state);
  assert.equal(state.player.health, before - 17);
  assert.equal(state.projectiles.length, 0);
});

test("V12 does not introduce friendly fire or new damage from invalid values", () => {
  const state = makeState();
  state.enemies = [];
  state.boss.active = false;
  fire(state, { hostile: false, source: "weapon" });
  const captive = state.boardingCaptivesV10[0];
  assert.equal(captive.health, 60);
  assert.equal(state.projectiles.length, 1);
  for (const damage of [0, -1, NaN, Infinity]) {
    assert.equal(runtime.hurtBoardingCaptiveV12(captive, damage), false);
    assert.equal(captive.health, 60);
  }
});

test("V12 actual save, reload, exit witness and return retain captive wounds and identity", () => {
  for (const damage of [17, 100]) {
    const state = makeState({ isolate: false });
    const captive = state.boardingCaptivesV10[0];
    const originalId = captive.id;
    // Start inside this safe body's hit box. Existing muzzle grace applies;
    // no world geometry is rewritten for the archive/resume part of this test.
    fire(state, { x: captive.x + 2, velocityX: 300, damage, coverGraceSeconds: .2 });
    const expectedHealth = Math.max(0, 60 - damage);
    assert.equal(captive.health, expectedHealth);
    const checkpoint = runtime.captureCheckpoint(state, "resume");
    const archive = runtime.serializeActiveHuntCheckpoint(checkpoint, state.nextCheckpointIndex);
    assert.ok(archive);
    // Load in the same realm as the game, as browser JSON.parse does. The save
    // guard deliberately rejects foreign prototypes from a separate Node VM.
    const decoded = runtime.deserializeActiveHuntCheckpoint(runtime.parseTestJson(JSON.stringify(archive)), barge.level);
    assert.ok(decoded, "the real decoder accepts the wounded captive archive");
    const restored = runtime.restoreCheckpoint(makeState({ isolate: false }), decoded.checkpoint, "resume");
    const restoredCaptive = restored.boardingCaptivesV10[0];
    assert.equal(restoredCaptive.id, originalId);
    assert.equal(restoredCaptive.health, expectedHealth);
    assert.equal(restoredCaptive.status, expectedHealth ? "restrained" : "downed");
    assert.equal(restoredCaptive.x, captive.x);
    assert.equal(restoredCaptive.y, captive.y);
    assert.notEqual(restoredCaptive, captive);
    const report = runtime.resultFor(restored, barge.mission, "hunter", "abandoned");
    const witness = report.boardingCaptivesWitnessV10;
    assert.equal(witness.actors.length, 1);
    assert.equal(witness.actors[0].id, originalId);
    assert.equal(witness.actors[0].health, expectedHealth);
    assert.equal(witness.actors[0].status, restoredCaptive.status);
    const base = runtime.shipBoardingOutcomeV1(report, "attack");
    const escape = runtime.prepareBoardingReturnV2(barge.briefing.decks, barge.briefing.seed,
      "stealth", base.hostileAlertsV2 ?? 0, base.exitVitalsV2,
      base.survivingHostilesV3 ?? [], base.exitPositionV3, 100,
      report.boardingWorldHazardsV5, report.boardingHazardElapsedV5,
      base.boardingCrewWitnessV6, report.boardingWorldGeometryV7, witness);
    assert.equal(escape.captivesV10.length, 1);
    assert.equal(escape.captivesV10[0].id, originalId);
    assert.equal(escape.captivesV10[0].health, expectedHealth);
    assert.equal(escape.captivesV10[0].status, restoredCaptive.status);
    assert.equal(escape.captivesV10[0].body.y, restoredCaptive.y);
    assert.equal(escape.captivesV10[0].body.x, state.world.width - restoredCaptive.x - restoredCaptive.width);
  }
});
