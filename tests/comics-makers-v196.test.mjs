import test from "node:test";
import assert from "node:assert/strict";
import { COMIC_YAUTJA_V196, OTHER_MAKERS_V196 } from "../app/game/comicsMakersV196.ts";
import { FILM_CHARACTERS_V190 } from "../app/game/filmCharacterPartsV190.ts";
test("V196 : Yautja des comics nommés, IDs uniques", () => {
  assert.ok(COMIC_YAUTJA_V196.length >= 45);
  assert.equal(new Set(COMIC_YAUTJA_V196.map(c => c.id)).size, COMIC_YAUTJA_V196.length);
});
test("V196 : autres fabricants, renvois valides", () => {
  const films = new Set(FILM_CHARACTERS_V190.map(c => c.id));
  for (const f of OTHER_MAKERS_V196) if (f.mapsTo) assert.ok(films.has(f.mapsTo), f.name);
  for (const mk of ["Hot Toys", "Hiya Toys", "McFarlane", "Prime 1 Studio", "Sideshow"]) assert.ok(OTHER_MAKERS_V196.some(f => f.maker === mk), mk);
});
