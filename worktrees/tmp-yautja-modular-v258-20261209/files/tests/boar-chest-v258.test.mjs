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

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterBoarChestV258';
  export * from './app/game/hunterEquipmentV254';
  export * from './app/game/hunterRig';
  export { defaultSave, normalizeSave } from './app/game/save';
  export { selectUserHunterVariant, selectUserHunterPart, userHunterVariantParts, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { traversalAvatarLayersV246 } from './app/game/homeworldTraversalAvatarV246';
  export { HunterRigPreview } from './app/game/HunterRigPreview';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", jsx: "automatic", write: false, logLevel: "silent" });
const loaded = { exports: {} }; new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports, save = m.defaultSave("2026-12-09T00:00:00.000Z"), spec = m.BOAR_CHEST_V258;
const selected = m.selectBoarChestV258(save.appearance, spec.referenceId);

test("the retained Boar file keeps its exact native bytes, bounds and unvalidated provenance", async () => {
  const bytes = readPublicAssetV252(root, spec.source.src), metadata = await sharp(bytes).metadata();
  assert.equal(createHash("sha256").update(bytes).digest("hex"), spec.source.sha256);
  assert.deepEqual([metadata.width, metadata.height], [spec.source.width, spec.source.height]);
  assert.equal(spec.artStatus, "generated-unvalidated");
  assert.equal(spec.canonicalFidelity, "not-certified-1-to-1");
  assert.equal(m.boarChestSourceV258().id, spec.source.id);
  assert.equal(m.hunterEquipmentInfoV254(spec.referenceId).kind, "armor-overlay");
});

test("exact selection and removal survive the real save normalizer without granting armor or changing anatomy", () => {
  for (const id of ["boar", spec.source.id, "armure-piece-necaother-stalker-plastron", null])
    assert.strictEqual(m.selectBoarChestV258(save.appearance, id), save.appearance);
  const roundtrip = m.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: selected })));
  assert.ok(m.boarChestSelectedV258(roundtrip.appearance));
  assert.deepEqual(roundtrip.loadout, save.loadout); assert.deepEqual(roundtrip.inventory, save.inventory);
  assert.equal(roundtrip.appearance.bodyMorphId, save.appearance.bodyMorphId);
  assert.deepEqual(m.boarChestAssetsV258(m.clearBoarChestV258(selected)), []);
  const unrelated = { ...save.appearance, officialSelectionsV181: { "armure-piece": "unrelated" } };
  assert.strictEqual(m.clearBoarChestV258(unrelated), unrelated);
});

test("uniform registration follows each current torso in both facings and does not change anatomy", t => {
  const appearances = ["classic", "elder", "super", "feral", "huntress", "young"].map(bodyMorphId => ({ ...selected, bodyMorphId }));
  for (const id of ["observations-hornhead", "observations-spiked-tail", "series02-rhino-rider"])
    appearances.push(m.selectUserHunterVariant(selected, id));
  let cases = 0, maximumAttachmentError = 0;
  for (const appearance of appearances) for (const facing of [-1, 1]) for (const pose of ["idle", "run", "crouch", "climb"]) {
    const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37, bodyMorphId: appearance.bodyMorphId }));
    const before = JSON.stringify(frame), layer = m.boarChestV258(appearance, frame);
    assert.ok(layer); assert.equal(JSON.stringify(frame), before);
    const point = m.transformPoint(layer.matrix, spec.source.registrationPoint);
    maximumAttachmentError = Math.max(maximumAttachmentError, Math.hypot(point.x - layer.attachment.x, point.y - layer.attachment.y));
    const torso = frame.bones.torso, unit = layer.sourceScale;
    for (const key of ["a", "b", "c", "d"]) assert.ok(Math.abs(layer.matrix[key] - torso[key] * unit) < 1e-10);
    assert.equal(layer.ownerBone, "torso"); cases++;
  }
  assert.ok(maximumAttachmentError < 1e-9); t.diagnostic(JSON.stringify({ cases, maximumAttachmentError }));
});

test("replacement suppresses the complete old chest while a new modular chest choice takes precedence", () => {
  const appearance = m.selectUserHunterVariant(selected, "observations-hornhead");
  const parts = m.userHunterVariantParts(appearance), chest = parts.find(part => part.slot === "chest");
  assert.ok(chest);
  const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: "idle", facing: 1 }));
  const layers = m.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: [], gearIds: [] }, frame, false);
  assert.equal(layers.filter(layer => layer.id === "boar-chest-v258").length, 1);
  assert.ok(!layers.some(layer => layer.src === chest.src));
  assert.ok(m.hunterEquipmentReplacesSlotV254(appearance, "chest-accent"));
  assert.ok(!m.hunterEquipmentReplacesSlotV254(appearance, "torso-net"));
  const replaced = m.selectUserHunterPart(appearance, "chest", chest.id);
  assert.ok(!m.boarChestSelectedV258(replaced));
  assert.ok(m.boarChestSelectedV258(m.selectUserHunterPart(appearance, "belt", undefined)));
});

test("native traversal replaces one chest and the real preview respects removal of armor", () => {
  const frame = m.solveHunterRig({ pose: "idle", facing: 1, bodyMorphId: selected.bodyMorphId });
  const layers = m.traversalAvatarLayersV246({ appearance: selected, armorId: "scout", weaponIds: [], gearIds: [] }, frame, false);
  assert.equal(layers.filter(layer => layer.id === "boar-chest-v258").length, 1);
  assert.ok(!layers.some(layer => layer.id.startsWith("armor-chest")));
  const render = showArmor => renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: selected, armorId: "scout", weaponIds: [], gearIds: [], showArmor,
  }));
  assert.match(render(true), /data-boar-chest-v258=/);
  assert.doesNotMatch(render(false), /data-boar-chest-v258=/);
});

test("the Canvas source check and parent alpha survive a failed image draw", () => {
  const layer = m.boarChestV258(selected, m.solveHunterRig({ pose: "idle", facing: 1 }));
  let depth = 0, restored = 0;
  const context = { globalAlpha: .31, save() { depth++; }, restore() { depth--; restored++; },
    transform() {}, drawImage() { assert.equal(this.globalAlpha, .31); throw new Error("GPU upload failed"); } };
  assert.equal(m.drawBoarChestV258(context, layer, { width: 1, height: 1 }), false);
  assert.throws(() => m.drawBoarChestV258(context, layer, { naturalWidth: spec.source.width, naturalHeight: spec.source.height }), /GPU upload/);
  assert.equal(depth, 0); assert.equal(restored, 1); assert.equal(context.globalAlpha, .31);
});
