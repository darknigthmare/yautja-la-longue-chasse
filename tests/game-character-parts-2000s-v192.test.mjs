import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CHARACTERS_2000S_V192 } from "../app/game/gameCharacterParts2000sV192.ts";
import { FAMILY_VIEWS_V187 } from "../app/game/hunterPartViewsV187.ts";

test("V192 : jeux 2000–2009 uniquement, 26 familles, sources", () => {
  const ids = GAME_CHARACTERS_2000S_V192.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of GAME_CHARACTERS_2000S_V192) {
    assert.ok(c.year >= 2000 && c.year <= 2009, c.id);
    assert.equal(Object.keys(c.parts).length, FAMILY_VIEWS_V187.length);
    for (const s of c.sources) assert.match(s, /^https?:\/\//);
  }
});

test("V192 : jeux majeurs présents et costumes Concrete Jungle", () => {
  const games = new Set(GAME_CHARACTERS_2000S_V192.map(c => c.game));
  for (const k of ["Aliens versus Predator 2", "Aliens versus Predator 2: Primal Hunt", "Aliens versus Predator: Extinction", "Predator: Concrete Jungle", "Aliens vs. Predator: Requiem"]) assert.ok(games.has(k), k);
  const sf = GAME_CHARACTERS_2000S_V192.find(c => c.id === "game-2005-cj-scarface");
  assert.equal(sf.colorVariants.length, 6);
});
