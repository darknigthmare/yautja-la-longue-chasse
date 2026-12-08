import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { solveHunterRig, relativeBoneMatrix, transformPoint, invertAffine } from "../app/game/hunterRig.ts";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const manifest = JSON.parse(readFileSync("production/native-outfits-20261206/manifest.json", "utf8"));
const runtime = JSON.parse(readFileSync("app/game/hunterNativeOutfitData.json", "utf8"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const pixels = file => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

test("all six original full bodies and all 90 segments remain byte-identical to the composition sources", () => {
  let count = 0;
  for (const [path, hash] of Object.entries(manifest.sourceHashes)) if (path.includes("/body/")) {
    assert.equal(digest(readFileSync("public" + path)), hash, path); count++;
  }
  assert.equal(count, 96);
  assert.equal(manifest.verification.bodyFilesOverwritten, 0);
  assert.equal(manifest.status, "generated-unvalidated");
});

test("96 production armour cuts and 78 accessory cuts reconstruct their equipped-master layers pixel for pixel", async () => {
  let armour = 0, accessory = 0;
  for (const [morph, entry] of Object.entries(manifest.morphs)) {
    assert.equal(entry.plates.length, 16); assert.equal(entry.accessories.length, 13);
    assert.equal(Object.keys(runtime[morph]).length, 16);
    for (const plate of [...entry.plates, ...entry.accessories]) {
      const full = await pixels(plate.layer.path), cut = await pixels(plate.cutout.path);
      const { x, y, width, height } = plate.placement;
      assert.deepEqual([full.info.width, full.info.height, cut.info.width, cut.info.height], [256, 384, width, height]);
      const rebuilt = Buffer.alloc(256 * 384 * 4);
      for (let row = 0; row < height; row++) cut.data.copy(rebuilt, ((y + row) * 256 + x) * 4, row * width * 4, (row + 1) * width * 4);
      assert.deepEqual(rebuilt, full.data, `${morph}/${plate.key}: exact alpha + colour extraction`);
      assert.equal(digest(readFileSync(plate.cutout.path)), plate.cutout.sha256);
      if (plate.group === "armor") {
        assert.deepEqual(runtime[morph][plate.key], { src: plate.cutout.path.slice(6), placement: plate.placement });
        armour++;
      } else accessory++;
    }
  }
  assert.equal(armour, 96); assert.equal(accessory, 78);
});

test("each extracted plate contacts the unchanged body and front/back greaves use distinct exports", async () => {
  for (const [morph, entry] of Object.entries(manifest.morphs)) {
    const body = await pixels("public" + entry.originalBody);
    for (const plate of entry.plates) {
      const image = await pixels(plate.layer.path); let covered = 0, solid = 0;
      for (let index = 3; index < image.data.length; index += 4) if (image.data[index] >= 96) {
        solid++; if (body.data[index] >= 96) covered++;
      }
      assert.ok(covered / solid > .2, `${morph}/${plate.key}: substantial body contact, ${covered}/${solid}`);
    }
    for (const part of ["shin", "thigh-lower"]) {
      const front = runtime[morph][part + "-front"], back = runtime[morph][part + "-back"];
      assert.notEqual(front.src, back.src); assert.ok(front.placement.x - back.placement.x > 70);
    }
    for (const item of entry.accessories.filter(item => item.contactPart)) assert.ok(item.contactPixels > 0, `${morph}/${item.key}`);
  }
});

test("the 16 mixes and scout/full coverage reconstruct exactly for all six bodies", () => {
  let presets = 0, mixes = 0;
  for (const entry of Object.values(manifest.morphs)) {
    assert.equal(entry.masters.length, 5);
    for (const master of entry.masters) { assert.equal(master.mismatch, 0); assert.equal(digest(readFileSync(master.path)), master.sha256); presets++; }
    assert.equal(entry.mixes.length, 32);
    for (const mix of entry.mixes) { assert.equal(mix.mismatch, 0); mixes++; }
    assert.equal(entry.accessoryMaster.mismatch, 0);
  }
  assert.equal(presets, 30); assert.equal(mixes, 192);
});

test("baked cutout anchors follow only their owning bone through all six poses and both facings", () => {
  const bind = solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
  let checks = 0;
  for (const entry of Object.values(manifest.morphs)) for (const plate of entry.plates) {
    const { x, y, width, height } = plate.placement, anchor = { x: x + width / 2, y: y + height / 2 };
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
      const frame = solveHunterRig({ pose, facing, phase: .36, speed: 240, verticalVelocity: pose === "fall" ? 400 : 0, extractionProgress: .5 });
      const bone = relativeBoneMatrix(frame, bind, plate.bone), point = transformPoint(invertAffine(bone), transformPoint(bone, anchor));
      assert.ok(Math.hypot(point.x - anchor.x, point.y - anchor.y) < 1e-8); checks++;
    }
  }
  assert.equal(checks, 1152);
});

test("production preview, mounted passes and Homeworld select the dedicated per-body cutouts without registering twice", () => {
  const qa = homeworldSceneSsrV78(), { defaultSave } = qa.load("app/game/save.ts");
  const base = defaultSave("2026-12-06T00:00:00Z").appearance;
  for (const morph of Object.keys(runtime)) {
    const appearance = { ...base, bodyMorphId: morph, armorPlateStyles: { chest: "chest-city", shoulder: "shoulder-feral" }, userVariant: undefined };
    const near = qa.render("app/game/HunterRigPreview.tsx", { appearance, armorId: "hunter", weaponIds: [], layerVisibility: "near" });
    const far = qa.render("app/game/HunterRigPreview.tsx", { appearance, armorId: "hunter", weaponIds: [], layerVisibility: "far" });
    const grip = qa.render("app/game/HunterRigPreview.tsx", { appearance, armorId: "hunter", weaponIds: [], layerVisibility: "grip" });
    const home = qa.render("app/game/HomeworldModularHunter.tsx", { appearance, morphId: morph, dreadStyleId: "classic", showArmor: true, armorId: "hunter" });
    for (const html of [near + far + grip, home]) {
      assert.ok(html.includes(runtime[morph]["chest-city"].src)); assert.ok(html.includes(runtime[morph]["shoulder-feral"].src));
      assert.doesNotMatch(html, /\/armor\/registered\//);
    }
    // The projected near side is the source left/Back anatomy. Keep plates on
    // those same bones rather than moving them between passes independently.
    assert.ok(near.includes(runtime[morph]["chest-city"].src));
    assert.ok(far.includes(runtime[morph]["shoulder-feral"].src));
    assert.ok(!near.includes(runtime[morph]["shoulder-feral"].src));
    assert.ok(far.includes(runtime[morph]["shin-front"].src));
    assert.ok(!far.includes(runtime[morph]["shin-back"].src));
    assert.ok(near.includes(runtime[morph]["shin-back"].src));
    assert.ok(!near.includes(runtime[morph]["shin-front"].src));
    assert.ok(!grip.includes(runtime[morph]["shin-back"].src));
    assert.ok(!grip.includes(runtime[morph]["shin-front"].src));
  }
  for (const file of ["HunterRigPreview.tsx", "HomeworldModularHunter.tsx", "HuntCanvas.tsx"]) {
    const source = readFileSync("app/game/" + file, "utf8");
    assert.doesNotMatch(source, /hunterNativeEquipmentMatrix|hunterShoulderPlateMatrixV145|hunterGreaveMatrixV145/,
      `${file}: old fits belong to the authoring recipe, not already fitted cuts`);
  }
});
