import test from "node:test";
import assert from "node:assert/strict";
import { FILM_CHARACTERS_V190, filmCoverageV190 } from "../app/game/filmCharacterPartsV190.ts";
import { FAMILY_VIEWS_V187 } from "../app/game/hunterPartViewsV187.ts";

test("V190 : chaque personnage filmé couvre les 26 familles", () => {
  for (const c of FILM_CHARACTERS_V190) {
    assert.equal(Object.keys(c.parts).length, FAMILY_VIEWS_V187.length, c.id);
    for (const f of FAMILY_VIEWS_V187) assert.ok(c.parts[f.familyId], `${c.id}.${f.familyId}`);
  }
});

test("V190 : les 9 films sont présents, IDs uniques", () => {
  const ids = FILM_CHARACTERS_V190.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
  const films = new Set(FILM_CHARACTERS_V190.map(c => c.film));
  assert.equal(films.size, 9);
});

test("V190 : un élément documenté ou absent porte toujours une note, rien n'est 'documenté' sans source de personnage", () => {
  for (const c of FILM_CHARACTERS_V190) {
    for (const s of c.sources) assert.match(s, /^https:\/\//);
    for (const [f, p] of Object.entries(c.parts)) if (p.status !== "to-verify") assert.ok(p.note.length > 3, `${c.id}.${f}`);
  }
});

test("V190 : faits clés sourcés", () => {
  const by = Object.fromEntries(FILM_CHARACTERS_V190.map(c => [c.id, c]));
  assert.equal(by["film-falconer"].parts.plasmacaster.status, "absent");
  assert.equal(by["film-feral"].parts.plasmacaster.status, "absent");
  assert.match(by["film-wolf"].parts.plasmacaster.note, /Double/);
  const cov = filmCoverageV190();
  assert.ok(cov.documented >= 150, String(cov.documented));
  assert.ok(cov.characters >= 35);
  assert.equal(by["film-lt-guardian"].role, "tertiary");
  assert.match(by["film-lt-guardian"].parts.plasmacaster.note, /GAUCHE/);
});
