import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { BIOMASK_EDITIONS, EQUIPPABLE_BIOMASK_EDITIONS, findBiomaskEdition } from "../app/game/biomaskEditions.ts";

test("each new edition preserves its own named views and only complete face sprites can be equipped", () => {
  assert.ok(BIOMASK_EDITIONS.length > 0);
  assert.equal(new Set(BIOMASK_EDITIONS.map(item => item.key)).size, BIOMASK_EDITIONS.length);
  for (const item of BIOMASK_EDITIONS) {
    assert.ok(item.views.length > 0, item.key);
    assert.equal(new Set(item.views.map(view => view.view)).size, item.views.length);
    for (const frame of item.views) {
      assert.match(frame.file, /^\/game\//);
      assert.ok(existsSync("public" + frame.file), frame.file);
    }
    if (item.face && item.placement) {
      assert.ok(existsSync("public" + item.face), item.face);
      assert.ok(item.placement.width > 0 && item.placement.height > 0);
      assert.equal(findBiomaskEdition(item.key), item);
    } else {
      assert.equal(findBiomaskEdition(item.key), undefined);
    }
  }
  assert.equal(findBiomaskEdition("mask-edition-inconnue"), undefined);
  assert.equal(findBiomaskEdition("jungle"), undefined);
  assert.ok(EQUIPPABLE_BIOMASK_EDITIONS.every(item => item.face && item.placement));
});

test("archives keep their distinct medium, representations, source and actual image paths", () => {
  const models = JSON.parse(readFileSync("public/game/customisation/biomasks/archives.json", "utf8"));
  assert.equal(new Set(models.map(model => model.id)).size, models.length);
  for (const model of models) {
    assert.ok(model.category && model.provenance && model.source, model.id);
    assert.equal(model.editions.length, 3, model.id);
    for (const edition of model.editions) assert.ok(existsSync("public" + edition.file), edition.file);
  }
  const figurine = models.find(model => model.id === "neca-machiko-series-18-2017");
  assert.equal(figurine?.category, "Figurines NECA");
  assert.ok(models.some(model => model.category === "Créations du jeu" && !model.id.startsWith("neca-")));
});

test("paired wearable editions share the same placement and raster canvas", () => {
  const byModel = new Map(BIOMASK_EDITIONS.filter(item => item.edition === "oldschool")
    .map(item => [item.id, item]));
  assert.ok(byModel.size > 0);
  for (const [id, homage] of byModel) {
    const game = BIOMASK_EDITIONS.find(item => item.id === id && item.edition === "jeu");
    assert.ok(game?.rig && homage.rig, id);
    assert.deepEqual(game.placement, homage.placement, id);
    const gameHeader = readFileSync("public" + game.rig).subarray(0, 26);
    const homageHeader = readFileSync("public" + homage.rig).subarray(0, 26);
    assert.equal(gameHeader.readUInt32BE(20), 192, id);
    assert.deepEqual(gameHeader.subarray(16, 24), homageHeader.subarray(16, 24), id);
  }
});
