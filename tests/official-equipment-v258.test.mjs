import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterOfficialEquipmentV258';
  export * from './app/game/hunterOfficialEquipmentArsenalV258';
  export * from './app/game/hunterOfficialArsenalLinksV251';
  export * from './app/game/hunterCustomizationCoverageV249';
  export { default as EquipmentLayers } from './app/game/OfficialEquipmentLayersV258';
  export * from './app/game/hunterRig';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { defaultSave, normalizeSave } from './app/game/save';
  export { PRODUCED_ARSENAL, PRODUCED_ARSENAL_ASSETS, producedArsenalById, producedArsenalVisualFor,
    producedArsenalRigPlacement, equipProducedArsenal } from './app/game/producedArsenal';
  export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from './app/game/hunterOfficialVariantsV181';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", jsx: "automatic",
  write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const specs = m.HUNTER_OFFICIAL_EQUIPMENT_V258;
const original = m.defaultSave("2026-12-10T00:00:00.000Z");
const bind = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = (x, y, points) => {
  let contained = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) contained = !contained;
  }
  return contained;
};

test("the three mounted sources and both distinct lid exteriors retain bytes, dimensions and provenance", async t => {
  assert.equal(specs.length, 3);
  for (const spec of specs) {
    const source = m.hunterOfficialEquipmentSourceV258(spec);
    assert.ok(source);
    for (const image of [source, ...(spec.closedFace ? [spec.closedFace.source] : [])]) {
      const bytes = readPublicAssetV252(root, image.src);
      assert.equal(bytes.length, image.bytes);
      assert.equal(createHash("sha256").update(bytes).digest("hex"), image.sha256);
      const info = await sharp(bytes).metadata();
      assert.equal(info.width, image.width); assert.equal(info.height, image.height); assert.ok(info.hasAlpha);
      assert.equal(image.artStatus, "generated-unvalidated");
      assert.equal(image.canonicalFidelity, "not-certified-1-to-1");
    }
    const { data, info } = await sharp(readPublicAssetV252(root, source.src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let opaque = 0, omitted = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] < 128) continue;
      opaque++;
      if (!inside(x + .5, y + .5, spec.clip) && !(spec.lidClip && inside(x + .5, y + .5, spec.lidClip))) omitted++;
    }
    assert.equal(omitted, 0, `${spec.id}: dividing the source must retain every opaque pixel`);
    t.diagnostic(`${spec.id}: ${opaque} opaque source pixels retained by body/lid union`);
  }
  const raw = JSON.parse(readFileSync(new URL("../app/game/data/officialEquipmentV258.json", import.meta.url), "utf8"));
  const city = raw.items.find(item => item.id === "city-wrist-computer-v258");
  assert.equal(city.closedFace.source.provenance.tool, "image_gen");
  assert.equal(city.closedFace.source.provenance.referenceSha256, city.source.sha256);
  assert.equal(city.closedFace.source.provenance.alphaSilhouetteThreshold, 8);
  assert.equal(city.closedFace.source.provenance.status, "original-hidden-face-reconstruction-unvalidated");
});

test("exact-reference and source guards reject substituted identities", () => {
  const jungle = specs.find(spec => spec.id === "jungle-wrist-computer-v258");
  const image = m.PRODUCED_ARSENAL_ASSETS.find(asset => asset.id === jungle.source.id);
  for (const patch of [{ id: "jungle" }, { sha256: "0".repeat(64) }, { width: 999 }, { height: 999 },
    { bytes: 42 }, { src: "/wrong.png" }, { referenceIds: [] }, { artStatus: "validated" }])
    assert.equal(m.hunterOfficialEquipmentSourceV258(jungle, [{ ...image, ...patch }]), null);
  assert.equal(m.hunterOfficialEquipmentSourceV258(jungle, [image, image]), null);
  for (const wrong of [undefined, null, "Jungle", jungle.source.id, "trophee-necalaser-lasershot-griffes-amovibles"])
    assert.strictEqual(m.selectHunterOfficialEquipmentV258(original.appearance, wrong), original.appearance);
  assert.deepEqual(m.hunterOfficialEquipmentAssetsV258(original.appearance), []);
  assert.deepEqual(m.hunterOfficialEquipmentLayersV258(original.appearance, bind), []);
});

test("selection and removal use the appearance draft without changing a body, weapon, unlocked model or inventory", () => {
  const prior = m.selectUserHunterVariant(original.appearance, "observations-hornhead");
  const snapshot = structuredClone(prior);
  for (const spec of specs) {
    const selected = m.selectHunterOfficialEquipmentV258(prior, spec.referenceId);
    const saved = m.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: selected })));
    assert.equal(saved.appearance.officialSelectionsV181[spec.officialSlot], spec.referenceId);
    assert.deepEqual(saved.appearance.userVariant, prior.userVariant);
    assert.deepEqual(saved.appearance.producedArsenalSelections, prior.producedArsenalSelections);
    assert.deepEqual(saved.inventory, original.inventory); assert.deepEqual(saved.loadout, original.loadout);
    assert.deepEqual(saved.gauntletV134, original.gauntletV134);
    assert.strictEqual(m.selectHunterOfficialEquipmentV258(selected, spec.referenceId), selected);
    const removed = m.clearHunterOfficialEquipmentV258(saved.appearance, spec.referenceId);
    assert.equal(m.hunterOfficialEquipmentSelectedV258(removed, spec.referenceId), false);
    assert.deepEqual(removed.userVariant, prior.userVariant);
    assert.strictEqual(m.clearHunterOfficialEquipmentV258(removed, spec.referenceId), removed);
  }
  assert.deepEqual(prior, snapshot);
});

test("City and Jungle art respect the actual V134 model, armor visibility and a weapon's wrist ownership", () => {
  for (const spec of specs) {
    const selected = m.selectHunterOfficialEquipmentV258(original.appearance, spec.referenceId);
    if (spec.kind === "chest") {
      assert.equal(m.hunterOfficialEquipmentLayersV258(selected, bind, { showArmor: false }).length, 0);
      continue;
    }
    assert.equal(m.hunterOfficialEquipmentLayersV258(selected, bind, { gauntletVariantId: spec.requiresGauntletId }).length, 2);
    for (const context of [{ gauntletVariantId: "unearned-model" }, { gauntletVariantId: spec.requiresGauntletId, showGauntlet: false },
      { gauntletVariantId: spec.requiresGauntletId, blockGauntlet: true }]) {
      assert.deepEqual(m.hunterOfficialEquipmentLayersV258(selected, bind, context), []);
      assert.deepEqual(m.hunterOfficialEquipmentAssetsV258(selected, context), []);
    }
    for (const [opening, expected] of [[0, "exterior"], [1, "interior"]]) {
      const layers = m.hunterOfficialEquipmentLayersV258(selected, bind, { gauntletVariantId: spec.requiresGauntletId, gauntletOpen: opening });
      assert.equal(layers[1].lidFace, expected);
      assert.equal(layers[0].visual.src, spec.source.src, "the cuff is always the same open master");
      assert.equal(layers[1].visual.src, opening ? spec.source.src : spec.closedFace.source.src);
    }
  }
  const city = specs.find(spec => spec.requiresGauntletId === "city-hunter");
  const chosen = m.selectHunterOfficialEquipmentV258(original.appearance, city.referenceId);
  assert.deepEqual(m.hunterOfficialEquipmentLayersV258(chosen, bind, { gauntletVariantId: "jungle-hunter" }), []);
});

test("mounted sources follow every final retargeted anatomy without distorting or modifying the body", t => {
  let cases = 0, maximumError = 0;
  const appearances = [original.appearance, ...m.USER_HUNTER_VARIANTS.map(v => m.selectUserHunterVariant(original.appearance, v.id))];
  for (const prior of appearances) for (const spec of specs) {
    const appearance = m.selectHunterOfficialEquipmentV258(prior, spec.referenceId);
    for (const pose of ["idle", "walk", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) for (const scale of [.6, 1.7]) {
      const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37,
        speed: 170, extractionProgress: .4, scale, worldX: 211, worldY: -82 }));
      const before = JSON.stringify(frame);
      const layers = m.hunterOfficialEquipmentLayersV258(appearance, frame, { gauntletVariantId: spec.requiresGauntletId, gauntletOpen: .23 });
      const layer = layers[0], matrix = layer.matrix;
      const error = gap(m.transformPoint(matrix, spec.registrationPoint), layer.attachment);
      maximumError = Math.max(maximumError, error); assert.ok(error < 1e-8);
      assert.ok(Math.abs(Math.hypot(matrix.a, matrix.b) - layer.sourceScale * scale) < 1e-10);
      assert.ok(Math.abs(Math.hypot(matrix.c, matrix.d) - layer.sourceScale * scale) < 1e-10);
      assert.ok(Math.abs(matrix.a * matrix.c + matrix.b * matrix.d) < 1e-10);
      assert.equal(Math.sign(matrix.a * matrix.d - matrix.b * matrix.c), facing);
      assert.equal(JSON.stringify(frame), before); cases++;
    }
  }
  t.diagnostic(`${cases} anatomy/pose/direction/scale cases; maximum attachment error ${maximumError} px`);
});

test("a lid folds around the same measured hinge, including the edge-on instant", () => {
  for (const spec of specs.filter(spec => spec.hinge)) for (const factor of [-1.3, -.3, 0, .3, 1]) {
    const matrix = m.officialEquipmentHingeMatrixV258(spec.hinge.start, spec.hinge.end, factor);
    for (const point of [spec.hinge.start, spec.hinge.end]) assert.ok(gap(m.transformPoint(matrix, point), point) < 1e-9);
    assert.ok(Math.abs(matrix.a * matrix.d - matrix.b * matrix.c - factor) < 1e-10);
  }
  assert.equal(m.officialEquipmentHingeMatrixV258({ x: 0, y: 0 }, { x: 0, y: 0 }, 1), null);
  assert.equal(m.officialEquipmentHingeMatrixV258({ x: NaN, y: 0 }, { x: 0, y: 1 }, 1), null);
});

test("Canvas preserves camouflage alpha and fails without hiding a source; DOM uses identical matrices and clips", () => {
  const spec = specs[0], appearance = m.selectHunterOfficialEquipmentV258(original.appearance, spec.referenceId);
  const layers = m.hunterOfficialEquipmentLayersV258(appearance, bind), layer = layers[0];
  const stack = [], events = [];
  const ctx = { globalAlpha: .31, save() { stack.push(this.globalAlpha); events.push("save"); }, restore() { this.globalAlpha = stack.pop(); events.push("restore"); },
    transform(...args) { events.push(args); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, drawImage() { assert.equal(this.globalAlpha, .31); events.push("draw"); } };
  assert.equal(m.drawHunterOfficialEquipmentLayerV258(ctx, layer, null), false);
  assert.equal(m.drawHunterOfficialEquipmentLayerV258(ctx, layer, { complete: false, width: layer.visual.width, height: layer.visual.height }), false);
  assert.deepEqual(events, []);
  const ready = { complete: true, naturalWidth: layer.visual.width, naturalHeight: layer.visual.height };
  assert.equal(m.drawHunterOfficialEquipmentLayerV258(ctx, layer, ready), true); assert.equal(ctx.globalAlpha, .31);
  assert.deepEqual(events.slice(-2), ["draw", "restore"]);
  ctx.drawImage = () => { throw new Error("decode failed"); };
  assert.throws(() => m.drawHunterOfficialEquipmentLayerV258(ctx, layer, ready), /decode failed/);
  assert.equal(stack.length, 0); assert.equal(ctx.globalAlpha, .31);
  const html = renderToStaticMarkup(createElement(m.EquipmentLayers, { layers }));
  assert.ok(html.includes(layer.visual.src)); assert.ok(html.includes("clipPathUnits=\"userSpaceOnUse\""));
  assert.ok(html.includes("data-official-equipment-v258=\"" + layer.id + "\""));
  const jungle = specs.find(item => item.requiresGauntletId === "jungle-hunter");
  const wristLayers = m.hunterOfficialEquipmentLayersV258(m.selectHunterOfficialEquipmentV258(original.appearance, jungle.referenceId),
    bind, { modularBody: true, gauntletVariantId: "jungle-hunter" });
  const wristHtml = renderToStaticMarkup(createElement(m.EquipmentLayers, { layers: wristLayers }));
  assert.ok(wristHtml.includes("z-index:49"), "CSS rejects fractional z-index; the cuff must paint above the modular forearm");
  assert.ok(!/z-index:\d+\./.test(wristHtml));
});

test("three explicit arsenal bridges preserve original identity and adaptation ancestry", () => {
  const links = m.hunterOfficialEquipmentArsenalLinksV258(); assert.equal(links.length, 3);
  for (const link of links) {
    const proof = link.sourceLinkV258;
    const source = m.PRODUCED_ARSENAL_ASSETS.find(asset => asset.id === proof.sourceAssetId);
    assert.ok(source.referenceIds.includes(link.referenceId));
    assert.ok(!link.entry.referenceIds.includes(link.referenceId), "do not rewrite original model reference IDs");
    const oldBytes = readPublicAssetV252(root, source.src), newBytes = readPublicAssetV252(root, link.visuals[0].src);
    assert.equal(createHash("sha256").update(oldBytes).digest("hex"), proof.sourceSha256);
    assert.equal(createHash("sha256").update(newBytes).digest("hex"), proof.renderedSha256);
    if (proof.relationship === "identical-source-bytes") assert.deepEqual(oldBytes, newBytes);
    else {
      const provenance = JSON.parse(execFileSync("git", ["show", `HEAD:${proof.provenance}`], { cwd: root, encoding: "utf8" }));
      const generation = provenance.entries.find(entry => entry.id === link.entry.id);
      assert.equal(generation.inputAsset, proof.inputAsset); assert.equal(generation.artStatus, "generated-unvalidated");
      assert.equal(generation.canonFidelityCertified, false);
    }
    assert.equal(m.hunterOfficialArsenalLinksV251(link.referenceId)[0].entry.id, link.entry.id);
    const bad = { ...proof, sourceSha256: "0".repeat(64) };
    assert.deepEqual(m.hunterOfficialEquipmentArsenalLinksV258(m.PRODUCED_ARSENAL_ASSETS, m.PRODUCED_ARSENAL, [bad]), []);
  }
  assert.deepEqual(m.hunterOfficialEquipmentArsenalLinksV258([], m.PRODUCED_ARSENAL), []);
});

test("Lasershot replaces the real wrist socket along the forearm with one uniform native scale", t => {
  const visual = m.producedArsenalById("lasershot-cyber-claw").visuals[0];
  assert.ok(m.hunterLasershotVisualV258(visual));
  assert.equal(m.hunterLasershotVisualV258({ ...visual, sha256: "0".repeat(64) }), false);
  let cases = 0;
  for (const appearance of [original.appearance, ...m.USER_HUNTER_VARIANTS.map(v => m.selectUserHunterVariant(original.appearance, v.id))])
    for (const pose of ["idle", "run", "climb", "extract"]) for (const facing of [-1, 1]) {
      const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .4, scale: 1.3,
        jointRotations: { handBack: .7 }, extractionProgress: .4 }));
      const before = JSON.stringify(frame), registration = m.hunterLasershotRegistrationV258(visual, frame);
      assert.ok(registration);
      const transform = m.multiplyAffine(m.relativeBoneMatrix(frame, bind, "handBack"),
        m.multiplyAffine(registration, m.producedArsenalRigPlacement(visual).sourceToRig));
      const wrist = frame.bones.handBack, elbow = frame.bones.armBackLower;
      assert.ok(gap(m.transformPoint(transform, visual.pivot), { x: wrist.e, y: wrist.f }) < 1e-8);
      const dx = wrist.e - elbow.e, dy = wrist.f - elbow.f;
      assert.ok(Math.abs((-transform.c * dx - transform.d * dy) / (Math.hypot(transform.c, transform.d) * Math.hypot(dx, dy)) - 1) < 1e-10,
        "source-up continues the solved forearm, independent of the old hand's rotation");
      assert.ok(Math.abs(Math.hypot(transform.a, transform.b) - 72 / 1189 * 1.3) < 1e-10);
      assert.ok(Math.abs(Math.hypot(transform.c, transform.d) - 72 / 1189 * 1.3) < 1e-10);
      assert.equal(Math.sign(transform.a * transform.d - transform.b * transform.c), facing);
      assert.equal(JSON.stringify(frame), before); cases++;
    }
  t.diagnostic(`${cases} final anatomy/pose/direction registrations; no body changes`);
});

test("Lasershot waits for the real master or all nine articulated pieces and preserves retry fallback", async () => {
  const visual = m.producedArsenalById("lasershot-cyber-claw").visuals[0], sources = m.hunterLasershotAssetsV258(visual);
  assert.equal(sources.length, 10);
  const images = new Map();
  for (const source of sources) {
    const bytes = readPublicAssetV252(root, source.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), source.sha256);
    const info = await sharp(bytes).metadata(); assert.equal(info.width, source.width); assert.equal(info.height, source.height);
    images.set(source.src, { complete: true, naturalWidth: info.width, naturalHeight: info.height });
  }
  const get = src => images.get(src);
  assert.equal(m.hunterLasershotImagesReadyV258(visual, get), true);
  images.delete(sources[1].src);
  assert.equal(m.hunterLasershotImagesReadyV258(visual, get), false);
  assert.equal(m.hunterLasershotImagesReadyV258(visual, get, false), true);
  images.set(sources[0].src, { complete: false, naturalWidth: visual.width, naturalHeight: visual.height });
  assert.equal(m.hunterLasershotImagesReadyV258(visual, get, false), false);
});

test("coverage totals are live, deduplicated and separate usable equipment from the remaining studies", () => {
  const totals = m.hunterCustomizationCoverageTotalsV258();
  assert.equal(totals.referenceCount, 407);
  assert.equal(totals.arsenalReferenceCount, 48); assert.equal(totals.accessoryReferenceCount, 5);
  assert.equal(totals.referenceOnlyCount, 248); assert.equal(totals.producedStudyCount, 5); assert.equal(totals.missingArtCount, 243);
  const categorySum = totals.runtimeModuleCount + totals.modularReferenceCount + totals.arsenalReferenceCount
    + totals.accessoryReferenceCount + totals.tintStudyCount + totals.materialStudyCount + totals.referenceOnlyCount;
  assert.equal(categorySum, totals.referenceCount);
  assert.deepEqual(m.hunterCustomizationCoverageTotalsV258([...m.references, ...m.references]), totals);
});
