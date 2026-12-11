import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Execute both production compositions. DOM layout, image decoding and artistic
// fidelity remain separate browser checks; no renderer implementation is copied.
const root = new URL("../", import.meta.url).pathname;
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
export { HunterRigPreview } from './app/game/HunterRigPreview';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/playerProstheticsVisualV1';
export * from './app/game/systems/playerProstheticsV1';
export * from './app/game/hunterRig';
export * from './app/game/hunterMountedPose';
export * from './app/game/userHunterVariants';
export { defaultSave } from './app/game/save';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", jsx: "automatic", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const owner = "2026-12-10T08:00:00.000Z";
const now = "2026-12-10T09:00:00.000Z";
const context = { ownerCreatedAt: owner, now, clanMarks: 80, isBadBlood: false,
  presence: { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true } };
const command = (state, input) => m.transactPlayerProstheticsV1(state, context, {
  id: `inspection-clinical-${state?.revision ?? 0}`, expectedRevision: state?.revision ?? 0, ...input,
});
function medicalStates(side) {
  const severe = command(null, { action: "set-mode", mode: "severe" });
  assert.equal(severe.ok, true);
  const injured = m.recordPlayerSevereInjuryV1(severe.state, owner, {
    id: `inspection-injury-${side}`, sessionId: "inspection-hunt", missionId: "ruins-ancient-guardian",
    slot: side, source: "boss-finisher", severity: "severed", at: now,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(injured.ok, true);
  const repaired = command(injured.state, { action: "restore", slot: side });
  assert.equal(repaired.ok, true);
  return { absent: m.playerProstheticsVisualV1(injured.state, owner), fitted: m.playerProstheticsVisualV1(repaired.state, owner) };
}
const clinical = Object.fromEntries(["left-arm", "right-arm"].map(side => [side, medicalStates(side)]));
const base = m.defaultSave(owner).appearance;
const appearances = [base, m.selectUserHunterVariant(base, "series03-cyber-jawmask")];
const loadout = { armorId: "berserker", weaponIds: ["wristblades", "plasma-caster", "combistick"], gearIds: ["netgun", "motion-sensor"] };
const inspect = (appearance, prostheticsVisualV1) => ({ appearance, prostheticsVisualV1, ...loadout, inspectionMode: "biomask" });
const domSlot = (layer, appearance) => layer.userPartSlot ? `user-variant-${layer.userPartSlot}`
  : layer.id === "biomask" ? `mask-${appearance.biomaskId}` : layer.id;
function domImages(props) {
  const html = renderToStaticMarkup(createElement(m.HunterRigPreview, props));
  return [...html.matchAll(/<img\b[^>]*>/g)].map(([tag]) => ({
    slot: tag.match(/data-rig-slot="([^"]*)"/)?.[1], src: tag.match(/\bsrc="([^"]*)"/)?.[1],
  }));
}

test("bare DOM and traversal inspection preserve the exact absent or reconstructed arm without adding gear", () => {
  for (const [side, states] of Object.entries(clinical)) for (const [status, visual] of Object.entries(states))
    for (const appearance of appearances) for (const facing of [-1, 1]) for (const pose of ["idle", "run"]) {
      const frame = m.solveHunterRig({ pose, facing, phase: .37, speed: 170 });
      const props = { ...inspect(appearance, visual), rigFrame: frame, facing, showArmor: true, showGauntlet: true,
        trophyCarried: true, aiming: true, debugBones: true, mountedGripHands: true, mountedBodyProfileAmount: 1 };
      const before = JSON.stringify(props), bones = m.PLAYER_PROSTHETIC_ARM_BONES_V1[side];
      const layers = m.traversalAvatarLayersV246(props, frame, true);
      const healthy = m.traversalAvatarLayersV246({ ...props, prostheticsVisualV1: null }, frame, true);
      const affected = layers.filter(layer => bones.includes(layer.bone));
      assert.equal(affected.length, status === "fitted" ? 3 : 0, `${side}/${status}/${facing}/${pose}`);
      assert.ok(affected.every(layer => layer.prosthesisSide === side), "no organic segment can replace the fitted arm");
      assert.deepEqual(layers.filter(layer => !bones.includes(layer.bone)), healthy.filter(layer => !bones.includes(layer.bone)),
        "the selected head, mask, torso and opposite arm keep their source and exact transform");
      assert.ok(layers.every(layer => layer.prosthesisSide || layer.id.startsWith("body-") || layer.id === "biomask"
        || m.USER_HUNTER_BODY_SLOTS.includes(layer.userPartSlot) || layer.userPartSlot === "mask"), "only anatomical art and mask");
      for (const layer of affected) assert.equal(layer.src, m.playerProstheticArmPartsV1(visual)
        .find(part => part.part.bone === layer.bone).part.src, "the clinical source identity is preserved");
      for (const pass of ["all", "near", "far"]) {
        const images = domImages({ ...props, layerVisibility: pass });
        const expected = layers.filter(layer => m.hunterMountedBoneVisible(layer.bone, pass))
          .map(layer => ({ slot: domSlot(layer, appearance), src: layer.src }));
        const ordered = values => values.toSorted((a, b) => a.slot.localeCompare(b.slot));
        assert.deepEqual(ordered(images), ordered(expected), `DOM/Canvas agree for ${side}/${status}/${pass}`);
      }
      assert.equal(JSON.stringify(props), before, "inspection never changes the medical record, look, loadout or frame");
      assert.deepEqual(m.traversalAvatarLayersV246({ ...props, prostheticsVisualV1: null }, frame, true), healthy,
        "another actor with the same appearance keeps its own intact anatomy");
    }
});

test("Canvas inspection draws fitted source pixels once and never paints a missing arm or equipment", () => {
  const previous = { Image: globalThis.Image, document: globalThis.document };
  class TestImage {
    naturalWidth = 256;
    naturalHeight = 384;
    set src(value) { this.source = value; this.onload?.(); }
  }
  globalThis.Image = TestImage;
  // PR324 retains selected skin pigments and facial articulation in inspection.
  // Track the actual source through those offscreen compositions without
  // inventing a renderer. Clinical segments must still use the raw image.
  const paintedSources = new Set();
  globalThis.document = { createElement(tag) {
    assert.equal(tag, "canvas");
    const sources = new Set();
    const surface = { width: 0, height: 0,
      get source() { assert.equal(sources.size, 1, "a body surface keeps one anatomical source"); return [...sources][0]; },
      getContext(kind) { assert.equal(kind, "2d"); return context; } };
    const context = {
      canvas: surface, globalAlpha: 1,
      save() {}, restore() {}, transform() {}, setTransform() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, rect() {}, clip() {},
      fill() {}, stroke() {}, fillRect() {}, ellipse() {},
      clearRect() { sources.clear(); },
      drawImage(image) { sources.add(image.source); paintedSources.add(image.source); },
      getImageData(_x, _y, width, height) {
        const data = new Uint8ClampedArray(width * height * 4);
        for (let i = 0; i < data.length; i += 4) data.set([127, 127, 127, 255], i);
        return { width, height, data, source: surface.source };
      },
      putImageData(pixels) { sources.add(pixels.source); },
    };
    return surface;
  } };
  try {
    for (const states of Object.values(clinical)) for (const visual of Object.values(states)) for (const appearance of appearances) {
      const frame = m.solveHunterRig({ pose: "run", facing: -1, phase: .37 });
      const props = inspect(appearance, visual), layers = m.traversalAvatarLayersV246(props, frame);
      const calls = [];
      const canvas = { save() {}, restore() {}, transform(...values) { calls.push(["matrix", values]); },
        beginPath() {}, rect() {}, clip() {}, drawImage(image, ...bounds) { calls.push(["image", image.source, bounds, image]); } };
      const result = m.drawTraversalAvatarV246(canvas, props, frame);
      assert.deepEqual(result, { selected: layers.length, ready: layers.length, failed: 0 });
      assert.deepEqual(calls.filter(call => call[0] === "image").map(call => call[1]), layers.map(layer => layer.src));
      assert.deepEqual(calls.filter(call => call[0] === "matrix").map(call => call[1]), layers.map(layer => Object.values(layer.matrix)));
      const fitted = layers.filter(layer => layer.prosthesisSide);
      for (const layer of fitted) {
        const drawn = calls.filter(call => call[0] === "image" && call[1] === layer.src);
        assert.equal(drawn.length, 1);
        assert.ok(drawn[0][3] instanceof TestImage, "clinical pixels reach the final canvas without a painted substitute");
        assert.equal(paintedSources.has(layer.src), false, "skin and facial processing never paint a fitted clinical segment");
      }
    }
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
