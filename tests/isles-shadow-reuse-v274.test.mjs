import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { transform } from "esbuild";
import { Group, Mesh } from "three";
import ts from "typescript";

// Execute the actual final render block. Only the GPU renderer is observed;
// real Three groups own visible traversal. No shadow-pass logic is copied.
// This proves orchestration/restoration, not WebGL pixels or GPU performance.
const source = await readFile(new URL("../app/game/isles/islesSceneV1.ts", import.meta.url), "utf8");
const ast = ts.createSourceFile("islesSceneV1.ts", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const renderFunctions = [];
function inspect(node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === "render") renderFunctions.push(node);
  ts.forEachChild(node, inspect);
}
inspect(ast);
assert.equal(renderFunctions.length, 1, "the production scene owns one render function");
const statements = renderFunctions[0].body.statements;
const first = statements.findIndex(statement => ts.isVariableStatement(statement) &&
  statement.declarationList.declarations.some(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === "refracting"));
assert.ok(first >= 0, "extract the actual refracting-group selection through the end of render");
const actualBlock = statements.slice(first).map(statement => statement.getText(ast)).join("\n");
const { code } = await transform(actualBlock, { loader: "ts", target: "es2022" });
const executeRenderBlock = new Function("pool", "vision", "renderer", "scene", "activeView", "cloakScene", code);

function fixture({ autoUpdate = true, needsUpdate = false, caster = false, hiddenCaster = false,
  visible = true, cloak = 1, modular = true, vision = "normal", throwOnPass = null } = {}) {
  const scene = Object.freeze({ id: "actual-scene-input" });
  const view = Object.freeze({ id: "actual-camera-input" });
  const texture = Object.freeze({ id: "background-texture" });
  const cloakScene = Object.freeze({ texture });
  const native = new Group(); native.visible = visible;
  const accessory = new Mesh(); accessory.castShadow = caster; native.add(accessory);
  if (hiddenCaster) {
    const hidden = new Group(); hidden.visible = false;
    const child = new Mesh(); child.castShadow = true;
    hidden.add(child); native.add(hidden);
  }
  const ordinary = new Group();
  const hiddenPeer = new Group(); hiddenPeer.visible = false;
  const makeSlot = (object, amount, isModular = true) => ({ object, modular: isModular ? {} : undefined,
    cloak: { uIslesCloak: { value: amount }, uIslesBackground: { value: texture } } });
  const pool = new Map([
    ["native", makeSlot(native, cloak, modular)],
    ["ordinary", makeSlot(ordinary, 0)],
    ["hidden", makeSlot(hiddenPeer, 1)],
  ]);
  const trace = [], targets = [], explicitWrites = [];
  const failure = new Error("controlled " + throwOnPass + " render failure");
  let target = null, explicit = needsUpdate;
  const shadowMap = { autoUpdate };
  Object.defineProperty(shadowMap, "needsUpdate", {
    get: () => explicit,
    set: value => { explicitWrites.push(value); explicit = value; },
  });
  const renderer = {
    shadowMap,
    setRenderTarget(next) { target = next; targets.push(next); },
    render(actualScene, actualView) {
      assert.strictEqual(actualScene, scene);
      assert.strictEqual(actualView, view);
      const pass = target === cloakScene ? "background" : "final";
      trace.push({ pass, target, autoUpdate: shadowMap.autoUpdate, needsUpdate: shadowMap.needsUpdate,
        visibility: [...pool.values()].map(slot => slot.object.visible),
        samplers: [...pool.values()].map(slot => slot.cloak.uIslesBackground.value) });
      if (pass === throwOnPass) throw failure;
    },
  };
  return {
    pool, native, accessory, renderer, texture, cloakScene, trace, targets, explicitWrites, failure,
    target: () => target,
    setExplicitRequest(value) { explicit = value; },
    run() { executeRenderBlock(pool, vision, renderer, scene, view, cloakScene); },
  };
}

function restored(f, autoUpdate, needsUpdate, nativeVisible = true) {
  assert.equal(f.renderer.shadowMap.autoUpdate, autoUpdate, "the scene retains its prior automatic-shadow policy");
  assert.equal(f.renderer.shadowMap.needsUpdate, needsUpdate, "an explicit request is not overwritten by this block");
  assert.deepEqual(f.explicitWrites, [], "the optimization never writes needsUpdate");
  assert.equal(f.target(), null, "the scene returns to its default framebuffer");
  assert.deepEqual([...f.pool.values()].map(slot => slot.object.visible), [nativeVisible, true, false]);
  for (const slot of f.pool.values()) assert.strictEqual(slot.cloak.uIslesBackground.value, f.texture);
}

test("the actual cloak block reuses automatic shadows only after hiding groups with no visible caster", () => {
  const f = fixture({ hiddenCaster: true });
  f.run();
  assert.deepEqual(f.trace.map(pass => [pass.pass, pass.autoUpdate]), [["background", true], ["final", false]]);
  assert.deepEqual(f.trace[0].visibility, [false, true, false]);
  assert.deepEqual(f.trace[0].samplers, [null, null, null], "all shared shader samplers are unbound from the active target");
  assert.strictEqual(f.trace[0].target, f.cloakScene);
  assert.deepEqual(f.trace[1].visibility, [true, true, false]);
  for (const sampler of f.trace[1].samplers) assert.strictEqual(sampler, f.texture);
  assert.deepEqual(f.targets, [f.cloakScene, null]);
  restored(f, true, false);
});

test("a visible shadow-casting accessory retains automatic updates for both real render calls", () => {
  const f = fixture({ caster: true });
  f.run();
  assert.deepEqual(f.trace.map(pass => [pass.pass, pass.autoUpdate]), [["background", true], ["final", true]]);
  assert.equal(f.trace[0].visibility[0], false);
  assert.equal(f.trace[1].visibility[0], true);
  assert.equal(f.accessory.castShadow, true, "rendering does not modify the accessory's shadow role");
  restored(f, true, false);
});

test("an initially frozen shadow policy stays frozen while its explicit update request remains available", () => {
  const f = fixture({ autoUpdate: false, needsUpdate: true });
  f.run();
  assert.deepEqual(f.trace.map(pass => [pass.autoUpdate, pass.needsUpdate]), [[false, true], [false, true]]);
  restored(f, false, true);
});

test("explicit update requests survive the optimization and the following image starts with the restored policy", () => {
  const f = fixture({ needsUpdate: true });
  f.run();
  assert.deepEqual(f.trace.map(pass => pass.needsUpdate), [true, true]);
  restored(f, true, true);
  // The actual renderer may consume a request; the next image still belongs to
  // the original scene policy. This fixture observes flags, not shadow pixels.
  f.setExplicitRequest(false);
  f.run();
  assert.deepEqual(f.trace.slice(2).map(pass => [pass.pass, pass.autoUpdate, pass.needsUpdate]),
    [["background", true, false], ["final", false, false]]);
  restored(f, true, false);
});

for (const failingPass of ["background", "final"]) {
  test(`a ${failingPass} render exception restores visibility, sampler, framebuffer and shadow policy`, () => {
    for (const autoUpdate of [true, false]) {
      const f = fixture({ autoUpdate, needsUpdate: true, throwOnPass: failingPass });
      assert.throws(() => f.run(), error => error === f.failure, "the actual renderer exception remains observable");
      assert.deepEqual(f.trace.map(pass => pass.pass), failingPass === "background" ? ["background"] : ["background", "final"]);
      assert.deepEqual(f.trace[0].samplers, [null, null, null]);
      assert.deepEqual(f.targets, [f.cloakScene, null]);
      if (failingPass === "final") assert.deepEqual(f.trace[1].visibility, [true, true, false]);
      restored(f, autoUpdate, true);
    }
  });
}

test("without a visible refracting native actor, all observer visions retain the single final pass", () => {
  for (const options of [{ cloak: 0 }, { visible: false }, { modular: false },
    { vision: "thermal" }, { vision: "electro" }, { vision: "predtech" }]) {
    const f = fixture({ ...options, needsUpdate: true });
    f.run();
    assert.deepEqual(f.trace.map(pass => [pass.pass, pass.autoUpdate]), [["final", true]]);
    assert.deepEqual(f.targets, [], "no background target is selected without refraction");
    for (const sampler of f.trace[0].samplers) assert.strictEqual(sampler, f.texture);
    restored(f, true, true, options.visible ?? true);
  }
});
