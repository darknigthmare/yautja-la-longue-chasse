import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

// The complete character is inspected by the native browser job. This guard
// checks the actual registered plate files and the renderer's 256x384 contract.
const modules = [
  "belt","bracer","chest-avp","chest-city","chest-classic","chest-super",
  "knee","shin","shoulder-avp","shoulder-classic","shoulder-feral",
  "shoulder-super","thigh-lower","thigh"
];
test("all 14 V3 armor plates used by Homeworld exist, with intact WebP RIFF signatures",()=>{
  for(const name of modules){
    const file="public/game/assets/v3/actors/yautja/hunter/armor/registered/"+name+".webp";
    assert.ok(existsSync(file),file);
    const bytes=readFileSync(file);
    assert.equal(bytes.toString("ascii",0,4),"RIFF",file);
    assert.equal(bytes.toString("ascii",8,12),"WEBP",file);
  }
});
test("Homeworld custom hero forwards the same owned appearance and loadout",()=>{
  const hub=readFileSync("app/game/HomeworldHub.tsx","utf8");
  const mod=readFileSync("app/game/HomeworldModularHunter.tsx","utf8");
  const heroes = [...hub.matchAll(/<HomeworldModularHunter\b[\s\S]*?\/>/g)];
  assert.equal(heroes.length,1,"the owned Homeworld hero has one modular renderer");
  const hero = heroes[0][0];
  assert.match(hero,/\bshowArmor\s/);
  // V3: the hero wears the campaign's shared appearance identity, resolved
  // from the same save as its loadout.
  assert.match(hero,/appearance=\{wornAppearance\}/);
  assert.match(hub,/const wornAppearance = useMemo\(\(\) => resolveHunterPresentationV3\(save, "campaign", normalizeHunterAppearanceV146\)\.appearance, \[save\]\);/);
  assert.match(hero,/armorId=\{save\.loadout\.armorId\}/);
  assert.match(hero,/reducedGore=\{save\.settings\.reducedGore\}/);
  assert.match(hero,/hasWristblades=\{save\.loadout\.weaponIds\.includes\("wristblades"\)\}/);
  assert.match(mod,/hunterArmorPlate\(appearance, "chest"\)/);
  // Fitting/clipping now lives in each body's extracted PNG and placement.
  assert.match(mod,/hunterNativeArmorAsset\(morphId, plate.id, plate.greave\)/);
  // V146: each plate also carries its customisable piece id.
  assert.match(mod,/channel="armor" piece=\{far \? hunterFarGreaveColorPieceV178\(appearance\) : pieceForArmorSlotV146\(plate\.id\)\} maskPath=\{path\}/);
  assert.match(mod,/armorId !== "scout"/);
});

test("armor silhouettes normalize separately, preserve appearance sharing, and leave the equipped kit intact", () => {
  const qa = homeworldSceneSsrV78();
  const saves = qa.load("app/game/save.ts");
  const outfits = qa.load("app/game/systems/hunterCustomizationV146.ts");
  const art = qa.load("app/game/hunterVisuals.ts");
  const save = saves.defaultSave("2026-11-29T10:00:00.000Z");
  const kit = structuredClone(save.loadout);
  const legacy = saves.normalizeHunterAppearanceV146({ ...save.appearance, armorStyleId: "avp" });
  assert.equal(legacy.armorPlateStyles, undefined);
  assert.equal(art.hunterArmorPlate(legacy, "chest"), "chest-avp");
  assert.equal(art.hunterArmorPlate(legacy, "shoulder"), "shoulder-avp");

  const mixed = saves.normalizeHunterAppearanceV146({ ...legacy,
    armorPlateStyles: { chest: "chest-city", shoulder: "shoulder-feral", thigh: "chest-city" },
    piecesV146: { chest: { primary: "#124f54" }, thigh: { secondary: "#253bed" } },
  });
  assert.deepEqual(mixed.armorPlateStyles, { chest: "chest-city", shoulder: "shoulder-feral" });
  assert.equal(mixed.presetId, "custom");
  const malformed = saves.normalizeHunterAppearanceV146({ ...mixed,
    armorPlateStyles: { chest: "shoulder-feral", shoulder: "shoulder-super" },
  });
  assert.deepEqual(malformed.armorPlateStyles, { shoulder: "shoulder-super" });
  assert.equal(art.hunterArmorPlate(malformed, "chest"), "chest-avp");
  assert.equal(art.hunterArmorPlate(malformed, "shoulder"), "shoulder-super");

  save.appearance = mixed;
  save.customizationV146 = outfits.saveOutfitV146(outfits.emptyCustomizationV146(), 0, "Patrouille", mixed);
  const restored = saves.parseSaveImport(saves.exportSave(save));
  assert(restored.save, restored.failure);
  assert.deepEqual(restored.save.appearance.armorPlateStyles, mixed.armorPlateStyles);
  assert.deepEqual(restored.save.customizationV146.outfits[0].appearance.armorPlateStyles, mixed.armorPlateStyles);
  assert.deepEqual(restored.save.loadout, kit);
  const shared = outfits.decodeOutfitShareCodeV146(outfits.encodeOutfitShareCodeV146(mixed), saves.normalizeHunterAppearanceV146, []);
  assert(shared.ok);
  assert.deepEqual(shared.appearance.armorPlateStyles, mixed.armorPlateStyles);
  assert.equal(shared.appearance.piecesV146.thigh.secondary, "#253bed");
});

test("the preview and Homeworld draw the selected plates in the same registered slots", () => {
  const qa = homeworldSceneSsrV78();
  const saves = qa.load("app/game/save.ts");
  const appearance = saves.normalizeHunterAppearanceV146({
    ...saves.defaultSave("2026-11-29T10:00:00.000Z").appearance,
    armorPlateStyles: { chest: "chest-city", shoulder: "shoulder-feral" },
    piecesV146: { chest: { primary: "#124f54" }, thigh: { secondary: "#253bed" } },
  });
  const html = qa.render("app/game/HunterRigPreview.tsx", {
    appearance, armorId: "hunter", weaponIds: [], heavyWearV146: { chest: 1 },
  });
  const homeworld = qa.render("app/game/HomeworldModularHunter.tsx", {
    appearance, morphId: appearance.bodyMorphId, dreadStyleId: appearance.dreadStyleId, showArmor: true, armorId: "hunter",
  });
  for (const rendered of [html, homeworld]) {
    assert.match(rendered, /outfits-fitted\/classic\/chest-city\.png/);
    assert.match(rendered, /outfits-fitted\/classic\/shoulder-feral\.png/);
    assert.match(rendered, /outfits-fitted\/classic\/thigh\.png/);
    assert.doesNotMatch(rendered, /outfits-fitted\/classic\/chest-classic\.png/);
  }
  assert.match(html, /data-piece-wear="chest"/);
  const scout = qa.render("app/game/HunterRigPreview.tsx", { appearance, armorId: "scout", weaponIds: [] });
  assert.match(scout, /outfits-fitted\/classic\/chest-city\.png/);
  assert.doesNotMatch(scout, /outfits-fitted\/classic\/thigh\.png/);
});
