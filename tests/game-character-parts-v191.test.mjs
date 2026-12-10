import test from "node:test";
import assert from "node:assert/strict";
import { GAME_CHARACTERS_PRE2000_V191, gameCoveragePre2000V191 } from "../app/game/gameCharacterPartsV191.ts";
import { FAMILY_VIEWS_V187 } from "../app/game/hunterPartViewsV187.ts";

test("V191 : uniquement des jeux d'avant 2000, 26 familles chacun", () => {
  for (const c of GAME_CHARACTERS_PRE2000_V191) {
    assert.ok(c.year < 2000, c.id);
    assert.equal(Object.keys(c.parts).length, FAMILY_VIEWS_V187.length);
    for (const s of c.sources) assert.match(s, /^https:\/\//);
  }
});

test("V191 : tous les jeux Predator/AvP d'avant 2000 sont présents", () => {
  const games = GAME_CHARACTERS_PRE2000_V191.map(c => c.game).join(" | ");
  for (const k of ["Predator (MSX / NES)", "Predator 2 (rail shooter)", "Predator 2 (Sega)", "Alien vs Predator", "Last of His Clan",
    "Alien vs. Predator (Capcom)", "Atari Jaguar", "Lynx", "Aliens versus Predator (Rebellion)"]) assert.ok(games.includes(k) || GAME_CHARACTERS_PRE2000_V191.some(c => c.platforms.includes(k)), k);
});

test("V191 : faits sourcés clés", () => {
  const by = Object.fromEntries(GAME_CHARACTERS_PRE2000_V191.map(c => [c.id, c]));
  assert.equal(by["game-1994-arcade-mad"].parts.biomask.status, "absent");
  assert.equal(by["game-1993-avp-snes"].colorVariants.length, 2);
  const cov = gameCoveragePre2000V191();
  assert.ok(cov.games >= 9 && cov.playable >= 5 && cov.documented >= 30, JSON.stringify(cov));
});
