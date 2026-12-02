import test from "node:test";
import assert from "node:assert/strict";
import { SOURCE_CHARACTERS_V189, charactersByTierV189, unknownFamiliesV189 } from "../app/game/yautjaSourceTiersV189.ts";
import { PHG_COSMETICS_V189, PHG_OPEN_GAPS_V189 } from "../app/game/phgCosmeticsRecheckV189.ts";

test("V189 : trois paliers, films d'abord, jeux ensuite, comics et figurines en dernier", () => {
  for (const x of SOURCE_CHARACTERS_V189) {
    const expected = x.medium === "film" ? 1 : x.medium === "game" ? 2 : 3;
    assert.equal(x.tier, expected, x.id);
  }
  assert.ok(charactersByTierV189(1).length >= 20);
  assert.ok(charactersByTierV189(2).length >= 10);
  assert.ok(charactersByTierV189(3).length >= 20);
});

test("V189 : aucun contenu PHG dans les paliers hors PHG, IDs uniques", () => {
  const ids = SOURCE_CHARACTERS_V189.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of SOURCE_CHARACTERS_V189) assert.ok(!/hunting grounds/i.test(x.work), x.id);
});

test("V189 : toutes les familles existent dans la matrice V187", () => {
  assert.deepEqual(unknownFamiliesV189(), []);
});

test("V189 : chaque film majeur de la saga est représenté", () => {
  const works = new Set(charactersByTierV189(1).map(x => x.work));
  for (const w of ["Predator", "Predator 2", "Alien vs. Predator", "AVP Requiem", "Predators", "The Predator", "Prey", "Predator: Killer of Killers", "Predator: Badlands"]) assert.ok(works.has(w), w);
});

test("V189 PHG : relevé sourcé, nouveaux éléments identifiés", () => {
  const ids = PHG_COSMETICS_V189.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of PHG_COSMETICS_V189) assert.match(x.source, /^https:\/\//);
  const trophies = PHG_COSMETICS_V189.filter(x => x.kind === "trophy");
  assert.equal(trophies.length, 20); // 14 de lancement + 3 (2.19) + 3 (sept. 2021)
  assert.equal(PHG_COSMETICS_V189.filter(x => x.kind === "weapon").length, 10);
  assert.equal(PHG_COSMETICS_V189.filter(x => x.kind === "equipment").length, 6);
  for (const id of ["armor-crimson", "armor-golden", "mask-platinum", "weapon-obsidian", "trophy-tomahawk"]) assert.ok(ids.includes(id), id);
  assert.ok(PHG_OPEN_GAPS_V189.length >= 3);
});
