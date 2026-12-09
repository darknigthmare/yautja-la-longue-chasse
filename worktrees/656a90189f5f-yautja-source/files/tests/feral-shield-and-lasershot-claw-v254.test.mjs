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
  export * from './app/game/hunterFeralShieldV254';
  export * from './app/game/hunterLasershotClawV254';
  export * from './app/game/hunterLasershotClawContactV254';
  export { default as FeralShieldLayer } from './app/game/FeralShieldLayerV254';
  export { default as LasershotClawLayer } from './app/game/LasershotClawLayerV254';
  export * from './app/game/hunterRig';
  export * from './app/game/systems/huntMeleeCombat';
  export { USER_HUNTER_VARIANTS, USER_HUNTER_PARTS, selectUserHunterVariant, selectUserHunterPart, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { defaultSave, normalizeSave } from './app/game/save';
  export { PRODUCED_ARSENAL } from './app/game/producedArsenal';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", jsx: "automatic", write: false, logLevel: "silent" });
const loaded = { exports: {} }; new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports, shieldSpec = m.FERAL_SHIELD_V254, clawSpec = m.LASERSHOT_CLAW_V254;
const original = m.defaultSave("2026-12-09T00:00:00.000Z");
const selected = m.selectLasershotClawV254(m.selectFeralShieldV254(original.appearance, shieldSpec.referenceIds.folded), clawSpec.referenceId);
const bind = m.solveHunterRig({ pose: "idle", facing: 1 }), distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("the retained shield sources and new grip keep their source identities, alpha and complete opaque silhouettes", async t => {
  const entries = [...Object.entries(m.feralShieldSourcesV254()).map(([state, asset]) => [state, asset, shieldSpec.sources[state]]),
    ["grip", m.lasershotClawSourcesV254().grip, clawSpec.sources.grip]];
  let retainedPixels = 0;
  for (const [state, image, spec] of entries) {
    const bytes = readPublicAssetV252(root, image.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), spec.sha256);
    assert.equal(bytes.length, image.bytes);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, spec.width); assert.equal(info.height, spec.height);
    const r = spec.clipBounds; let count = 0, transparent = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (!alpha) transparent++;
      if (alpha < 128) continue;
      count++; assert.ok(x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height, `${state}: opaque pixel outside retained source clip`);
    }
    assert.ok(count > 400000); assert.ok(transparent > 10000); retainedPixels += count;
    assert.equal(image.artStatus, "generated-unvalidated"); assert.equal(image.canonicalFidelity, "not-certified-1-to-1");
  }
  t.diagnostic(`${retainedPixels} source pixels with alpha >= 128 preserved by shield/grip clips`);
});

test("the open original is byte-identical while its toy peg is excluded from the anatomical hand", async t => {
  const image = m.lasershotClawSourcesV254().open, spec = clawSpec.sources.open;
  const bytes = readPublicAssetV252(root, image.src);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), spec.sha256);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const r = spec.clipBounds; let retained = 0, hidden = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] < 128) continue;
    if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) retained++; else hidden++;
  }
  assert.ok(retained > 300000); assert.ok(hidden > 20000);
  assert.equal(spec.wristPoint.y, r.y + r.height);
  assert.ok(1260 > r.y + r.height, "the former toy-peg pivot must never be treated as the visible wrist socket");
  const gripBytes = readPublicAssetV252(root, m.lasershotClawSourcesV254().grip.src);
  const grip = await sharp(gripBytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const contact = clawSpec.sources.grip.contactPoint, wrist = clawSpec.sources.grip.wristPoint;
  assert.equal(grip.data[(contact.y * grip.info.width + contact.x) * 4 + 3], 0, "contact sits in the real grasp opening");
  assert.ok(grip.data[(wrist.y * grip.info.width + wrist.x) * 4 + 3] >= 128, "wrist attaches at the visible metal socket");
  t.diagnostic(`${retained} open-source opaque pixels retained, ${hidden} hidden below the anatomical wrist plane`);
});

test("source guards fail closed on missing, duplicate or substituted sources without inventing inventory entries", () => {
  for (const [sources, getter] of [[Object.values(m.feralShieldSourcesV254()), m.feralShieldSourcesV254],
    [Object.values(m.lasershotClawSourcesV254()), m.lasershotClawSourcesV254]]) {
    for (const patch of [{ id: "unknown" }, { width: 999 }, { height: 999 }, { sha256: "0".repeat(64) },
      { src: "/wrong.png" }, { referenceIds: [] }, { artStatus: "validated" }, { canonicalFidelity: "certified" }])
      assert.equal(getter([{ ...sources[0], ...patch }, sources[1]]), null);
    assert.equal(getter([]), null); assert.equal(getter([sources[0]]), null); assert.equal(getter([...sources, sources[0]]), null);
    for (const source of sources) assert.equal(m.PRODUCED_ARSENAL.some(entry => entry.visuals.some(visual => visual.id === source.id)), false);
  }
  for (const id of [undefined, "feral-shield-deployed", "feral", clawSpec.referenceId])
    assert.strictEqual(m.selectFeralShieldV254(original.appearance, id), original.appearance);
  for (const id of [undefined, "lasershot-detachable-claw-neca", "Lasershot", shieldSpec.referenceIds.folded])
    assert.strictEqual(m.selectLasershotClawV254(original.appearance, id), original.appearance);
});

test("the actual parry state owns deployment, expiry, consumption and cooldown without a cosmetic defense toggle", () => {
  const documentaryDeployed = m.selectFeralShieldV254(selected, shieldSpec.referenceIds.deployed);
  const neutral = m.createHuntMeleeState();
  assert.equal(m.feralShieldStateV254(documentaryDeployed, neutral), "folded");
  assert.equal(m.feralShieldStateV254(original.appearance, neutral), null);
  const request = m.requestHuntMeleeParry(neutral);
  assert.equal(request.accepted, true); assert.equal(m.canHuntMeleeParry(request.state), true);
  assert.equal(m.feralShieldStateV254(selected, request.state), "deployed");
  const before = JSON.stringify(request.state); m.feralShieldStateV254(selected, request.state);
  assert.equal(JSON.stringify(request.state), before, "presentation cannot spend or grant a defensive state");
  const consumed = m.consumeHuntMeleeParry(request.state, "attacker-1");
  assert.equal(m.feralShieldStateV254(selected, consumed), "folded");
  assert.equal(m.requestHuntMeleeParry(consumed).accepted, false, "existing defense cooldown still rejects repeated deployment");
  const recovery = m.stepHuntMeleeCombat(request.state, .15).state;
  assert.equal(m.canHuntMeleeParry(recovery), false); assert.equal(m.feralShieldStateV254(selected, recovery), "deployed");
  const finished = m.stepHuntMeleeCombat(recovery, .1).state;
  assert.equal(m.feralShieldStateV254(selected, finished), "folded");
  assert.equal(m.feralShieldStateV254(selected, request.state, { handsOccupied: true }), "folded");
  assert.equal(m.feralShieldStateV254(selected, null, { inspectionState: "deployed" }), "deployed");
  assert.equal(m.feralShieldStateV254(selected, null, { inspectionState: "deployed", handsOccupied: true }), "folded");
  assert.equal(m.feralShieldJointRotationsV254("folded"), undefined);
  assert.deepEqual(Object.keys(m.feralShieldJointRotationsV254("deployed")).sort(), ["armBackLower", "armBackUpper"]);
});

test("two shield states and two hand states keep one exact socket on every current body, pose, facing and scale", t => {
  const appearances = [...["classic", "elder", "super", "feral", "huntress", "young"].map(bodyMorphId => ({ ...selected, bodyMorphId })),
    ...m.USER_HUNTER_VARIANTS.map(variant => m.selectUserHunterVariant(selected, variant.id))];
  let cases = 0, maxError = 0;
  for (const appearance of appearances) for (const pose of ["idle", "walk", "run", "jump", "fall", "climb", "extract"])
    for (const facing of [-1, 1]) for (const scale of [.6, 1.7]) {
      const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37,
        speed: 170, extractionProgress: .4, scale, worldX: 211, worldY: -82 })), before = JSON.stringify(frame);
      const cuff = m.feralShieldV254(appearance, frame, "folded"), disk = m.feralShieldV254(appearance, frame, "deployed");
      const open = m.lasershotClawV254(appearance, frame), grip = m.lasershotClawV254(appearance, frame, { mountedGrip: true });
      assert.ok(cuff && disk && open && grip);
      const wrist = m.transformPoint(frame.bones.handBack, { x: 0, y: 0 });
      const errors = [distance(cuff.attachment, disk.attachment),
        distance(m.transformPoint(cuff.matrix, shieldSpec.sources.folded.wristPoint), wrist),
        distance(m.transformPoint(open.matrix, clawSpec.sources[open.state].wristPoint), wrist),
        distance(m.transformPoint(grip.matrix, clawSpec.sources.grip.wristPoint), wrist),
        distance(grip.contact, m.transformPoint(frame.bones.handBack, m.lasershotClawGripContactOffsetV254(appearance, frame)))];
      maxError = Math.max(maxError, ...errors); assert.ok(errors.every(error => error < 1e-8));
      for (const layer of [cuff, disk, open, grip]) {
        const q = layer.matrix;
        assert.ok(Math.abs(Math.hypot(q.a, q.b) - layer.sourceScale * scale) < 1e-10);
        assert.ok(Math.abs(Math.hypot(q.c, q.d) - layer.sourceScale * scale) < 1e-10);
        assert.ok(Math.abs(q.a * q.c + q.b * q.d) < 1e-10, "no shear or disproportionate scaling");
        assert.equal(Math.sign(q.a * q.d - q.b * q.c), facing); assert.equal(layer.anatomicalSide, "left");
      }
      assert.equal(cuff.ownerBone, "armBackLower"); assert.equal(grip.ownerBone, "handBack");
      assert.deepEqual(grip.replacesSlots, ["hand-back", "glove-back"]); assert.equal(grip.replacesMountedGrip, true);
      if (pose === "climb" || pose === "extract") { assert.equal(disk.state, "folded"); assert.equal(open.state, "grip"); }
      assert.equal(JSON.stringify(frame), before); cases++;
    }
  t.diagnostic(`${cases} body/pose/facing/scale combinations, four assemblies each; maximum socket error ${maxError} px`);
});

test("grip state follows actual left-hand use and turning never duplicates or swaps the hand", () => {
  assert.equal(m.lasershotClawStateV254(), "open");
  for (const use of [{ mountedGrip: true }, { leftHandOccupied: true }, { pose: "climb" }, { pose: "extract" }])
    assert.equal(m.lasershotClawStateV254(use), "grip");
  for (const slot of ["hand-back", "glove-back"]) assert.equal(m.lasershotClawReplacesSlotV254(slot), true);
  for (const slot of ["hand-front", "glove-front", "gauntlet-back", "torso"]) assert.equal(m.lasershotClawReplacesSlotV254(slot), false);
  const right = m.lasershotClawV254(selected, bind), left = m.lasershotClawV254(selected, m.solveHunterRig({ pose: "idle", facing: -1 }));
  for (const point of right.clip) {
    const a = m.transformPoint(right.matrix, point), b = m.transformPoint(left.matrix, point);
    assert.ok(Math.abs(a.x + b.x - 256) < 1e-9); assert.ok(Math.abs(a.y - b.y) < 1e-9);
  }
  const malformed = structuredClone(bind); malformed.localMatrices.handBack.f = NaN;
  assert.equal(m.feralShieldV254(selected, malformed), null); assert.equal(m.lasershotClawV254(selected, malformed), null);
  assert.equal(m.lasershotClawGripContactOffsetV254(selected, malformed), null);
});

test("left-arm IK keeps the measured prior grip for weapon support, climb and extraction without changing limb lengths", t => {
  const appearances = [...["classic", "elder", "super", "feral", "huntress", "young"].map(bodyMorphId => ({ ...selected, bodyMorphId })),
    ...m.USER_HUNTER_VARIANTS.map(variant => m.selectUserHunterVariant(selected, variant.id))];
  const forearmGlove = m.USER_HUNTER_PARTS.find(part => part.slot === "glove-back" && part.variantId !== "observations-hornhead");
  if (forearmGlove) {
    const body = m.selectUserHunterVariant(original.appearance, "observations-hornhead");
    appearances.push(m.selectLasershotClawV254(m.selectUserHunterPart(body, "glove-back", forearmGlove.id), clawSpec.referenceId));
  }
  let fitted = 0, unmeasured = 0, unreachable = 0, maximumError = 0;
  const kinds = new Set(), affected = new Set(["armBackUpper", "armBackLower", "handBack"]);
  for (const appearance of appearances) for (const pose of ["idle", "climb", "extract"]) for (const facing of [-1, 1]) {
    const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37, extractionProgress: .4,
      handAimAngle: pose === "idle" ? facing === 1 ? -.24 : Math.PI + .24 : undefined,
      scale: 1.4, worldX: 123, worldY: -41, rootRotation: .08 }));
    const originalContact = m.lasershotPriorHandContactV254(appearance, frame);
    if (!originalContact) { unmeasured++; continue; }
    kinds.add(originalContact.kind);
    const before = structuredClone(frame), result = m.fitLasershotClawContactV254(appearance, frame, originalContact.world);
    if (!result.applied) {
      assert.equal(result.reason, "unreachable"); assert.deepEqual(frame, before); unreachable++; continue;
    }
    const claw = m.lasershotClawV254(appearance, frame, { leftHandOccupied: true });
    assert.ok(distance(claw.contact, originalContact.world) < 1e-8);
    maximumError = Math.max(maximumError, result.errorPx); fitted++;
    for (const bone of m.HUNTER_RIG_BONE_ORDER) {
      assert.equal(frame.localMatrices[bone].e, before.localMatrices[bone].e);
      assert.equal(frame.localMatrices[bone].f, before.localMatrices[bone].f);
      if (!affected.has(bone)) { assert.deepEqual(frame.bones[bone], before.bones[bone]); assert.deepEqual(frame.localMatrices[bone], before.localMatrices[bone]); }
    }
    assert.deepEqual(frame.anchors, before.anchors, "front-hand weapon, muzzle, trophy and mask anchors keep their original owners");
    assert.strictEqual(m.retargetUserHunterRigFrame(appearance, frame), frame, "the owned frame retains its no-double-retarget marker");
  }
  t.diagnostic(`${fitted} measured native/modular contact poses fitted, ${unmeasured} no original measured glove, ${unreachable} unreachable targets kept unchanged; maximum error ${maximumError} px`);
  assert.ok(fitted >= 48); assert.equal(unreachable, 0); assert.ok(unmeasured > 0);
  assert.ok(kinds.has("measured-native-grip")); assert.ok(kinds.has("measured-modular-grip"));
});

test("an explicit held world support fits the replacement on bodies whose previous hand has no measured grip", t => {
  let cases = 0;
  for (const variant of m.USER_HUNTER_VARIANTS) for (const pose of ["climb", "extract"]) for (const facing of [-1, 1]) {
    const appearance = m.selectUserHunterVariant(selected, variant.id);
    const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose, facing, phase: .37,
      extractionProgress: .4, scale: .8, worldX: 211, worldY: -82 }));
    const shoulder = frame.localMatrices.armBackUpper;
    // Independent held-support fixture in the actor's chest plane; unlike the
    // prior-hand adapter this is an explicit world target owned by an action.
    const support = m.transformPoint(frame.bones.torso, { x: shoulder.e + 40, y: shoulder.f + 50 });
    const lengths = [frame.localMatrices.armBackLower.e, frame.localMatrices.armBackLower.f,
      frame.localMatrices.handBack.e, frame.localMatrices.handBack.f];
    const result = m.fitLasershotClawContactV254(appearance, frame, support);
    assert.equal(result.applied, true, `${variant.id}/${pose}/${facing}`);
    const layer = m.lasershotClawV254(appearance, frame, { leftHandOccupied: true });
    assert.ok(distance(layer.contact, support) < 1e-8);
    assert.deepEqual([frame.localMatrices.armBackLower.e, frame.localMatrices.armBackLower.f,
      frame.localMatrices.handBack.e, frame.localMatrices.handBack.f], lengths);
    cases++;
  }
  t.diagnostic(`${cases} explicit held-support targets fitted without inferring an unmeasured original hand contact`);
});

test("left-arm fitting respects mounted contacts, Feral parry and invalid/unreachable targets", () => {
  for (const [options, expected] of [[{ mounted: true }, "mounted-owner"], [{ shieldParry: true }, "shield-parry-owner"]]) {
    const frame = m.solveHunterRig({ pose: "idle", facing: 1, jointRotations: m.feralShieldJointRotationsV254("deployed") });
    const before = JSON.stringify(frame), target = m.lasershotPriorHandContactV254(selected, frame).world;
    const result = m.fitLasershotClawContactV254(selected, frame, target, options);
    assert.equal(result.applied, false); assert.equal(result.reason, expected); assert.equal(JSON.stringify(frame), before);
  }
  const frame = m.solveHunterRig({ pose: "idle", facing: -1 }), before = JSON.stringify(frame);
  assert.equal(m.fitLasershotClawContactV254(selected, frame, { x: 10000, y: 10000 }).reason, "unreachable");
  assert.equal(m.fitLasershotClawContactV254(selected, frame, { x: NaN, y: 100 }).reason, "invalid-target");
  assert.equal(m.fitLasershotClawContactV254(original.appearance, frame, { x: 10, y: 10 }).reason, "not-selected");
  assert.equal(JSON.stringify(frame), before);
});

test("save/reload and removal preserve the selected anatomy, overrides, loadout and inventory", () => {
  const prior = m.selectUserHunterVariant(original.appearance, "observations-hornhead");
  const appearance = m.selectLasershotClawV254(m.selectFeralShieldV254(prior, shieldSpec.referenceIds.deployed), clawSpec.referenceId);
  const saved = m.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance })));
  assert.equal(saved.appearance.officialSelectionsV181.bouclier, shieldSpec.referenceIds.deployed);
  assert.equal(saved.appearance.officialSelectionsV181.trophee, clawSpec.referenceId);
  assert.deepEqual(saved.appearance.userVariant, prior.userVariant);
  assert.deepEqual(saved.loadout, original.loadout); assert.deepEqual(saved.inventory, original.inventory);
  assert.equal(m.feralShieldStateV254(saved.appearance), "folded");
  const frame = m.retargetUserHunterRigFrame(saved.appearance, bind);
  assert.equal(m.lasershotClawV254(saved.appearance, frame).state, "open");
  const restored = m.clearLasershotClawV254(m.clearFeralShieldV254(saved.appearance));
  assert.equal(m.feralShieldV254(restored, frame), null); assert.equal(m.lasershotClawV254(restored, frame), null);
  assert.deepEqual(restored.userVariant, prior.userVariant);
  assert.strictEqual(m.clearLasershotClawV254(restored), restored); assert.strictEqual(m.clearFeralShieldV254(restored), restored);
  assert.strictEqual(m.selectLasershotClawV254(appearance, clawSpec.referenceId), appearance);
});

test("Canvas adapters validate readiness, inherit owner alpha and restore it even after decode/draw failure", () => {
  for (const [layer, draw] of [[m.feralShieldV254(selected, bind), m.drawFeralShieldLayerV254],
    [m.lasershotClawV254(selected, bind, { mountedGrip: true }), m.drawLasershotClawLayerV254]]) {
    const calls = [], stack = [], context = { globalAlpha: .27,
      save() { stack.push(this.globalAlpha); calls.push("save"); }, restore() { this.globalAlpha = stack.pop(); calls.push("restore"); },
      transform(...matrix) { calls.push(matrix); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {},
      drawImage() { calls.push(this.globalAlpha); } };
    const image = { naturalWidth: layer.visual.width, naturalHeight: layer.visual.height };
    for (const bad of [null, { ...image, naturalWidth: 0 }, { ...image, naturalHeight: 1 }]) assert.equal(draw(context, layer, bad), false);
    assert.equal(calls.length, 0); assert.equal(draw(context, layer, image), true); assert.ok(calls.includes(.27));
    assert.equal(context.globalAlpha, .27); assert.equal(stack.length, 0);
    context.drawImage = () => { throw new Error("decode unavailable"); };
    assert.throws(() => draw(context, layer, image), /decode unavailable/); assert.equal(context.globalAlpha, .27); assert.equal(stack.length, 0);
  }
});

test("DOM adapters render one exact source, wrist ownership and clip without an independent opacity", () => {
  for (const [Component, layer, owner] of [[m.FeralShieldLayer, m.feralShieldV254(selected, bind, "deployed"), "armBackLower"],
    [m.LasershotClawLayer, m.lasershotClawV254(selected, bind, { mountedGrip: true }), "handBack"]]) {
    const html = renderToStaticMarkup(createElement(Component, { layer }));
    assert.equal([...html.matchAll(/<image\b/g)].length, 1); assert.ok(html.includes(`href="${layer.visual.src}"`));
    assert.ok(html.includes(`owner-v254="${owner}"`)); assert.match(html, /clip-path="url\(#/); assert.doesNotMatch(html, /opacity|NaN|Infinity/);
    assert.equal(renderToStaticMarkup(createElement(Component, { layer: null })), "");
  }
});
