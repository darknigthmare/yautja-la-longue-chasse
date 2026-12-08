import test from "node:test";
import assert from "node:assert/strict";
import { RECHECK_V197, COMIC_CHARACTERS_V197, ABANDONED_DESIGNS_V197, FAN_CONCEPTS_V197 } from "../app/game/comicsConceptsV197.ts";
test("V197 : comics pièce par pièce (26 familles) et sources", () => {
  assert.ok(COMIC_CHARACTERS_V197.length >= 40);
  for (const c of COMIC_CHARACTERS_V197) { assert.equal(Object.keys(c.parts).length, 26); assert.match(c.source, /^https:\/\//); }
  const doc = COMIC_CHARACTERS_V197.reduce((n, c) => n + Object.values(c.parts).filter(p => p.status === "documented").length, 0);
  assert.ok(doc >= 150, String(doc));
  for (const c of COMIC_CHARACTERS_V197) for (const p of Object.values(c.parts)) if (p.status === "documented") assert.match(p.note, /^(Fiche|Texte \(relu\)) : /);
});
test("V197 : recheck, designs abandonnés, concepts de fans", () => {
  assert.ok(RECHECK_V197.some(r => r.kind === "verified-absent"));
  assert.ok(ABANDONED_DESIGNS_V197.length >= 12);
  for (const f of FAN_CONCEPTS_V197) assert.ok(["inspiration-only", "officialised-by-neca"].includes(f.rights));
});
