import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { SHIP_LEVEL_ART_V22: kit } = qa.load("app/game/shipInteriorV22.ts");
const { drawShipBoardingStructureV22: draw } = qa.load("app/game/shipBoardingInteriorDrawV5.ts");
const { createDeepShipBoardingV5 } = qa.load("app/game/systems/shipBoardingInteriorsV5.ts");
const images = Object.fromEntries([kit.floorEdge, kit.gantry, kit.serviceLadder].map(art =>
  [art.src, { naturalWidth: art.sourceWidth, naturalHeight: art.sourceHeight }]));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} expected near ${b}`);

function render(target, cameraX = 0, viewportWidth = 1280, bank = images) {
  const tiles = [];
  const context = {
    drawImage(image, sx, sy, sw, sh, x, y, width, height) {
      near(sw / sh, width / height);
      tiles.push({ image, sx, sy, sw, sh, x, y, width, height });
    },
  };
  const handled = draw(context, bank, target, cameraX, viewportWidth);
  return { handled, tiles };
}

test("V22 skins follow floor, catwalks and ladder ends in both native boarding directions", () => {
  for (const direction of ["attack", "defence"]) {
    const { level: { world } } = createDeepShipBoardingV5({
      direction, shipClassId: "escorte-coloniale", seed: 145, enemyName: "Escorte",
    });
    const ladders = world.climbables.filter(zone => zone.kind === "ladder");
    assert.ok(ladders.length && world.platforms.length);
    for (const target of [...world.surfaces, ...world.platforms, ...ladders]) {
      const vertical = target.kind === "ladder";
      const art = vertical ? kit.serviceLadder : target.collision ? kit.gantry : kit.floorEdge;
      const { handled, tiles } = render(target, target.x, target.width);
      assert.ok(handled && tiles.length > 0, target.id);
      let edge = vertical ? world.floorY : target.x;
      for (const tile of tiles) {
        assert.equal(tile.image, images[art.src]);
        const bounds = art.alphaBounds;
        near(tile.sx, bounds.x);
        near(tile.sy + tile.sh, bounds.y + bounds.height);
        assert.ok(tile.sw > 0 && tile.sw <= bounds.width + 1e-6 && tile.sh > 0 && tile.sh <= bounds.height + 1e-6);
        if (vertical) {
          near(tile.y + tile.height, edge);
          near(tile.x, target.x);
          near(tile.width, target.width);
          edge = tile.y;
        } else {
          near(tile.x, edge);
          near(tile.y, target.collision ? target.y : world.floorY);
          near(tile.height, art.height);
          edge = tile.x + tile.width;
        }
      }
      near(edge, vertical ? target.y : target.x + target.width);
    }
  }
});

test("scrolling keeps metal joints fixed and skips invisible tiles", () => {
  const deck = { x: 0, y: 616, width: 8400, height: 8, material: "metal" };
  const full = render(deck, 0, deck.width).tiles;
  const partial = render(deck, 3724, 1024).tiles;
  assert.deepEqual(partial, full.filter(t => t.x + t.width > 3724 && t.x < 4748));
  assert.deepEqual(render(deck, 8500), { handled: true, tiles: [] });
});

test("the native fallback remains available for chains, solid geometry and missing or invalid textures", () => {
  const ladder = { x: 100, y: 362, width: 34, height: 262, kind: "ladder" };
  const fallback = { handled: false, tiles: [] };
  assert.deepEqual(render({ ...ladder, kind: "chain" }), fallback);
  const ledge = { x: 100, y: 362, width: 175, height: 22, material: "metal", collision: "solid" };
  assert.deepEqual(render(ledge), fallback);
  assert.deepEqual(render({ ...ledge, material: "stone", collision: "one-way" }), fallback);
  assert.deepEqual(render(ladder, 0, 1280, {}), fallback);
  assert.deepEqual(render(ladder, 0, 1280, { [kit.serviceLadder.src]: { naturalWidth: 1, naturalHeight: 1 } }), fallback);
});
