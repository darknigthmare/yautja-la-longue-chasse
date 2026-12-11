import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => JSON.parse(readFileSync(new URL(`../../app/game/data/${name}`, import.meta.url), "utf8"));
export const baseProducedArsenalSourceV329 = read("producedArsenal.json");
export const comicsProducedArsenalSourceV329 = read("spidermanSkinnerArsenalV1.json");
export const composedProducedArsenalSourceV329 = {
  ...baseProducedArsenalSourceV329,
  entries: [...baseProducedArsenalSourceV329.entries, ...comicsProducedArsenalSourceV329.entries],
  assets: [...baseProducedArsenalSourceV329.assets, ...comicsProducedArsenalSourceV329.assets],
};

/** The original source catalogue and the separate six-model lot both survive compilation. */
export function assertProducedArsenalSourceCompositionV329(api) {
  assert.equal(baseProducedArsenalSourceV329.entries.length, 236);
  assert.equal(baseProducedArsenalSourceV329.assets.length, 259);
  assert.deepEqual(comicsProducedArsenalSourceV329.entries.map(entry => entry.id).sort(), [
    "spiderman-hunter-01-wristblades", "spiderman-hunter-02-multiblade", "spiderman-hunter-03-polearm",
    "spiderman-skinner-curved-hand-blade", "spiderman-skinner-sword", "spiderman-skinner-wristblade",
  ]);
  assert.equal(comicsProducedArsenalSourceV329.assets.length, 9);
  const expectedEntries = composedProducedArsenalSourceV329.entries.map(entry => entry.id).sort();
  const expectedAssets = composedProducedArsenalSourceV329.assets.map(asset => asset.id).sort();
  assert.equal(new Set(expectedEntries).size, 242, "neither source may shadow another model");
  assert.equal(new Set(expectedAssets).size, 268, "neither source may shadow another image");
  assert.deepEqual(api.PRODUCED_ARSENAL.map(entry => entry.id).sort(), expectedEntries);
  assert.deepEqual(api.PRODUCED_ARSENAL_ASSETS.map(asset => asset.id).sort(), expectedAssets);
}
