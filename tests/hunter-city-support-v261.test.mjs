import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialCitySupportV261";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export * from "./app/game/modularWeapons";',
  'export * from "./app/game/hunterRig";',
  'export { resolveWeaponModelGameplay } from "./app/game/systems/weaponModelGameplay";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const modelId = "city-neca-short-mount-study-v261", referenceId = `${modelId}-reference`;
const entry = api.producedArsenalById(modelId), visual = entry.visuals[0], kit = api.modularWeaponKit(modelId);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test("the separate City short-mount study resolves only its exact source and does not replace HCG", () => {
  const reference = api.references.filter(row => row.id === referenceId);
  assert.equal(reference.length, 1); assert.equal(reference[0].slot, "plasmacaster");
  assert.match(reference[0].label, /étude/); assert.match(reference[0].note, /ne sont pas certifiées/);
  assert.equal(reference[0].sourceLevel, "editeur-ou-fabricant");
  assert.deepEqual(api.hunterOfficialArsenalLinksV251(referenceId).map(link => link.entry.id), [modelId]);
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("city-plasma-caster-reference").map(link => link.entry.id), ["city-plasma-caster"]);
  assert.equal(api.producedArsenalById("city-plasma-caster").visuals[0].sha256,
    "001d3efae407cb918fa20507e8386dc2707c4ddf43d85e67e6aa0c59ed98922c");
  assert.equal(visual.artStatus, "generated-unvalidated"); assert.equal(visual.canonicalFidelity, "not-certified-1-to-1");
  assert.equal(kit.includesMount, true); assert.equal(api.producedArsenalCasterIncludesMount(visual), true);
  assert.equal(api.producedArsenalCasterIncludesMount(api.producedArsenalById("city-plasma-caster").visuals[0]), false);
});

test("the three native crops reconstruct every RGBA pixel of the accepted generated master", async () => {
  const source = readPublicAssetV252(root, visual.src);
  assert.equal(createHash("sha256").update(source).digest("hex"), visual.sha256);
  assert.equal(visual.sha256, "308db4fd3b4523666df7e7bfdeb8ec39dd8d817dcdb744f472a1abbea2d87b99");
  const { data: master, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const reconstructed = Buffer.alloc(master.length), ownership = new Uint8Array(info.width * info.height);
  for (const part of kit.parts) {
    const bytes = readPublicAssetV252(root, part.src);
    assert.equal(bytes.length, part.bytes); assert.equal(createHash("sha256").update(bytes).digest("hex"), part.sha256);
    const { data, info: dimensions } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(dimensions.width, part.sourceRect.width); assert.equal(dimensions.height, part.sourceRect.height);
    for (let y = 0; y < dimensions.height; y++) {
      const start = ((part.sourceRect.y + y) * info.width + part.sourceRect.x) * 4;
      data.copy(reconstructed, start, y * dimensions.width * 4, (y + 1) * dimensions.width * 4);
      for (let x = 0; x < dimensions.width; x++) ownership[start / 4 + x]++;
    }
  }
  assert.ok(ownership.every(count => count === 1), "native rectangles neither overlap nor omit any source pixels");
  assert.deepEqual(reconstructed, master, "no scaling, thresholding, repainting, alpha change or hidden-surface fill");
  for (const point of [visual.pivot, visual.muzzle]) assert.ok(master[(point.y * info.width + point.x) * 4 + 3] >= 240);
  assert.ok(master[3] === 0, "the canvas corner is transparent");
  const bind = api.solveModularWeapon(kit, { deployment: 1 });
  assert.equal(bind.length, 3); assert.ok(kit.parts.every(part => part.joint.type === "fixed"));
  assert.deepEqual(api.solveModularWeapon(kit, { deployment: 0, recoil: 1, attack: 1 }), bind,
    "a reference still cannot invent a telescoping or hidden hinge animation");
});

test("selecting and restoring the study keeps body, acquisition, loadout and family mechanics intact", () => {
  const save = api.defaultSave();
  for (const morphology of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"]) {
    const appearance = api.applyHunterMorphologyProfileV185(save.appearance, morphology);
    const selected = api.applyHunterOfficialVariantV181(appearance, referenceId, modelId);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: selected })));
    assert.equal(restored.appearance.officialSelectionsV181.plasmacaster, referenceId);
    assert.equal(restored.appearance.producedArsenalSelections["plasma-caster"], modelId);
    assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
    assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
    assert.deepEqual(restored.inventory, save.inventory); assert.deepEqual(restored.loadout, save.loadout);
    assert.strictEqual(api.applyHunterOfficialVariantV181(appearance, referenceId, "city-plasma-caster"), appearance);
    assert.strictEqual(api.applyHunterOfficialVariantV181(appearance, "city-plasma-caster-reference", modelId), appearance);
  }
  const locked = { ...save, inventory: { ...save.inventory,
    unlockedWeaponIds: save.inventory.unlockedWeaponIds.filter(id => id !== "plasma-caster") } };
  const result = api.equipProducedArsenal(locked, modelId);
  assert.equal(result.ok, false); assert.equal(result.failure, "locked"); assert.strictEqual(result.save, locked);
  const base = api.resolveWeaponModelGameplay("plasma-caster"), study = api.resolveWeaponModelGameplay("plasma-caster", modelId);
  assert.deepEqual({ ...study, modelId: base.modelId }, base, "new pixels do not change charge, damage or acquisition");
});

test("the visible mounting shoe remains on its anatomical shoulder at either facing and aimed pose", t => {
  const bind = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  let cases = 0;
  for (const pose of ["idle", "run", "fall", "climb", "extract"]) for (const facing of [-1, 1]) for (const localAim of [-.6, 0, .6]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const frame = api.solveHunterRig({ pose, facing, aimAngle, phase: .37, extractionProgress: .4 });
    const cannon = api.relativeBoneMatrix(frame, bind, "casterCannon");
    const shoulder = api.relativeBoneMatrix(frame, bind, "armFrontUpper");
    const registration = api.producedArsenalCasterRegistration(visual, cannon, shoulder);
    const model = api.multiplyAffine(cannon, registration);
    const rendered = api.multiplyAffine(model, api.producedArsenalRigPlacement(visual).sourceToRig);
    const foot = api.transformPoint(rendered, visual.pivot);
    const attached = api.transformPoint(shoulder, api.HUNTER_RIG_BIND_POINTS.armFrontUpper);
    close(foot.x, attached.x); close(foot.y, attached.y);
    close(Math.hypot(rendered.a, rendered.b), Math.hypot(rendered.c, rendered.d));
    close(rendered.a * rendered.c + rendered.b * rendered.d, 0);
    const muzzle = api.producedArsenalMuzzlePoint(visual, model, { deployment: pose === "climb" ? 0 : 1 });
    const aperture = api.transformPoint(rendered, visual.muzzle);
    close(muzzle.x, aperture.x); close(muzzle.y, aperture.y); cases++;
  }
  t.diagnostic(`${cases} shoulder contact, uniform scale and visible-aperture checks`);
});
