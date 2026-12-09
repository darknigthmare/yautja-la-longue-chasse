import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function code(file) {
  return ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

/** Execute the real hook and each scene's native key handler. The small platform
 * fixture models DOM capture/target/bubble order and a controlled interval clock. */
function fixture(scene, enabled = true) {
  const handlers = new Map(), intervals = new Map();
  let nextTimer = 0, cleanup, moves = [];
  class Element {
    tagName = "DIV"; tabIndex = 0; isContentEditable = false; disabled = false; attributes = [];
    closest() { return null; }
  }
  const terrain = new Element(), input = new Element(); input.tagName = "INPUT";
  const root = new Element();
  const left = new Element(), right = new Element();
  for (const [button, direction] of [[left, -1], [right, 1]]) {
    button.tagName = "BUTTON";
    button.attributes = [{ name: "data-test-walk", value: direction < 0 ? "left" : "right" }];
    button.click = () => moves.push(direction);
  }
  root.querySelectorAll = () => [left, right];
  root.contains = element => [terrain, left, right, input].includes(element);
  const window = {
    addEventListener(type, handler, capture = false) { handlers.set(type + ":" + capture, handler); },
    removeEventListener(type, handler, capture = false) { if (handlers.get(type + ":" + capture) === handler) handlers.delete(type + ":" + capture); },
    setInterval(handler, duration) { assert.equal(duration, 170); const id = ++nextTimer; intervals.set(id, handler); return id; },
    clearInterval(id) { intervals.delete(id); },
  };
  const document = { activeElement: terrain };
  const loaded = { exports: {} };
  new Function("require", "module", "exports", "window", "document", "HTMLElement", code("app/game/useWarpPlayableV206.ts"))(
    name => { assert.equal(name, "react"); return { useEffect(effect) { cleanup = effect(); } }; },
    loaded, loaded.exports, window, document, Element);
  loaded.exports.useWarpPlayableV206({ current: root }, enabled);
  const source = readFileSync(scene, "utf8"), ast = ts.createSourceFile(scene, source, ts.ScriptTarget.Latest, true);
  let declaration;
  const visit = node => { if (ts.isFunctionDeclaration(node) && node.name?.text === "onWalkKey") declaration = node; else ts.forEachChild(node, visit); };
  visit(ast); assert.ok(declaration, scene);
  const handlerSource = ts.transpileModule(declaration.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const native = new Function("move", "disabled", handlerSource + ";return onWalkKey;")(direction => moves.push(direction), false);
  return {
    moves, intervals, handlers, terrain, input,
    key(key, { repeat = false, target = terrain, type = "keydown", ctrlKey = false } = {}) {
      const event = { key, repeat, target, currentTarget: target, ctrlKey, metaKey: false, altKey: false,
        defaultPrevented: false, cancelBubble: false,
        preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.cancelBubble = true; } };
      handlers.get(type + ":true")?.(event);
      if (!event.cancelBubble && type === "keydown" && target === terrain) native(event);
      if (!event.cancelBubble) handlers.get(type + ":false")?.(event);
      return event;
    },
    tick() { for (const interval of [...intervals.values()]) interval(); },
    blur() { handlers.get("blur:false")?.(); },
    cleanup() { cleanup?.(); },
  };
}

for (const scene of ["app/game/WarpFjordScene.tsx", "app/game/WarpCommonSceneR2.tsx"]) {
  test(scene + " : flèche initiale unique, répétitions système absorbées, cadence de 170 ms seule", () => {
    const f = fixture(scene);
    f.key("ArrowRight");
    assert.deepEqual(f.moves, [1]); assert.equal(f.intervals.size, 1);
    for (let i = 0; i < 10; i++) assert.equal(f.key("ArrowRight", { repeat: true }).cancelBubble, true);
    assert.deepEqual(f.moves, [1], "les répétitions natives n'ajoutent aucun pas");
    f.tick(); f.tick(); assert.deepEqual(f.moves, [1, 1, 1]);
    f.key("ArrowRight", { type: "keyup" }); f.tick();
    assert.equal(f.intervals.size, 0); assert.equal(f.moves.length, 3);
    f.cleanup(); assert.equal(f.handlers.size, 0, "le listener en capture est retiré");
  });
}

test("V206 : A/Q/D gardent le pas initial ; saisie, modificateurs et perte de focus restent protégés", () => {
  const f = fixture("app/game/WarpFjordScene.tsx");
  f.key("d"); f.key("d", { repeat: true });
  assert.deepEqual(f.moves, [1]); f.tick(); assert.deepEqual(f.moves, [1, 1]);
  f.blur(); f.tick(); assert.equal(f.intervals.size, 0);
  assert.equal(f.key("d", { target: f.input }).defaultPrevented, false);
  assert.equal(f.key("ArrowRight", { ctrlKey: true }).defaultPrevented, false);
  assert.deepEqual(f.moves, [1, 1]);
  f.key("q"); assert.deepEqual(f.moves, [1, 1, -1]);
  f.cleanup(); assert.equal(f.intervals.size, 0);
});
