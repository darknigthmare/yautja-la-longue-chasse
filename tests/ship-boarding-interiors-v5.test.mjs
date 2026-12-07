import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const interiors = qa.load("app/game/systems/shipBoardingInteriorsV5.ts");
const v1 = qa.load("app/game/systems/shipBoardingV1.ts");
const validator = qa.load("app/game/systems/huntCustomLevelV1.ts");
const planValidation = qa.load("app/game/systems/shipInteriorPlanV5.ts");
const CLASSES = v1.shipBoardingClassIdsV1();

test("every ship class and attack/defence mode produces a complete authored internal 2D plan", () => {
  for (const shipClassId of CLASSES)
    for (const direction of ["attack", "defence"])
      for (const seed of [0, 1, 7, 42, 1337]) {
        const label = shipClassId + "/" + direction + "/" + seed;
        const request = { direction, shipClassId, seed, enemyName: "Navire d'essai" };
        const boarding = interiors.createDeepShipBoardingV5(request);
        assert.equal(boarding.briefing.shipClassId, shipClassId);
        assert.equal(boarding.interior.direction, direction);
        assert.equal(boarding.interior.width, boarding.level.world.width);
        assert(boarding.interior.rooms.length >= 7, label);
        assert.deepEqual(planValidation.validateShipInteriorPlanV5(boarding.interior), [], label);
        assert.deepEqual(boarding.errors, [], label + ": " + boarding.errors.join("; "));
        assert.deepEqual(validator.validateHuntCustomLevelV1(boarding.level, {
          ...boarding.host, waveIds: boarding.mission.enemyWaves.map(w => w.id),
        }), [], label);
        assert.equal(boarding.level.shipInterior, boarding.interior);
        const base = v1.createShipBoardingV1(request);
        assert.equal(base.level.world.width, boarding.level.world.width);
        assert(boarding.level.world.platforms.length >= base.level.world.platforms.length, label);
        assert(boarding.level.world.climbables.length >= base.level.world.climbables.length, label);
        assert(boarding.level.world.covers.length >= base.level.world.covers.length, label);
        assert(!boarding.level.world.platforms.some(p => p.collision === "solid"),
          "Boarding should not create permanently locked passages");
        assert(boarding.interior.fixtures.some(item => item.kind === "sensor" || item.kind === "holo-console"));
        assert(boarding.interior.doorways.every(door => door.locked === false));
        assert(interiors.createDeepShipBoardingV5(request) === boarding, "stable resumed room identity");
      }
});

test("rooms and functional navigation geometry reference genuine source decks, not impossible teleportation", () => {
  for (const shipClassId of CLASSES) {
    const boarding = interiors.createDeepShipBoardingV5({
      direction: "attack", shipClassId, seed: 145, enemyName: "Navire de contrôle",
    });
    let cursor = 0;
    for (const room of boarding.interior.rooms) {
      assert.equal(room.startX, cursor);
      cursor += room.width;
      assert(boarding.briefing.decks.some(deck => deck.kind === room.sourceDeck));
    }
    assert.equal(cursor, boarding.level.world.width);
    for (const ladder of boarding.level.world.climbables) {
      assert.equal(ladder.y + ladder.height, boarding.level.world.floorY);
      assert(boarding.level.world.platforms.some(p =>
        p.y === ladder.y && ladder.dismounts[0].x >= p.x &&
        ladder.dismounts[0].x <= p.x + p.width), ladder.id);
    }
    assert(boarding.level.world.surfaces.some(s =>
      s.x === 0 && s.width === boarding.level.world.width));
  }
});

test("the base V1 contract remains byte-for-byte identical for older saves", () => {
  const request = {
    direction: "attack", shipClassId: CLASSES[0], seed: 53, enemyName: "Vieux navire",
  };
  const old = v1.createShipBoardingV1(request);
  const oldString = JSON.stringify(old.level);
  const enhanced = interiors.createDeepShipBoardingV5(request);
  assert.notStrictEqual(old.level, enhanced.level);
  assert.equal(JSON.stringify(v1.createShipBoardingV1(request).level), oldString);
  assert.equal(old.level.shipInterior, undefined);
  assert.equal(enhanced.interior.version, 1);
});

test("HuntCanvas now renders V5 interiors and real route boarding uses the enhanced factory", () => {
  const hunt = fs.readFileSync("app/game/HuntCanvas.tsx", "utf8");
  const board = fs.readFileSync("app/game/ShipBoardingV1.tsx", "utf8");
  const level = fs.readFileSync("app/game/systems/huntCustomLevelV1.ts", "utf8");
  const renderer = fs.readFileSync("app/game/shipBoardingInteriorDrawV5.ts", "utf8");
  assert.match(hunt, /drawShipBoardingInteriorV5/);
  assert.match(hunt, /state\.customLevel\?\.shipInterior/);
  assert.match(board, /createDeepShipBoardingV5/);
  assert.match(board, /data-boarding-interior-v5/);
  assert.match(level, /validateShipInteriorPlanV5/);
  assert.match(renderer, /case "trophy-case"/);
  assert.match(renderer, /case "reactor-core"/);
  assert.match(renderer, /case "shuttle"/);
});
