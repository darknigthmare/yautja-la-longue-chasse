import test from "node:test";
import assert from "node:assert/strict";
import { NECA_SERIES_V195, NECA_OTHER_V195, KENNER_V195, COMICS_V195, lot3SummaryV195 } from "../app/game/figuresComicsV195.ts";
import { FILM_CHARACTERS_V190 } from "../app/game/filmCharacterPartsV190.ts";
import { GAME_CHARACTERS_PRE2000_V191 } from "../app/game/gameCharacterPartsV191.ts";
import { GAME_CHARACTERS_2000S_V192 } from "../app/game/gameCharacterParts2000sV192.ts";
import { GAME_CHARACTERS_2010S_V194, RECHECK_ADDITIONS_V194 } from "../app/game/gameCharacterParts2010sV194.ts";

const known = new Set([...FILM_CHARACTERS_V190, ...GAME_CHARACTERS_PRE2000_V191, ...GAME_CHARACTERS_2000S_V192, ...GAME_CHARACTERS_2010S_V194, ...RECHECK_ADDITIONS_V194].map(c => c.id));
const all = [...NECA_SERIES_V195, ...NECA_OTHER_V195, ...KENNER_V195];
test("V195 : IDs uniques, renvois valides", () => {
  assert.equal(new Set(all.map(f => f.id)).size, all.length);
  for (const f of all) if (f.mapsTo) assert.ok(known.has(f.mapsTo), f.id + " -> " + f.mapsTo);
});
test("V195 : séries NECA 1 à 18 toutes présentes", () => {
  const waves = new Set(NECA_SERIES_V195.map(f => f.wave));
  for (let i = 1; i <= 18; i++) assert.ok(waves.has("Série " + i), "Série " + i);
});
test("V195 : Kenner et comics", () => {
  assert.ok(KENNER_V195.length >= 13);
  assert.ok(COMICS_V195.length >= 25);
  const s = lot3SummaryV195();
  assert.ok(s.mapped > 30 && s.newCharacters > 15, JSON.stringify(s));
});
