import test from "node:test";
import assert from "node:assert/strict";
import { FIGURE_FILLS_V193, applyFigureFillsV193 } from "../app/game/figureFillsV193.ts";
import { FILM_CHARACTERS_V190 } from "../app/game/filmCharacterPartsV190.ts";
import { GAME_CHARACTERS_2000S_V192 } from "../app/game/gameCharacterParts2000sV192.ts";

const all = [...FILM_CHARACTERS_V190, ...GAME_CHARACTERS_2000S_V192];
test("V193 : chaque relevé vise un personnage et une famille existants", () => {
  for (const x of FIGURE_FILLS_V193) {
    const c = all.find(c => c.id === x.characterId);
    assert.ok(c, x.characterId);
    assert.ok(c.parts[x.family], x.family);
    assert.match(x.source, /^https:\/\//);
  }
});
test("V193 : ne remplace jamais une donnée existante", () => {
  const jh = FILM_CHARACTERS_V190.find(c => c.id === "film-jungle-hunter");
  const out = applyFigureFillsV193(jh.id, jh.parts);
  assert.equal(out.plasmacaster.note, jh.parts.plasmacaster.note);
  assert.equal(out.gauntlet.note, jh.parts.gauntlet.note); // déjà documenté par le film
  const st = FILM_CHARACTERS_V190.find(c => c.id === "film-lt-stalker");
  assert.equal(applyFigureFillsV193(st.id, st.parts).plastron.status, "documented");
});
