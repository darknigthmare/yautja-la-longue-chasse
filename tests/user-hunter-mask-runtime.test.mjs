import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";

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

const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const nodes = [];
(function collect(node) { nodes.push(node); ts.forEachChild(node, collect); })(ast);
const evaluate = (code, scope = {}) => runInNewContext(ts.transpileModule(code, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText, { hunterAppearanceHasMask: variants.hunterAppearanceHasMask, ...scope });
const functionSource = ["hunterInitialMaskState", "toggleHunterMask"].map(name => {
  const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(declaration, `production function ${name} is present`);
  return declaration.getText(ast);
}).join("\n");
const announcements = [], sounds = [];
const runtime = evaluate(`${functionSource}\n({ hunterInitialMaskState, toggleHunterMask })`, {
  announce: (_state, text) => announcements.push(text), queueSound: (_state, sound) => sounds.push(sound),
});
const activate = (appearance, initial) => {
  announcements.length = 0;
  sounds.length = 0;
  const state = { player: { maskOn: initial } };
  runtime.toggleHunterMask(state, appearance);
  return { on: state.player.maskOn, announcements: [...announcements], sounds: [...sounds] };
};

test("the in-mission control removes and replaces the native mask despite a historically unmasked appearance", () => {
  assert.equal(runtime.hunterInitialMaskState(native), true);
  assert.deepEqual(activate(native, true), { on: false, announcements: ["Biomask retiré."], sounds: ["mask-off"] });
  assert.deepEqual(activate(native, false), { on: true, announcements: ["Biomask verrouillé."], sounds: ["mask-on"] });
  assert.equal(native.biomaskId, null, "the historical choice is preserved");
  const handler = nodes.find(node => ts.isIfStatement(node) && node.expression.getText(ast) === 'consume(input, "mask")');
  assert.ok(handler, "the actual gameplay action is present");
  const state = { player: { maskOn: true } };
  evaluate(handler.getText(ast), { state, appearance: native, input: {}, consume: () => true,
    toggleHunterMask: runtime.toggleHunterMask });
  assert.equal(state.player.maskOn, false, "the actual input path reaches the corrected control");
});

test("an explicitly removed native mask never becomes an invisible active historical biomask", () => {
  assert.equal(runtime.hunterInitialMaskState(removed), false);
  for (const initial of [false, true]) assert.deepEqual(activate(removed, initial), {
    on: false, announcements: ["Aucun biomask dans cette apparence."], sounds: [],
  });
  assert.equal(removed.biomaskId, "jungle");
  assert.equal(removed.userVariant.partOverrides.mask, null);
  assert.equal(activate({ biomaskId: "jungle" }, false).on, true, "legacy masked characters still work");
  assert.equal(activate({ biomaskId: null }, true).on, false, "absent legacy masks remain absent");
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
    const maskAvailable = evaluate(`(${variable("maskAvailable")})`, { appearance, userVariantStatus: status });
    assert.equal(maskAvailable, expected);
    for (const maskOn of [true, false]) {
      const ui = { maskOn, plasmaJammed: false, plasmaLock: { progress: 1 } };
      assert.equal(evaluate(`(${variable("plasmaTargeting")})`, { ui, maskAvailable }),
        expected && maskOn ? "locked" : "manual");
      assert.equal(evaluate(`(${maskLabel.getText(ast)})`, { ui, maskAvailable }),
        !expected ? "AUCUN" : maskOn ? "ACTIF" : "RETIRÉ");
    }
  }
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
