import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { TRAINING_ARCHETYPES_V214: variants, trainingArchetypeV214: resolve, trainingSpritePathV214: sprite } = qa.load("app/game/trainingArchetypesV214.ts");
const { HUNTER_ALLOWED_BUILDS_V180 } = qa.load("app/game/hunterCustomizationV180.ts");
const { HUNTER_BODY_OPTIONS_V178, selectHunterBodyV178 } = qa.load("app/game/hunterAppearanceControlsV178.ts");
const { HUNTER_PRESETS, appearanceForPreset } = qa.load("app/game/hunterLore.ts");
const { PHG_BODY_REFERENCES_V177, applyPhgBodyReferenceV177 } = qa.load("app/game/phgCustomizationReferencesV177.ts");
const { HUNTER_MORPHOLOGY_PROFILES_V185, applyHunterMorphologyProfileV185 } = qa.load("app/game/hunterMorphologyProfilesV185.ts");
const { applyHunterLookChoice } = qa.load("app/game/hunterLookAppearance.ts");

test("Each selectable forge pairing addresses six distinct stage and facing assets", () => {
  assert.equal(variants.length, 17);
  const paths = new Set();
  const original = appearanceForPreset("jungle-hunter");
  for (const { id: body } of HUNTER_BODY_OPTIONS_V178) {
    for (const build of HUNTER_ALLOWED_BUILDS_V180[body]) {
      const selected = applyHunterLookChoice(selectHunterBodyV178(original, body), "bodyBuildIdV180", build);
      const variant = resolve(selected);
      assert.equal(variant.key, body + "-" + build);
      assert.ok(variants.includes(variant));
      for (const stage of ["nursery", "youth", "portrait"]) for (const facing of ["left", "right"]) {
        const url = sprite(variant.key, stage, facing);
        assert.equal(url, "/game/training/v214/" + variant.key + "/" + stage + "-" + facing + ".png");
        paths.add(url);
      }
    }
  }
  assert.equal(paths.size, 102);
});

test("The 53 presets, all morphological references and 34 PHG appearances keep their actual saved body", () => {
  const original = appearanceForPreset("jungle-hunter");
  assert.equal(HUNTER_PRESETS.length, 53);
  assert.ok(HUNTER_MORPHOLOGY_PROFILES_V185.length >= 19, "the original profiles survive later named additions");
  assert.equal(PHG_BODY_REFERENCES_V177.length, 34);
  for (const preset of HUNTER_PRESETS) assert.equal(resolve(appearanceForPreset(preset.id)).bodyMorphId, preset.bodyMorphId, preset.name);
  for (const ref of HUNTER_MORPHOLOGY_PROFILES_V185) {
    assert.equal(resolve(applyHunterMorphologyProfileV185(original, ref.id)).bodyMorphId, ref.bodyMorphId, ref.label);
  }
  for (const ref of PHG_BODY_REFERENCES_V177) {
    assert.equal(resolve(applyPhgBodyReferenceV177(original, ref.id)).bodyMorphId, ref.closestRuntimeMorph, ref.label);
  }
  assert.equal(resolve(appearanceForPreset("greyback")).key, "elder-balanced");
  assert.equal(resolve().key, "classic-balanced");
  assert.equal(resolve({bodyMorphId:"young",bodyBuildIdV180:"colossal"}).key, "young-balanced");
  assert.equal(resolve({...original, bodyMorphId:"feral", morphologyProfileIdV185:"bionic-phg", phgBodyReferenceIdV177:"alpha"}).key, "feral-balanced");
  assert.equal(resolve({...original, bodyMorphId:"missing", presetId:"assassin"}).key, "classic-balanced");
});

test("Every archetype has two distinct transparent full-body portraits at a common size", () => {
  const hashes = new Set();
  for (const { key } of variants) for (const facing of ["left", "right"]) {
    const path = sprite(key, "portrait", facing);
    const bytes = readFileSync(new URL("../public" + path, import.meta.url));
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", path);
    assert.equal(bytes.toString("ascii", 12, 16), "IHDR", path);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [300, 400], path);
    assert.equal(bytes[25], 6, path + " includes RGBA");
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert.ok(!hashes.has(hash), path + " has its own illustration");
    hashes.add(hash);
  }
  assert.equal(hashes.size, 34);
});

test("The 34 exports put the illuminated brow and mandibles on the requested side", async () => {
  for (const { key } of variants) for (const facing of ["left", "right"]) {
    const path = sprite(key, "portrait", facing);
    const image = readFileSync(new URL("../public" + path, import.meta.url));
    // The faces are paler than the dark trailing dreadlocks in each native drawing.
    const { data, info } = await sharp(image).extract({ left: 0, top: 30, width: 300, height: 60 })
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let count = 0;
    let sumX = 0;
    for (let pixel = 0; pixel < info.width * info.height; pixel++) {
      const i = pixel * info.channels;
      const [r, g, b, a] = data.subarray(i, i + 4);
      if (a > 160 && r > 140 && g > 75 && b > 38 && r > g && r < g * 1.9) {
        sumX += pixel % info.width;
        count++;
      }
    }
    assert.ok(count > 50, path + " contains visible facial highlights");
    const centreX = sumX / count;
    assert.ok(facing === "left" ? centreX < 140 : centreX > 160, path + " has the correct facing");
  }
});
