import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterFeralMedicalV257';
  export * from './app/game/hunterFeralMedicalPoseV257';
  export * from './app/game/hunterFeralMedicalLoadingV257';
  export * from './app/game/hunterRig';
  export * from './app/game/userHunterVariants';
  export * from './app/game/systems/medicompPresentationV270';
  export { PRODUCED_ARSENAL_ASSETS } from './app/game/producedArsenal';
  export { defaultSave, normalizeSave } from './app/game/save';
` }, bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports, baseline = m.defaultSave("2026-12-09T00:00:00.000Z"), spec = m.FERAL_MEDICAL_V257;
const owners = [...spec.nativeOwners, ...spec.modularOwners];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const plain = value => JSON.parse(JSON.stringify(value));
function appearanceFor(owner = "classic", selected = true) {
  let a = { ...baseline.appearance, userVariant: undefined, bodyMorphId: spec.nativeOwners.includes(owner) ? owner : "classic" };
  if (spec.modularOwners.includes(owner)) a = m.selectUserHunterVariant(a, owner);
  return selected ? m.selectFeralMedicalV257(a, spec.referenceId) : a;
}
const treatmentAt = (phase, progress) => ({ phase,
  remainingSeconds: m.MEDICOMP_PHASE_SECONDS_V270[phase] * (1 - progress), interrupted: false });

test("V258 preserves the exact retained source bytes, alpha and eight visible closed hands", async () => {
  const asset = m.feralMedicalSourceV257();
  assert.ok(asset); assert.equal(asset.sha256, spec.source.sha256);
  assert.equal(asset.artStatus, "generated-unvalidated"); assert.equal(asset.canonicalFidelity, "not-certified-1-to-1");
  const bytes = await readFile(root + "public" + asset.src);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 1322); assert.equal(info.height, 1190);
  assert.equal(data[3], 0, "source retains its transparent exterior");
  for (const point of [spec.source.grip, spec.source.application]) assert.ok(data[(point.y * info.width + point.x) * info.channels + 3] > 200);
  const ids = new Set();
  for (const owner of owners) {
    const a = appearanceFor(owner), hand = m.feralMedicalHandV257(a);
    assert.ok(hand, owner); assert.equal(hand.bone, "handFront"); ids.add(hand.asset.id);
    const bytes = await readFile(root + "public" + hand.asset.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hand.asset.sha256);
    const image = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(image.info.width, hand.asset.width); assert.equal(image.info.height, hand.asset.height);
    const point = hand.asset.contactSource;
    assert.ok(image.data[(point.y * image.info.width + point.x) * image.info.channels + 3] > 200, owner + " source palm contact");
  }
  assert.equal(ids.size, 8);
});

test("V258 explicit cosmetic selection preserves identity, saves and an incompatible body's stored choice", () => {
  const original = appearanceFor("classic", false), before = JSON.stringify(original);
  const selected = m.selectFeralMedicalV257(original, spec.referenceId);
  assert.equal(JSON.stringify(original), before);
  assert.deepEqual({ ...selected, presetId: original.presetId, officialSelectionsV181: original.officialSelectionsV181 }, original);
  assert.equal(m.feralMedicalSelectedV257(selected), true);
  assert.equal(m.feralMedicalAssetsV257(original).length, 0);
  assert.strictEqual(m.selectFeralMedicalV257(original, "different-device"), original);
  const unsupported = m.USER_HUNTER_VARIANTS.find(v => !spec.modularOwners.includes(v.id));
  const foreign = m.selectFeralMedicalV257(m.selectUserHunterVariant(original, unsupported.id), spec.referenceId);
  assert.equal(m.feralMedicalSelectedV257(foreign), true);
  assert.equal(m.feralMedicalCompatibleV257(foreign), false);
  assert.equal(m.feralMedicalAssetsV257(foreign).length, 0);
  const normalized = m.normalizeSave({ ...baseline, appearance: selected });
  assert.equal(normalized.appearance.officialSelectionsV181.gadget, spec.referenceId);
  const cleared = m.clearFeralMedicalV257(selected);
  assert.equal(m.feralMedicalSelectedV257(cleared), false);
  assert.equal(cleared.bodyMorphId, original.bodyMorphId);
  const unmeasured = m.USER_HUNTER_PARTS.find(p => p.slot === "glove-front" && !spec.modularOwners.includes(p.variantId));
  if (unmeasured) {
    const borrowed = m.selectUserHunterPart(appearanceFor("series02-rhino-rider"), "glove-front", unmeasured.id);
    assert.equal(m.feralMedicalCompatibleV257(borrowed), false, "the visible foreign glove must not inherit another hand's grip");
  }
});

test("V258 source identity and dimensions fail closed without modifying the saved choice", () => {
  const source = m.feralMedicalSourceV257(), other = m.PRODUCED_ARSENAL_ASSETS.filter(a => a.id !== source.id);
  for (const changed of [{ ...source, width: source.width - 1 }, { ...source, sha256: "wrong" },
    { ...source, referenceIds: [] }, { ...source, artStatus: "validated" }]) assert.equal(m.feralMedicalSourceV257([...other, changed]), null);
  assert.equal(m.feralMedicalSourceV257([...m.PRODUCED_ARSENAL_ASSETS, source]), null);
  const a = appearanceFor(), assets = m.feralMedicalAssetsV257(a);
  const ready = Object.fromEntries(assets.map(v => [v.id, { naturalWidth: v.width, naturalHeight: v.height }]));
  assert.equal(m.feralMedicalImagesReadyV257(a, ready), true);
  for (const asset of assets) {
    assert.equal(m.feralMedicalImagesReadyV257(a, { ...ready, [asset.id]: null }), false);
    assert.equal(m.feralMedicalImagesReadyV257(a, { ...ready, [asset.id]: { naturalWidth: 1, naturalHeight: asset.height } }), false);
  }
  assert.equal(a.officialSelectionsV181.gadget, spec.referenceId);
});

test("V258 528 Medicomp poses preserve retarget identity, exact grip, limbs, feet and all non-front-arm bones", t => {
  let count = 0;
  for (const owner of owners) for (const facing of [-1, 1]) for (const scale of [.22, .45, 1])
    for (const [phase, progress] of [
      ...[.001, .25, .6, 1].map(p => ["preparation", p]),
      ...[0, .24, .55, .72, .86, .97, .999].map(p => ["application", p]),
    ]) {
      const appearance = appearanceFor(owner), treatment = treatmentAt(phase, progress);
      const frame = m.solveMedicompRigV270({ pose: "idle", facing, scale, worldX: 310, worldY: -29 },
        m.sampleMedicompV270(treatment), f => m.retargetUserHunterRigFrame(appearance, f));
      const before = plain(frame), use = m.sampleFeralMedicalUseV257(treatment);
      const assembly = m.poseFeralMedicalV257(appearance, frame, use);
      assert.ok(assembly, `${owner}/${facing}/${scale}/${phase}/${progress}`);
      assert.strictEqual(m.retargetUserHunterRigFrame(appearance, frame), frame, "the anatomical marker survives");
      for (const bone of Object.keys(before.bones)) {
        if (["armFrontUpper", "armFrontLower", "handFront"].includes(bone)) {
          assert.equal(frame.localMatrices[bone].e, before.localMatrices[bone].e);
          assert.equal(frame.localMatrices[bone].f, before.localMatrices[bone].f);
          assert.ok(Math.abs(frame.localMatrices[bone].a ** 2 + frame.localMatrices[bone].b ** 2 - 1) < 1e-10);
        } else assert.deepEqual(frame.bones[bone], before.bones[bone], bone);
      }
      const toolGrip = m.transformPoint(assembly.toolMatrix, spec.source.grip);
      assert.ok(distance(toolGrip, assembly.contact) < 1e-7, "tool rail meets the measured visible palm");
      if (use.reach === 1) assert.ok(distance(assembly.application, assembly.target) < 1e-7, "application edge meets torso without stretching");
      count += 1;
    }
  assert.equal(count, 528); t.diagnostic(`${count} reconstructed V258 poses; no old V257 attestation reused`);
});

test("V258 withdrawal uses the last 28% of the existing application phase and disappears at rest/interruption", () => {
  assert.equal(m.sampleFeralMedicalUseV257(treatmentAt("application", .72)).reach, 1);
  assert.ok(Math.abs(m.sampleFeralMedicalUseV257(treatmentAt("application", .86)).reach - .5) < 1e-12);
  assert.equal(m.sampleFeralMedicalUseV257(treatmentAt("application", 1)).reach, 0);
  for (const invalid of [null, { ...treatmentAt("application", .4), interrupted: true },
    { phase: "idle", remainingSeconds: 1, interrupted: false }, { phase: "application", remainingSeconds: NaN, interrupted: false },
    { phase: "preparation", remainingSeconds: 3, interrupted: false }]) assert.equal(m.sampleFeralMedicalUseV257(invalid), null);
  const frame = m.solveHunterRig({ pose: "idle", facing: 1 });
  assert.equal(m.poseFeralMedicalV257(appearanceFor(), frame, null), null);
  assert.equal(m.poseFeralMedicalV257(appearanceFor(), frame, m.sampleFeralMedicalUseV257(treatmentAt("application", 1))), null);
});

test("V258 tool draw multiplies cloak opacity and preserves caller state", () => {
  const a = appearanceFor(), treatment = treatmentAt("application", .97);
  const frame = m.solveMedicompRigV270({ pose: "idle", facing: -1 }, m.sampleMedicompV270(treatment));
  const assembly = m.poseFeralMedicalV257(a, frame, m.sampleFeralMedicalUseV257(treatment));
  const stack = [], draws = [], context = { globalAlpha: .31,
    save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); }, transform() {},
    drawImage(image) { draws.push({ image, alpha: this.globalAlpha }); } };
  const image = { naturalWidth: assembly.visual.width, naturalHeight: assembly.visual.height };
  assert.equal(m.drawFeralMedicalToolV257(context, assembly, image), true);
  assert.equal(draws.length, 1); assert.ok(Math.abs(draws[0].alpha - .31 * assembly.visibility) < 1e-12);
  assert.equal(context.globalAlpha, .31); assert.equal(stack.length, 0);
  assert.equal(m.drawFeralMedicalToolV257(context, assembly, { naturalWidth: 1, naturalHeight: 1 }), false);
  assert.equal(draws.length, 1);
});

test("V258 retry replaces a cached wrong PNG URL, survives a new bank and is bounded to nine sources", async () => {
  const a = appearanceFor(), [tool] = m.feralMedicalAssetsV257(a), requests = [];
  const wrong = await m.loadFeralMedicalAssetV257(tool, async src => { requests.push(src); return { naturalWidth: 1, naturalHeight: 1 }; });
  assert.equal(wrong, null);
  const network = await m.loadFeralMedicalAssetV257(tool, async src => { requests.push(src); throw new Error("network aborted"); }, true);
  assert.equal(network, null); assert.notEqual(requests[0], requests[1]);
  const recovered = await m.loadFeralMedicalAssetV257(tool, async src => { requests.push(src); return { naturalWidth: tool.width, naturalHeight: tool.height }; }, true);
  assert.ok(recovered); assert.notEqual(requests[1], requests[2]);
  const recreatedBank = {};
  recreatedBank[tool.id] = await m.loadFeralMedicalAssetV257(tool, async src => { requests.push(src); return recovered; });
  assert.equal(requests[3], requests[2]); assert.strictEqual(recreatedBank[tool.id], recovered);
  for (let pass = 0; pass < 3; pass += 1) for (const owner of owners) for (const asset of m.feralMedicalAssetsV257(appearanceFor(owner))) m.feralMedicalLoadUrlV257(asset, true);
  assert.equal(m.feralMedicalUrlCacheSizeV257(), 9);
  for (let n = 0; n < 20; n += 1) assert.equal(m.feralMedicalLoadUrlV257({ id: String(n), src: `/unrelated/${n}.png`, width: 1, height: 1 }, true), `/unrelated/${n}.png`);
  assert.equal(m.feralMedicalUrlCacheSizeV257(), 9);
});

const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["canTreatWithMedicomp", "huntFeralMedicalUseV257", "interruptPlayerMedicomp", "playerHeal", "stepPlayerMedicomp"];
const declarations = names.map(name => ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name).getText(ast));
const code = ts.transpileModule(declarations.join("\n"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const externalHunterFrames = new WeakMap();
const runtime = runInNewContext(`${code}\n({${names.join(",")}})`, { ...m, externalHunterFrames,
  MEDICOMP_PHASE_SECONDS: m.MEDICOMP_PHASE_SECONDS_V270,
  announce() {}, queueSound() {}, emitNoise() {}, triggerHuntFaceCue() {}, forceDecloak(state) { state.player.cloaked = false; } });
function stateFixture() {
  return { phase: "target", elapsed: 10, player: { health: 40, maxHealth: 100, medicomps: 2, healCooldown: 0,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, aiming: false, x: 0, y: 0, width: 72, height: 116,
    melee: { phase: "idle", defensePhase: "neutral" } } };
}
test("V258 real treatment retains one dose across interruption/reload and has no cosmetic timer or idle tool", () => {
  const state = stateFixture();
  runtime.playerHeal(state, false);
  assert.equal(state.player.medicomps, 2);
  runtime.stepPlayerMedicomp(state, .65);
  assert.equal(state.player.medicompTreatment.phase, "application"); assert.equal(state.player.medicomps, 1);
  runtime.stepPlayerMedicomp(state, .25);
  assert.ok(runtime.huntFeralMedicalUseV257(state));
  runtime.interruptPlayerMedicomp(state);
  assert.equal(runtime.huntFeralMedicalUseV257(state), null);
  const restored = plain(state);
  runtime.playerHeal(restored, false);
  assert.equal(restored.player.medicomps, 1);
  assert.equal(restored.player.medicompTreatment.remainingSeconds, 1);
  runtime.stepPlayerMedicomp(restored, 1);
  assert.equal(restored.player.health, 86); assert.equal(restored.player.medicomps, 1);
  assert.equal(runtime.huntFeralMedicalUseV257(restored), null);
  assert.equal(restored.player.medicompTreatment, undefined);
});
test("V258 climbing, rites, weapon use, movement and external actor poses retain priority over the accessory", () => {
  const busy = [
    state => { state.player.climbing = true; }, state => { state.player.grounded = false; },
    state => { state.player.health = 0; }, state => { state.phase = "finished"; },
    state => { state.trophyExtracting = true; }, state => { state.trophyVictory = { complete: false }; },
    state => { state.player.melee.phase = "active"; }, state => { state.player.melee.defensePhase = "parry"; },
    state => { state.huntRites = { operation: {} }; }, state => { state.huntRites = { carryingCorpseId: "corpse" }; },
    state => { state.dropShip = { phase: "boarding" }; }, state => { state.fieldGadgetsV1 = { operation: {} }; },
    state => { state.player.aiming = true; }, state => { state.player.velocityX = 25; },
    state => { state.player.velocityY = 1; }, state => { externalHunterFrames.set(state, {}); },
  ];
  for (const apply of busy) {
    const state = stateFixture(); state.player.medicompTreatment = treatmentAt("application", .4); apply(state);
    const before = JSON.stringify(state);
    assert.equal(runtime.huntFeralMedicalUseV257(state), null);
    assert.equal(JSON.stringify(state), before, "visual gating never changes dose or gameplay state");
  }
});
