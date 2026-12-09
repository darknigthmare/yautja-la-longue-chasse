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
  export * from './app/game/hunterWristComputerV254';
  export { default as WristComputerLayer } from './app/game/WristComputerLayerV254';
  export * from './app/game/hunterRig';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, selectUserHunterPart, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { defaultSave, normalizeSave } from './app/game/save';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", jsx: "automatic",
  write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const profiles = m.WRIST_COMPUTER_PROFILES_V254;
const original = m.defaultSave("2026-12-09T00:00:00.000Z");
const bind = m.solveHunterRig({ pose: "idle", facing: 1 });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pointInside = (p, polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
};

test("both new atlases retain their exact bytes, independent occupied parts and non-certified provenance", async t => {
  assert.deepEqual(profiles.map(p => p.id), ["jungle-hunter", "city-hunter"]);
  const counts = {};
  for (const profile of profiles) {
    const { asset } = profile, bytes = readPublicAssetV252(root, asset.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, asset.width); assert.equal(info.height, asset.height);
    assert.equal(asset.artStatus, "generated-unvalidated"); assert.equal(asset.canonicalFidelity, "not-certified-1-to-1");
    const occupied = [0, 0, 0], clips = [profile.base.clip, profile.outer.clip, profile.inner.clip];
    let transparent = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (alpha === 0) transparent++;
      if (alpha < 128) continue;
      const owners = clips.map(poly => pointInside({ x: x + .5, y: y + .5 }, poly));
      assert.equal(owners.filter(Boolean).length, 1, "every retained source pixel belongs to exactly one atlas part");
      occupied[owners.indexOf(true)]++;
    }
    assert.ok(transparent > info.width * info.height * .25);
    assert.ok(occupied.every(n => n > 10000), "base, outer and inner have real occupied pixels");
    for (const source of profile.sourceReferences) assert.equal(createHash("sha256")
      .update(readPublicAssetV252(root, source.src)).digest("hex"), source.sha256, "the former reference source remains untouched");
    counts[profile.id] = occupied;
  }
  t.diagnostic(JSON.stringify({ retainedBaseOuterInnerPixels: counts }));
});

test("one valid explicit source wins over the modular shell without altering campaign equipment ownership", () => {
  assert.deepEqual(m.wristComputerAssetsV254(original.appearance), []);
  for (const profile of profiles) {
    const selected = m.selectWristComputerV254(original.appearance, profile.referenceId);
    assert.equal(m.resolveWristComputerOwnerV254(selected, { equippedModelId: "wolf", hasModularGauntlet: true }).profileId, profile.id);
    assert.deepEqual(m.wristComputerAssetsV254(selected), [profile.asset]);
    assert.strictEqual(m.selectWristComputerV254(selected, profile.referenceId), selected);
    for (const wrong of [undefined, profile.id, profile.asset.id, "city-hunter-gauntlet", "wolf"])
      assert.strictEqual(m.selectWristComputerV254(selected, wrong), selected);
    assert.equal(m.wristComputerV254(original.appearance, bind), null);
    const removed = m.clearWristComputerV254(selected);
    assert.deepEqual(m.resolveWristComputerOwnerV254(removed, { equippedModelId: "wolf", hasModularGauntlet: true }),
      { kind: "modular-gauntlet", slot: "gauntlet-front" });
    assert.deepEqual(m.resolveWristComputerOwnerV254(removed, { equippedModelId: "wolf" }), { kind: "campaign-gauntlet", modelId: "wolf" });
    assert.strictEqual(m.clearWristComputerV254(removed), removed);
  }
  assert.deepEqual(m.resolveWristComputerOwnerV254(original.appearance, { equippedModelId: "unknown" }),
    { kind: "campaign-gauntlet", modelId: "jungle-hunter" });
  const unrelated = { ...original.appearance, officialSelectionsV181: { gauntlet: "gauntlet-phgjotun-jotun-shock-gauntlet" } };
  assert.strictEqual(m.clearWristComputerV254(unrelated), unrelated);
});

test("both hinge endpoints and both forearm sockets remain attached across current anatomies, poses and opening phases", t => {
  let cases = 0, maximumHingeError = 0, maximumSocketError = 0;
  for (const profile of profiles) {
    const baseAppearance = m.selectWristComputerV254(original.appearance, profile.referenceId);
    const appearances = [baseAppearance, ...m.USER_HUNTER_VARIANTS.map(v => m.selectUserHunterVariant(baseAppearance, v.id))];
    for (const appearance of appearances) for (const pose of ["idle", "walk", "run", "jump", "fall", "climb", "extract"])
      for (const facing of [-1, 1]) for (const progress of [0, .35, .58, .7, 1]) {
        const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37,
          speed: 170, extractionProgress: .4, scale: .8, worldX: 211, worldY: -82 }));
        const before = JSON.stringify(frame), assembly = m.wristComputerV254(appearance, frame, { openProgress: progress });
        assert.ok(assembly); assert.equal(assembly.ownerBone, "armFrontLower");
        assert.equal(assembly.replacesUserSlot, "gauntlet-front");
        const [base, lid] = assembly.layers;
        for (const [source, target] of [[profile.base.elbowSocket, assembly.elbowAttachment], [profile.base.wristSocket, assembly.wristAttachment]]) {
          const error = gap(m.transformPoint(base.matrix, source), target); maximumSocketError = Math.max(maximumSocketError, error);
          assert.ok(error < 1e-8);
        }
        assert.ok(Math.abs(base.matrix.a * base.matrix.c + base.matrix.b * base.matrix.d) < 1e-10, "the base has no shear");
        assert.ok(Math.abs(Math.hypot(base.matrix.a, base.matrix.b) - Math.hypot(base.matrix.c, base.matrix.d)) < 1e-10,
          "the complete gauntlet is never squashed to fit a limb");
        assert.equal(Math.sign(base.matrix.a * base.matrix.d - base.matrix.b * base.matrix.c), facing);
        if (lid) {
          const face = lid.part === "lid-outer" ? profile.outer : profile.inner;
          for (const [source, target] of [[face.hingeTop, assembly.hingeTop], [face.hingeBottom, assembly.hingeBottom]]) {
            const error = gap(m.transformPoint(lid.matrix, source), target); maximumHingeError = Math.max(maximumHingeError, error);
            assert.ok(error < 1e-8, "the real hinge edge cannot drift while opening");
          }
        }
        assert.equal(JSON.stringify(frame), before); cases++;
      }
  }
  assert.equal(cases, 2 * (m.USER_HUNTER_VARIANTS.length + 1) * 7 * 2 * 5);
  t.diagnostic(`${cases} body/pose/facing/opening cases; maximum socket gap ${maximumSocketError}, hinge gap ${maximumHingeError} px`);
});

test("the exterior covers the same base while opening exposes its inner face only after edge-on", () => {
  for (const profile of profiles) {
    const appearance = m.selectWristComputerV254(original.appearance, profile.referenceId);
    const closed = m.wristComputerV254(appearance, bind, { openProgress: 0 });
    const opened = m.wristComputerV254(appearance, bind, { openProgress: 1 });
    const edge = m.wristComputerV254(appearance, bind, { openProgress: Math.PI / (2 * profile.mount.maximumOpenAngle) });
    assert.equal(closed.layers[1].part, "lid-outer"); assert.equal(opened.layers[1].part, "lid-inner");
    assert.equal(edge.layers.length, 1, "an exactly edge-on lid does not produce a singular image draw");
    assert.deepEqual(opened.layers[0], closed.layers[0], "the entire housing never swaps on opening");
    assert.deepEqual(opened.hingeTop, closed.hingeTop); assert.deepEqual(opened.hingeBottom, closed.hingeBottom);
    const beforeEdge = m.wristComputerLidRegistrationV254(profile, .57), afterEdge = m.wristComputerLidRegistrationV254(profile, .61);
    assert.equal(beforeEdge.part, "lid-outer"); assert.equal(afterEdge.part, "lid-inner");
  }
});

test("gripping forces a closed device, hand rotations cannot drag it and malformed sockets fail closed", () => {
  for (const profile of profiles) {
    const appearance = m.selectWristComputerV254(original.appearance, profile.referenceId);
    const closed = m.wristComputerV254(appearance, bind);
    const grip = m.wristComputerV254(appearance, bind, { openProgress: 1, handsOccupied: true });
    assert.deepEqual(grip, closed);
    const handTurn = m.solveHunterRig({ pose: "idle", facing: 1, jointRotations: { handFront: 1.1 } });
    assert.deepEqual(m.wristComputerV254(appearance, handTurn), closed);
    const elbowTurn = m.solveHunterRig({ pose: "idle", facing: 1, jointRotations: { armFrontLower: .8 } });
    assert.notDeepEqual(m.wristComputerV254(appearance, elbowTurn).layers[0].matrix, closed.layers[0].matrix);
    const broken = structuredClone(bind); broken.localMatrices.handFront.e = NaN;
    assert.equal(m.wristComputerV254(appearance, broken), null);
    broken.localMatrices.handFront.e = 0; broken.localMatrices.handFront.f = 0;
    assert.equal(m.wristComputerV254(appearance, broken), null);
  }
});

test("opening response is frame-rate independent and pause or invalid time cannot advance it", () => {
  for (const hz of [30, 60, 144]) {
    let value = 0;
    for (let i = 0; i < hz; i++) value = m.stepWristComputerOpenV254(value, 1 / hz, true);
    assert.ok(Math.abs(value - (1 - Math.exp(-11))) < 1e-12);
  }
  for (const bad of [NaN, Infinity, -Infinity, -1, 0]) assert.equal(m.stepWristComputerOpenV254(.37, bad, true), .37);
  assert.equal(m.stepWristComputerOpenV254(.8, 1, true, true), 0);
  assert.equal(m.normalizeWristComputerOpenV254(NaN), 0); assert.equal(m.normalizeWristComputerOpenV254(Infinity), 0);
  assert.equal(m.normalizeWristComputerOpenV254(-2), 0); assert.equal(m.normalizeWristComputerOpenV254(2), 1);
  assert.equal(m.normalizeWristComputerOpenV254(true), 1); assert.equal(m.normalizeWristComputerOpenV254(false), 0);
});

test("save/reload and removal preserve the selected body, previous modular gauntlet, inventory and campaign receipts", () => {
  const prior = m.selectUserHunterVariant(original.appearance, "observations-hornhead");
  for (const profile of profiles) {
    const appearance = m.selectWristComputerV254(prior, profile.referenceId);
    const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance })));
    assert.equal(restored.appearance.officialSelectionsV181.gauntlet, profile.referenceId);
    assert.deepEqual(restored.appearance.userVariant, prior.userVariant);
    assert.deepEqual(restored.loadout, original.loadout); assert.deepEqual(restored.inventory, original.inventory);
    assert.deepEqual(restored.gauntletV134, original.gauntletV134);
    assert.ok(m.wristComputerV254(restored.appearance, m.retargetUserHunterRigFrame(restored.appearance, bind)));
    const removed = m.clearWristComputerV254(restored.appearance);
    assert.equal(m.wristComputerV254(removed, bind), null);
    assert.deepEqual(removed.userVariant, prior.userVariant, "removal reveals the unchanged previous modular selection");
  }
  assert.deepEqual(m.normalizeSave(JSON.parse(JSON.stringify(original))).appearance, original.appearance);
});

test("Canvas and DOM use one registered source, preserve parent cloak alpha and restore context after draw errors", () => {
  for (const profile of profiles) {
    const appearance = m.selectWristComputerV254(original.appearance, profile.referenceId);
    const assembly = m.wristComputerV254(appearance, bind, { openProgress: 1 });
    for (const layer of assembly.layers) {
      const calls = [], stack = [];
      const context = { globalAlpha: .29,
        save() { stack.push(this.globalAlpha); calls.push("save"); }, restore() { this.globalAlpha = stack.pop(); calls.push("restore"); },
        transform(...matrix) { calls.push(matrix); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {},
        drawImage(image, ...args) { calls.push({ alpha: this.globalAlpha, image, args }); },
      };
      const image = { naturalWidth: profile.asset.width, naturalHeight: profile.asset.height };
      for (const invalid of [null, { ...image, naturalWidth: 0 }, { ...image, naturalHeight: 1 }])
        assert.equal(m.drawWristComputerLayerV254(context, layer, invalid), false);
      assert.equal(calls.length, 0);
      assert.equal(m.drawWristComputerLayerV254(context, layer, image), true);
      assert.equal(calls.find(c => typeof c === "object" && !Array.isArray(c)).alpha, .29);
      assert.equal(context.globalAlpha, .29); assert.equal(stack.length, 0);
      context.drawImage = () => { throw new Error("GPU image disposed"); };
      assert.throws(() => m.drawWristComputerLayerV254(context, layer, image), /disposed/);
      assert.equal(context.globalAlpha, .29); assert.equal(stack.length, 0); assert.equal(calls.at(-1), "restore");
      const markup = renderToStaticMarkup(createElement(m.WristComputerLayer, { layer }));
      assert.ok(markup.includes(`data-wrist-computer-part-v254="${layer.part}"`));
      assert.ok(markup.includes(profile.asset.src)); assert.ok(markup.includes("clipPath"));
      assert.ok(markup.includes(`matrix(${Object.values(layer.matrix).join(" ")})`));
      assert.ok(!markup.includes("opacity:"), "parent owns cloak opacity");
    }
  }
});

test("the Canvas assembly applies cloak once after composing its base and lid, and reuses that surface for a moving arm", () => {
  for (const profile of profiles) {
    const appearance = m.selectWristComputerV254(original.appearance, profile.referenceId);
    const assembly = m.wristComputerV254(appearance, bind);
    const image = { naturalWidth: profile.asset.width, naturalHeight: profile.asset.height };
    const internalDraws = [], parentDraws = [], stack = [];
    const drawing = { globalAlpha: 1, save() {}, restore() {}, transform() {}, setTransform() {}, clearRect() {},
      beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, drawImage() { internalDraws.push(this.globalAlpha); } };
    const surface = { width: 0, height: 0, getContext: () => drawing };
    let surfaces = 0;
    const factory = () => { surfaces++; return surface; };
    const context = { globalAlpha: .29,
      save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); }, transform() {},
      drawImage(source) { parentDraws.push({ source, alpha: this.globalAlpha }); },
    };
    assert.equal(m.drawWristComputerAssemblyV254(context, assembly, image, factory), true);
    assert.deepEqual(internalDraws, [1, 1], "both solid parts are first composed without owner fading");
    assert.deepEqual(parentDraws, [{ source: surface, alpha: .29 }], "owner fading applies once to the finished object");
    const moving = m.wristComputerV254(appearance, m.solveHunterRig({ pose: "run", facing: -1, phase: .37 }));
    assert.equal(m.drawWristComputerAssemblyV254(context, moving, image, factory), true);
    assert.equal(surfaces, 1); assert.equal(internalDraws.length, 2, "pose changes do not redraw a static source composite");
    assert.equal(context.globalAlpha, .29); assert.equal(stack.length, 0);
    context.drawImage = () => { throw new Error("surface unavailable"); };
    assert.throws(() => m.drawWristComputerAssemblyV254(context, assembly, image, factory), /surface unavailable/);
    assert.equal(context.globalAlpha, .29); assert.equal(stack.length, 0);
  }
});
