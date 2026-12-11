import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import { biomaskHuntRuntimeV1 as runtime, createBiomaskHuntFixtureV1 as fixture, huntCanvasSourceV1 as source }
  from "./helpers/biomask-hunt-runtime-v1.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundled = await build({ stdin: { contents: 'export * from "./app/game/userHunterVariants.ts";',
  resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node",
  target: "es2022", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundled.outputFiles[0].text)(require, loaded, loaded.exports);
const variants = loaded.exports;
const masked = variants.USER_HUNTER_VARIANTS.find(variant => variants.userHunterVariantParts({
  userVariant: { variantId: variant.id, partOverrides: {} },
}).some(part => part.slot === "mask"));
assert.ok(masked, "the installed catalogue contains a real independently removable native mask");
const native = { biomaskId: null, userVariant: { variantId: masked.id, partOverrides: {} } };
const removed = variants.selectUserHunterPart({ ...native, biomaskId: "jungle" }, "mask", null);

const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const nodes = [];
(function collect(node) { nodes.push(node); ts.forEachChild(node, collect); })(ast);
const evaluate = (code, scope = {}) => runInNewContext(ts.transpileModule(code, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText, { hunterAppearanceHasMask: variants.hunterAppearanceHasMask, ...scope });
const pressMask = f => {
  f.input.pressed.add("mask");
  runtime.updatePlayer(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance,
    "hunter", f.input, 1 / 60, () => {});
};

test("the in-mission control removes and replaces the native mask despite a historically unmasked appearance", () => {
  assert.equal(runtime.hunterInitialMaskState(native), true);
  const f = fixture(native), p = f.state.player;
  const maskId = variants.userHunterVariantParts(native).find(part => part.slot === "mask").id;
  assert.equal(p.maskOn, true); assert.equal(p.biomaskV1.maskId, maskId);
  pressMask(f);
  assert.equal(p.biomaskV1.operation.kind, "remove", "the real input path queues the modular mask gesture");
  f.advance(.2);
  assert.equal(p.maskOn, true, "requesting removal does not instantly disconnect a still-sealed mask");
  f.advance(.4);
  assert.equal(p.maskOn, false);
  assert.equal(runtime.hunterBiomaskWornV1(p), true, "electronics shut down before the shell leaves the face");
  f.advance(1.4);
  assert.equal(p.biomaskV1.location, "stowed"); assert.equal(p.biomaskV1.operation, null);
  pressMask(f);
  assert.equal(p.biomaskV1.operation.kind, "equip");
  f.advance(.3); assert.equal(p.maskOn, false);
  f.advance(1.7);
  assert.equal(p.maskOn, true); assert.equal(p.biomaskV1.location, "worn");
  assert.equal(p.biomaskV1.maskId, maskId, "the real native part returns, not the historical biomaskId");
  assert.ok(f.state.soundEvents.includes("mask-boot"));
  assert.equal(native.biomaskId, null, "the historical choice is preserved");
});

test("an explicitly removed native mask never becomes an invisible active historical biomask", () => {
  assert.equal(runtime.hunterInitialMaskState(removed), false);
  for (const appearance of [removed, { biomaskId: null }]) {
    const f = fixture(appearance);
    assert.equal(f.state.player.biomaskV1, null);
    for (let attempt = 0; attempt < 2; attempt++) {
      pressMask(f); f.advance(2);
      assert.equal(f.state.player.maskOn, false);
      assert.equal(f.state.player.biomaskV1, null);
      assert.equal(f.state.message, "Aucun biomask dans cette apparence.");
    }
    assert.equal(f.state.soundEvents.some(sound => sound.startsWith("mask-")), false);
  }
  assert.equal(removed.biomaskId, "jungle");
  assert.equal(removed.userVariant.partOverrides.mask, null);
  const legacy = fixture({ biomaskId: "jungle" });
  pressMask(legacy); legacy.advance(2);
  assert.equal(legacy.state.player.maskOn, false);
  pressMask(legacy); legacy.advance(2);
  assert.equal(legacy.state.player.maskOn, true, "legacy masked characters retain the same full lifecycle");
});

const variable = name => {
  const node = nodes.find(node => ts.isVariableDeclaration(node) && node.name.getText(ast) === name);
  assert.ok(node?.initializer, `production expression ${name} is present`);
  return node.initializer.getText(ast);
};
const maskLabel = nodes.find(node => ts.isConditionalExpression(node)
  && ts.isStringLiteral(node.whenTrue) && node.whenTrue.text === "AUCUN");
assert.ok(maskLabel, "the actual mask status label is present");

test("target lock and mask status follow the native mask and the real fallback appearance", () => {
  for (const [appearance, status, expected] of [
    [native, "modular", true], [removed, "modular", false],
    [native, "asset-error-legacy-fallback", false], [removed, "asset-error-legacy-fallback", true],
    [{ biomaskId: "jungle" }, "legacy", true], [{ biomaskId: null }, "legacy", false],
  ]) {
    const maskAvailable = evaluate(`(${variable("maskAvailable")})`, { appearance, userVariantStatus: status, ui: { biomaskV1: undefined } });
    assert.equal(maskAvailable, expected);
    for (const maskOn of [true, false]) {
      const ui = { maskOn, plasmaJammed: false, plasmaLock: { progress: 1 } };
      assert.equal(evaluate(`(${variable("plasmaTargeting")})`, { ui, maskAvailable }),
        expected && maskOn ? "locked" : "manual");
      assert.equal(evaluate(`(${maskLabel.getText(ast)})`, { ui, maskAvailable }),
        !expected ? "AUCUN" : maskOn ? "ACTIF" : "RETIRÉ");
    }
  }
  const unavailable = { biomaskV1: null, maskOn: false, plasmaJammed: false, plasmaLock: { progress: 1 } };
  const maskAvailable = evaluate(`(${variable("maskAvailable")})`, {
    appearance: { biomaskId: "jungle" }, userVariantStatus: "legacy", ui: unavailable,
  });
  assert.equal(maskAvailable, false, "a campaign piece left behind is unavailable even when its model remains selected");
  assert.equal(evaluate(`(${variable("plasmaTargeting")})`, { ui: unavailable, maskAvailable }), "manual");
  assert.equal(evaluate(`(${maskLabel.getText(ast)})`, { ui: unavailable, maskAvailable }), "AUCUN");
});

test("loaded and restarted checkpoints cannot leave maskOn enabled for a missing runtime mask", () => {
  const guards = nodes.filter(node => ts.isIfStatement(node)
    && node.expression.getText(ast) === "!hunterAppearanceHasMask(runtimeAppearance)");
  assert.equal(guards.length, 2, "both asset-load completion and checkpoint restart normalize the actual loaded mask");
  for (const guard of guards) {
    for (const runtimeAppearance of [removed, { biomaskId: null }]) {
      const game = { player: { maskOn: true } };
      evaluate(guard.getText(ast), { game, runtimeAppearance });
      assert.equal(game.player.maskOn, false);
    }
    const game = { player: { maskOn: false } };
    evaluate(guard.getText(ast), { game, runtimeAppearance: native });
    assert.equal(game.player.maskOn, false, "a real mask removed diegetically stays removed on resume");
  }
});
