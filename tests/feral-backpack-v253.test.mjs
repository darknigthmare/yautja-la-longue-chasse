import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterFeralBackpackV253';
  export { default as FeralBackpackLayer } from './app/game/FeralBackpackLayerV253';
  export * from './app/game/hunterGoldenAngelScabbardV252';
  export * from './app/game/hunterRig';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, selectUserHunterPart, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { defaultSave, normalizeSave } from './app/game/save';
  export { PRODUCED_ARSENAL } from './app/game/producedArsenal';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", jsx: "automatic",
  write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const spec = m.FERAL_BACKPACK_V253;
const original = m.defaultSave("2026-12-09T00:00:00.000Z");
const selected = m.selectFeralBackpackV253(original.appearance, spec.referenceId);
const bind = m.solveHunterRig({ pose: "idle", facing: 1 });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("the original Feral backpack identity, socket and complete opaque silhouette survive the retained clip", async t => {
  const image = m.feralBackpackSourceV253();
  assert.ok(image);
  const bytes = readPublicAssetV252(root, image.src);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), spec.source.sha256);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 1024); assert.equal(info.height, 1536);
  const { registrationPoint: p, clipBounds: r } = spec.source;
  assert.ok(data[(p.y * info.width + p.x) * 4 + 3] >= 128);
  let visible = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] < 128) continue;
    visible++;
    assert.ok(x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height,
      "the clip only rejects the low-alpha external halo, never a retained opaque source pixel");
  }
  assert.ok(visible > 500000);
  assert.equal(image.artStatus, "generated-unvalidated");
  assert.equal(image.canonicalFidelity, "not-certified-1-to-1");
  assert.equal(m.PRODUCED_ARSENAL.some(entry => entry.visuals.some(v => v.id === image.id)), false,
    "a dorsal cosmetic is not promoted to a weapon, gear item or bonus");
  t.diagnostic(`${visible} source pixels with alpha >= 128 retained; source bytes unchanged`);
});

test("exact-reference and source guards reject substituted identities and unselected cosmetics", () => {
  const image = m.feralBackpackSourceV253();
  for (const patch of [{ id: "feral-backpack" }, { sha256: "0".repeat(64) }, { width: 1000 },
    { height: 1000 }, { src: "/wrong.png" }, { referenceIds: [] }, { artStatus: "validated" }])
    assert.equal(m.feralBackpackSourceV253([{ ...image, ...patch }]), null);
  assert.equal(m.feralBackpackSourceV253([image, image]), null);
  assert.equal(m.feralBackpackSourceV253([]), null);
  for (const wrong of [undefined, "feral-backpack", spec.source.assetId, "Feral", m.GOLDEN_ANGEL_SCABBARD_V252.referenceId])
    assert.strictEqual(m.selectFeralBackpackV253(original.appearance, wrong), original.appearance);
  assert.equal(m.feralBackpackV253(original.appearance, bind), null);
  assert.deepEqual(m.feralBackpackAssetsV253(original.appearance), []);
  assert.deepEqual(m.feralBackpackAssetsV253(selected).map(x => x.id), [spec.source.assetId]);
  const badFrame = structuredClone(bind); badFrame.localMatrices.armBackUpper.e = NaN;
  assert.equal(m.feralBackpackV253(selected, badFrame), null);
});

test("the rigid source follows every current anatomy and pose without changing the solved body", t => {
  const appearances = [selected, ...m.USER_HUNTER_VARIANTS.map(v => m.selectUserHunterVariant(selected, v.id))];
  let cases = 0, maximumAttachmentGap = 0;
  for (const appearance of appearances) for (const pose of ["idle", "walk", "run", "jump", "fall", "climb", "extract"])
    for (const facing of [-1, 1]) for (const scale of [.6, 1.7]) {
      const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37,
        speed: 170, extractionProgress: .4, scale, worldX: 211, worldY: -82 }));
      const before = JSON.stringify(frame), layer = m.feralBackpackV253(appearance, frame);
      assert.ok(layer);
      const error = gap(m.transformPoint(layer.matrix, spec.source.registrationPoint), layer.attachment);
      maximumAttachmentGap = Math.max(maximumAttachmentGap, error); assert.ok(error < 1e-8);
      const matrix = layer.matrix, expectedScale = layer.sourceScale * scale;
      assert.ok(Math.abs(Math.hypot(matrix.a, matrix.b) - expectedScale) < 1e-10);
      assert.ok(Math.abs(Math.hypot(matrix.c, matrix.d) - expectedScale) < 1e-10);
      assert.ok(Math.abs(matrix.a * matrix.c + matrix.b * matrix.d) < 1e-10, "no shear or asymmetric source scaling");
      assert.equal(Math.sign(matrix.a * matrix.d - matrix.b * matrix.c), facing);
      assert.equal(layer.ownerBone, "torso"); assert.equal(layer.replacesUserSlot, "backpack");
      assert.ok(layer.z < 0, "anatomy and dreadlocks paint in front of this dorsal layer");
      assert.equal(JSON.stringify(frame), before); cases++;
    }
  // The merged catalogue includes every newly admitted modular body too.
  // Keep the full seven-pose, two-direction, two-scale coverage as it grows.
  assert.equal(cases, (m.USER_HUNTER_VARIANTS.length + 1) * 7 * 2 * 2);
  t.diagnostic(`${cases} anatomy/pose/direction/scale cases; maximum attachment gap ${maximumAttachmentGap} px`);
});

test("arms cannot drag the backpack and turning mirrors all retained source corners", () => {
  const right = m.feralBackpackV253(selected, bind);
  const movingArms = m.feralBackpackV253(selected, m.solveHunterRig({ pose: "idle", facing: 1,
    jointRotations: { armBackUpper: 1.2, armFrontUpper: -.9 } }));
  assert.deepEqual(movingArms, right);
  const left = m.feralBackpackV253(selected, m.solveHunterRig({ pose: "idle", facing: -1 }));
  for (const point of right.clip) {
    const a = m.transformPoint(right.matrix, point), b = m.transformPoint(left.matrix, point);
    assert.ok(Math.abs(a.x + b.x - 256) < 1e-9); assert.ok(Math.abs(a.y - b.y) < 1e-9);
  }
});

test("selection, removal and save/reload preserve anatomy, part overrides, equipment and Golden Angel", () => {
  let prior = m.selectUserHunterVariant(original.appearance, "observations-hornhead");
  assert.equal(prior.userVariant?.variantId, "observations-hornhead");
  prior = m.selectGoldenAngelScabbardV252(prior, m.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
  const appearance = m.selectFeralBackpackV253(prior, spec.referenceId);
  assert.deepEqual(appearance.userVariant, prior.userVariant);
  assert.deepEqual(appearance.producedArsenalSelections, prior.producedArsenalSelections);
  assert.strictEqual(m.selectFeralBackpackV253(appearance, spec.referenceId), appearance);
  const saved = m.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance })));
  assert.equal(saved.appearance.officialSelectionsV181.dos, spec.referenceId);
  assert.equal(saved.appearance.officialSelectionsV181["dos-ornement"], m.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
  assert.deepEqual(saved.appearance.userVariant, prior.userVariant);
  assert.deepEqual(saved.loadout, original.loadout); assert.deepEqual(saved.inventory, original.inventory);
  const frame = m.retargetUserHunterRigFrame(saved.appearance, bind);
  assert.ok(m.feralBackpackV253(saved.appearance, frame));
  assert.ok(m.goldenAngelScabbardV252(saved.appearance, ["sword"], frame, { activeWeaponId: null }));
  const removed = m.clearFeralBackpackV253(saved.appearance);
  assert.equal(m.feralBackpackV253(removed, frame), null);
  assert.deepEqual(removed.userVariant, prior.userVariant, "removal reveals the unchanged previous modular support");
  assert.deepEqual(removed.producedArsenalSelections, prior.producedArsenalSelections);
  assert.equal(removed.officialSelectionsV181["dos-ornement"], m.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
  assert.strictEqual(m.clearFeralBackpackV253(removed), removed);
  const restoredPart = m.selectUserHunterPart(saved.appearance, "backpack", undefined);
  assert.equal(m.feralBackpackSelectedV253(restoredPart), false,
    "an explicit valid modular backpack choice supersedes the Feral accessory");
  assert.equal(restoredPart.officialSelectionsV181["dos-ornement"], m.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
  assert.equal(m.feralBackpackSelectedV253(m.selectUserHunterPart(saved.appearance, "backpack", "not-a-real-part")), true,
    "an invalid modular choice cannot erase the selected accessory");
  assert.deepEqual(m.normalizeSave(JSON.parse(JSON.stringify(original))).appearance, original.appearance);
});

test("Canvas shares owner alpha, validates image readiness and restores context even when a draw fails", () => {
  const layer = m.feralBackpackV253(selected, bind), calls = [], stack = [];
  const context = {
    globalAlpha: .27,
    save() { stack.push(this.globalAlpha); calls.push("save"); },
    restore() { this.globalAlpha = stack.pop(); calls.push("restore"); },
    transform(...matrix) { calls.push(matrix); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {},
    drawImage(image, ...args) { calls.push({ alpha: this.globalAlpha, image, args }); },
  };
  const image = { naturalWidth: 1024, naturalHeight: 1536 };
  for (const malformed of [null, { ...image, naturalWidth: 0 }, { ...image, naturalHeight: 1400 }])
    assert.equal(m.drawFeralBackpackLayerV253(context, layer, malformed), false);
  assert.equal(calls.length, 0);
  assert.equal(m.drawFeralBackpackLayerV253(context, layer, image), true);
  assert.equal(calls.find(x => x?.alpha !== undefined).alpha, .27);
  assert.equal(context.globalAlpha, .27); assert.equal(stack.length, 0);
  context.drawImage = () => { throw new Error("decode unavailable"); };
  assert.throws(() => m.drawFeralBackpackLayerV253(context, layer, image), /decode unavailable/);
  assert.equal(context.globalAlpha, .27); assert.equal(stack.length, 0);
});

test("the DOM layer keeps the exact source once, its clip and owner matrix without imposing opacity", () => {
  const layer = m.feralBackpackV253(selected, bind);
  const html = renderToStaticMarkup(createElement(m.FeralBackpackLayer, { layer }));
  assert.equal([...html.matchAll(/data-feral-backpack-v253="backpack"/g)].length, 1);
  assert.equal([...html.matchAll(/<image\b/g)].length, 1);
  assert.ok(html.includes(`href="${layer.visual.src}"`));
  assert.match(html, /data-feral-backpack-owner-v253="torso"/);
  assert.match(html, /clip-path="url\(#/);
  assert.doesNotMatch(html, /opacity|NaN|Infinity/);
  assert.equal(renderToStaticMarkup(createElement(m.FeralBackpackLayer, { layer: null })), "");
});
