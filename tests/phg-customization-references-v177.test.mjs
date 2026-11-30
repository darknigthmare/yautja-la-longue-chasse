import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  PHG_BODY_REFERENCES_V177,
  PHG_COSMETIC_GAPS_V177,
  PHG_NAMED_REFERENCES_V177,
  applyPhgBodyReferenceV177,
  phgBodyReferenceV177,
} from "../app/game/phgCustomizationReferencesV177.ts";
import { normalizeHunterAppearanceV146 } from "../app/game/save.ts";

const supportedMorphs = new Set(["classic", "elder", "super", "feral", "huntress", "young"]);
const base = normalizeHunterAppearanceV146({});

test("PHG body references are unique, source-linked and explicit approximations", () => {
  assert.equal(PHG_BODY_REFERENCES_V177.length, 34);
  assert.equal(phgBodyReferenceV177("anubis")?.sourceUrl, "https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078");
  assert.equal(new Set(PHG_BODY_REFERENCES_V177.map(item => item.id)).size, PHG_BODY_REFERENCES_V177.length);
  for (const ref of PHG_BODY_REFERENCES_V177) {
    assert.ok(ref.sourceUrl.startsWith("https://"), ref.id);
    assert.ok(supportedMorphs.has(ref.closestRuntimeMorph), ref.id);
    assert.equal(ref.visualStatus, "approximate-existing-body");
    assert.ok(ref.productionNote.length >= 12, ref.id);
    assert.equal(phgBodyReferenceV177(ref.id)?.id, ref.id);
  }
  assert.equal(phgBodyReferenceV177("nonexistent"), undefined);
  assert.equal(phgBodyReferenceV177({id:"hunter-m"}), undefined);
});

test("PHG reference choice is persistable and never claims canon-ready art", () => {
  for (const ref of PHG_BODY_REFERENCES_V177) {
    const chosen = applyPhgBodyReferenceV177(base, ref.id);
    assert.equal(chosen.bodyMorphId, ref.closestRuntimeMorph);
    assert.equal(chosen.presetId, "custom");
    assert.equal(chosen.phgBodyReferenceIdV177, ref.id);
    assert.equal(chosen.biomaskId, base.biomaskId);
    assert.equal(chosen.armorStyleId, base.armorStyleId);
    assert.equal(chosen.dreadStyleId, base.dreadStyleId);
    const persisted = normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(chosen)));
    assert.equal(persisted.phgBodyReferenceIdV177, ref.id);
    assert.equal(persisted.bodyMorphId, ref.closestRuntimeMorph);
    assert.equal(persisted.presetId, "custom");
  }
});

test("Invalid IDs and stale morph references are not preserved or elevated to a canon preset", () => {
  const prior = applyPhgBodyReferenceV177(base, "scout-f");
  assert.deepEqual(applyPhgBodyReferenceV177(prior, "unknown-reference"), prior);
  assert.equal(normalizeHunterAppearanceV146({...prior, phgBodyReferenceIdV177:"tampered"}).phgBodyReferenceIdV177, undefined);
  const swappedMorph = prior.bodyMorphId === "super" ? "classic" : "super";
  assert.equal(normalizeHunterAppearanceV146({...prior, bodyMorphId: swappedMorph}).phgBodyReferenceIdV177, undefined);
  const reset = normalizeHunterAppearanceV146(applyPhgBodyReferenceV177(prior, ""));
  assert.equal(reset.phgBodyReferenceIdV177, undefined);
  assert.equal(reset.presetId, "custom");
});

test("PHG cosmetic gap ledger avoids claiming unreleased art or feature parity", () => {
  assert.ok(PHG_COSMETIC_GAPS_V177.length >= 24);
  assert.equal(new Set(PHG_COSMETIC_GAPS_V177.map(item=>item.id)).size, PHG_COSMETIC_GAPS_V177.length);
  const mustTrack = [
    "body", "face", "skin", "dreads", "biomask", "gauntlet",
    "medicomp", "wristblades", "plastron", "epaules", "pagne", "tabard",
    "jambieres", "dos", "plasmacaster", "protheses",
  ];
  for (const id of mustTrack) assert.ok(PHG_COSMETIC_GAPS_V177.some(item=>item.id===id), id);
  for (const gap of PHG_COSMETIC_GAPS_V177) {
    assert.ok(["existing-partial", "reference-only"].includes(gap.status), gap.id);
    assert.ok(["phg-category", "project-expansion"].includes(gap.origin), gap.id);
    assert.ok(gap.existing && gap.missing && gap.referenceUrl.startsWith("https://"), gap.id);
  }
});

test("PHG source names are category-scoped: mask tint, armor tint, skin and predlocks are distinct", () => {
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Nova" && item.category==="mask-tint"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Nova" && item.category==="armor-tint"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Mottle/Dread" && item.category==="skin-pattern"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Tank" && item.category==="predlocks"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Tank" && item.category==="mask-shape"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Eye of Ra (Anubis)" && item.category==="weapon"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Drone (Witch)" && item.category==="gear"));
  assert.ok(PHG_NAMED_REFERENCES_V177.some(item=>item.label==="Dual Swords" && item.category==="weapon"));
  assert.ok(PHG_NAMED_REFERENCES_V177.every(item=>item.runtime==="reference-only"));
});

test("PHG selection is wired to the existing Forge and its durable commit flow", async () => {
  const source = await readFile(new URL("../app/game/HunterPieceForgeV146.tsx", import.meta.url), "utf8");
  const saveSource = await readFile(new URL("../app/game/save.ts", import.meta.url), "utf8");
  assert.match(source, /data-phg-body-reference/);
  assert.match(source, /applyPhgBodyReferenceV177/);
  assert.match(source, /onPreview\?\.\(draft\)/);
  assert.match(source, /normalizeHunterAppearanceV146\(\{/);
  assert.match(saveSource, /phgReferenceV177\?\.closestRuntimeMorph === appearance\.bodyMorphId/);
});
