import test from "node:test";
import assert from "node:assert/strict";
import { RECHECK_ADDITIONS_V194, GAME_CHARACTERS_2010S_V194 } from "../app/game/gameCharacterParts2010sV194.ts";
import { GAME_CHARACTERS_PRE2000_V191 } from "../app/game/gameCharacterPartsV191.ts";
import { GAME_CHARACTERS_2000S_V192 } from "../app/game/gameCharacterParts2000sV192.ts";

const all = [...GAME_CHARACTERS_PRE2000_V191, ...GAME_CHARACTERS_2000S_V192, ...RECHECK_ADDITIONS_V194, ...GAME_CHARACTERS_2010S_V194];
test("V194 : IDs uniques sur tous les lots jeux, 26 familles", () => {
  const ids = all.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of all) assert.equal(Object.keys(c.parts).length, 26);
});
test("V194 : lot 2c sans PHG, à partir de 2010", () => {
  for (const c of GAME_CHARACTERS_2010S_V194) { assert.ok(c.year >= 2010); assert.ok(!/hunting grounds/i.test(c.game)); }
});
test("V194 : skins multijoueur AvP2 (4 classes) et AvP 2010 (8 skins)", () => {
  assert.equal(RECHECK_ADDITIONS_V194.filter(c => c.id.startsWith("game-2001-avp2-mp")).length, 4);
  assert.equal(GAME_CHARACTERS_2010S_V194.find(c => c.id === "game-2010-avp-dark").colorVariants.length, 8);
});
