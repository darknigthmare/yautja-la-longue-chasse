import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/huntScoutTargetV4.ts';
  export { createHuntScoutV1, previewHuntScoutOrderV4, HUNT_SCOUT_PROFILES_V1 } from './app/game/systems/huntScoutV1.ts';
  export { default as HuntScoutTargetV4 } from './app/game/HuntScoutTargetV4.tsx';
`, resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", outfile: "hunt-scout-target-v4.cjs", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles.find(file => file.path.endsWith(".cjs")).text)(require, loaded, loaded.exports);
const r = loaded.exports;
const world = { owner: { x: 100, y: 300, facing: 1 }, targets: [], obstacles: [], bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 600 } };
const viewport = { x: 500, y: 40, width: 800, height: 480 };
const start = () => r.beginHuntScoutTargetV4("falconer-drone", "scout", world, viewport);
function tree(props = {}) {
  const state = start();
  return r.HuntScoutTargetV4({ state, bounds: r.huntScoutTargetBoundsV4(state.kind, world),
    onPoint() {}, onCancel() {}, onChooseCanvas() {}, ...props });
}
function find(element, predicate) {
  if (!element || typeof element !== "object") return null;
  if (predicate(element)) return element;
  return [element.props?.children].flat(Infinity).map(child => find(child, predicate)).find(Boolean) ?? null;
}
const action = (element, id) => find(element, node => node.props?.["data-scout-target-action"] === id);
function render(props = {}) {
  const state = start();
  return renderToStaticMarkup(createElement(r.HuntScoutTargetV4, { state,
    bounds: r.huntScoutTargetBoundsV4(state.kind, world), onPoint() {}, onCancel() {}, onChooseCanvas() {}, ...props }));
}

test("point selection starts at the intersection of live world viewport and native scout bounds", () => {
  const state = start();
  assert.deepEqual(state, { kind: "falconer-drone", order: "scout", point: { x: 900, y: 280 }, selecting: true });
  const partial = r.beginHuntScoutTargetV4("clan-wing-scout-original", "patrol", world, { x: -300, y: -100, width: 500, height: 300 });
  assert.deepEqual(partial.point, { x: 106, y: 106 }); assert.equal(partial.order, "patrol");
  assert.equal(partial.point.x >= 12 && partial.point.y >= 12, true);
});

test("invalid viewport, missing bounds and unknown scout/order cannot create a selection", () => {
  for (const patch of [{ width: 0 }, { height: -1 }, { x: Infinity }, { x: 2000 }, { y: 800 }, { width: NaN }]) {
    assert.equal(r.beginHuntScoutTargetV4("falconer-drone", "scout", world, { ...viewport, ...patch }), null);
  }
  assert.equal(r.beginHuntScoutTargetV4("unknown", "scout", world, viewport), null);
  assert.equal(r.beginHuntScoutTargetV4("falconer-drone", "attack", world, viewport), null);
  assert.equal(r.beginHuntScoutTargetV4("falconer-drone", "scout", {}, viewport), null);
  assert.equal(r.beginHuntScoutTargetV4("falconer-drone", "scout", { bounds: { minX: 9, maxX: 10, minY: 0, maxY: 600 } }, viewport), null);
});

test("canvas or number selection clamps to the native body radius and copies only editor intent", () => {
  const state = start(), requested = { x: -500, y: 900 }, before = structuredClone(state);
  state.extraActor = { x: 99 };
  const selected = r.setHuntScoutTargetPointV4(state, requested, world);
  assert.deepEqual(selected, { kind: "falconer-drone", order: "scout", point: { x: 9, y: 591 }, selecting: false });
  assert.deepEqual({ ...state, extraActor: undefined }, { ...before, extraActor: undefined });
  assert.deepEqual(requested, { x: -500, y: 900 }); assert.notEqual(selected.point, requested);
  assert.equal("extraActor" in selected, false); assert.equal("version" in selected, false);
});

test("keyboard/touch nudges share bounds and reject nonfinite input without altering selection", () => {
  const state = r.setHuntScoutTargetPointV4(start(), { x: 20, y: 20 }, world);
  const moved = r.nudgeHuntScoutTargetV4(state, { x: -32, y: -32 }, world);
  assert.deepEqual(moved.point, { x: 9, y: 9 }); assert.equal(moved.selecting, false);
  assert.deepEqual(state.point, { x: 20, y: 20 });
  for (const point of [{ x: NaN, y: 20 }, { x: 20, y: Infinity }]) {
    assert.equal(r.setHuntScoutTargetPointV4(state, point, world), state);
    assert.equal(r.nudgeHuntScoutTargetV4(state, point, world), state);
  }
  const choosingAgain = r.reselectHuntScoutTargetV4(moved);
  assert.equal(choosingAgain.selecting, true); assert.deepEqual(choosingAgain.point, moved.point); assert.notEqual(choosingAgain.point, moved.point);
});

test("editing a point preserves actual battery, reserve, elapsed time and flight state", () => {
  const scout = { ...r.createHuntScoutV1("witch-scout-drone-phg", world.owner), phase: "following", deploymentSerial: 1,
    elapsedSeconds: 2, resource: 0.6, charges: 1, x: 120, y: 220 };
  const before = JSON.stringify(scout), snapshot = JSON.stringify(world);
  let state = r.beginHuntScoutTargetV4(scout.kind, "patrol", world, { x: 0, y: 0, width: 400, height: 300 });
  state = r.setHuntScoutTargetPointV4(state, { x: 260, y: 150 }, world);
  state = r.nudgeHuntScoutTargetV4(state, { x: 32, y: 0 }, world);
  r.previewHuntScoutOrderV4(scout, { type: state.order, point: state.point }, world);
  assert.equal(JSON.stringify(scout), before); assert.equal(JSON.stringify(world), snapshot);
});

test("selection leaves a requested obstacle point visible for the native preview to refuse", () => {
  const obstructed = { ...world, obstacles: [{ x: 250, y: 100, width: 50, height: 100 }] };
  const state = r.setHuntScoutTargetPointV4(start(), { x: 275, y: 150 }, obstructed);
  assert.deepEqual(state.point, { x: 275, y: 150 });
  const scout = { ...r.createHuntScoutV1(state.kind, world.owner), phase: "following", deploymentSerial: 1, x: 150, y: 150 };
  const preview = r.previewHuntScoutOrderV4(scout, { type: "scout", point: state.point }, obstructed);
  assert.equal(preview.accepted, false); assert.equal(preview.reason, "blocked");
});

test("actual component exposes labelled numeric bounds, target selection state and separate confirmation wording", () => {
  const html = render({ onViewCenter() {} });
  assert.equal((html.match(/type="number"/g) ?? []).length, 2);
  assert.match(html, /Position horizontale X/); assert.match(html, /Position verticale Y/);
  assert.match(html, /min="9" max="1791"/); assert.match(html, /min="9" max="591"/);
  assert.match(html, /value="900"/); assert.match(html, /value="280"/);
  assert.match(html, /data-scout-target-selecting="true"/); assert.match(html, /Viser le centre de la vue/);
  assert.match(html, /La sélection ne lance pas l’éclaireur/);
  const selected = r.setHuntScoutTargetPointV4(start(), { x: 440, y: 180 }, world);
  assert.match(render({ state: selected }), /Confirme avec « Reconnaître ici »/);
  assert.match(render({ state: { ...selected, order: "patrol" } }), /Confirme avec « Patrouiller ici »/);
});

test("component nudge and coordinate callbacks only send copied bounded points", () => {
  const selected = { ...start(), point: { x: 20, y: 20 }, selecting: false }, points = [];
  const editor = tree({ state: selected, onPoint: point => points.push(point) });
  action(editor, "left").props.onClick(); action(editor, "up").props.onClick();
  action(editor, "down").props.onClick(); action(editor, "right").props.onClick();
  const horizontal = find(editor, node => node.props?.label === "Position horizontale X");
  horizontal.props.onValue(1900);
  assert.deepEqual(points, [{ x: 9, y: 20 }, { x: 20, y: 9 }, { x: 20, y: 52 }, { x: 52, y: 20 }, { x: 1791, y: 20 }]);
  assert.deepEqual(selected.point, { x: 20, y: 20 }); assert.ok(points.every(point => point !== selected.point));
});

test("canvas, live-view center and cancel are explicit host callbacks, never a point order", () => {
  const calls = [];
  const editor = tree({ onPoint: point => calls.push(["point", point]), onChooseCanvas: () => calls.push("canvas"),
    onViewCenter: () => calls.push("center-now"), onCancel: () => calls.push("cancel") });
  action(editor, "canvas").props.onClick(); action(editor, "center").props.onClick(); action(editor, "cancel").props.onClick();
  assert.deepEqual(calls, ["canvas", "center-now", "cancel"]);
  assert.equal(action(tree(), "center"), null);
});

test("disabled targeting blocks editor mutations while keeping closing available", () => {
  const calls = [];
  const editor = tree({ disabled: true, onPoint: () => calls.push("point"), onChooseCanvas: () => calls.push("canvas"),
    onViewCenter: () => calls.push("center"), onCancel: () => calls.push("cancel") });
  for (const id of ["left", "up", "down", "right", "canvas", "center"]) {
    const button = action(editor, id); assert.equal(button.props.disabled, true); button.props.onClick();
  }
  assert.deepEqual(calls, []); action(editor, "cancel").props.onClick(); assert.deepEqual(calls, ["cancel"]);
  const html = render({ disabled: true });
  assert.equal((html.match(/<input[^>]*disabled=""/g) ?? []).length, 2);
});

test("keyboard editing isolates scene hotkeys and Escape closes the transient editor", () => {
  let closed = 0, stopped = 0, prevented = 0;
  const editor = tree({ onCancel: () => closed++ });
  const event = key => ({ key, stopPropagation() { stopped++; }, preventDefault() { prevented++; } });
  editor.props.onKeyDown(event("ArrowLeft")); assert.equal(stopped, 1); assert.equal(prevented, 0); assert.equal(closed, 0);
  editor.props.onKeyDown(event("Escape")); assert.equal(stopped, 2); assert.equal(prevented, 1); assert.equal(closed, 1);
});

test("actual native refusal preview is announced and never hides the separate confirmation requirement", () => {
  const selected = r.setHuntScoutTargetPointV4(start(), { x: 300, y: 150 }, world);
  const scout = { ...r.createHuntScoutV1(selected.kind, world.owner), phase: "following", deploymentSerial: 1, resource: 0.01 };
  const preview = r.previewHuntScoutOrderV4(scout, { type: "scout", point: selected.point }, world);
  assert.equal(preview.accepted, false);
  const html = render({ state: selected, preview });
  assert.match(html, /data-scout-target-preview="refused"/); assert.match(html, /role="status"/);
  assert.match(html, /Confirme avec « Reconnaître ici »/);
  assert.doesNotMatch(html, /data-scout-command=/);
});
