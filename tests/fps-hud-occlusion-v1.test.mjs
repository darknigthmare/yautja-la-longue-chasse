import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
export { measureFpsHudBottomOcclusionV1, fpsHudBottomOcclusionV1, clearFpsHudBottomOcclusionV1 } from './app/game/fps/fpsHandsDiagnosticsV1';
export { fpsBiomaskHudChargeBarV1 } from './app/game/fps/fpsBiomaskHudV1';`, resolveDir: process.cwd(), loader: "ts" },
bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const { measureFpsHudBottomOcclusionV1: measure, fpsHudBottomOcclusionV1: snapshot,
  clearFpsHudBottomOcclusionV1: clear, fpsBiomaskHudChargeBarV1: chargeBar } =
  await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const element = bounds => ({ getBoundingClientRect: () => bounds });
const hud = (width, height, insetBottom) => ({ width, height, insetBottom, worn: true, chargeWeapon: "plasma-caster", charge: .6 });

test("the actual footer rectangle reserves backing-store space at both display scales", () => {
  const canvas = element(rect(20, 100, 390, 844)), footer = element(rect(30, 857, 370, 83));
  measure(canvas, [{ name: "footer", element: footer }]);
  for (const scale of [1, 2]) {
    const width = 390 * scale, height = 844 * scale, result = snapshot(canvas, width, height);
    assert.equal(result.insetBottom, 95 * scale);
    assert.equal(result.obstructions.length, 1);
    assert.equal(result.obstructions[0].physical.y, 757 * scale);
    const bar = chargeBar(hud(width, height, result.insetBottom));
    assert.ok(bar);
    assert.equal(bar.ratio, .6, "layout changes cannot advance or cancel native charge");
    assert.ok(bar.y + bar.height + 6 * bar.scale < result.obstructions[0].physical.y,
      "rail, ticks and glow stay above the measured footer");
  }
  clear(canvas);
});

test("wrapped announcements and removal update the reservation from their real rectangles", () => {
  const canvas = element(rect(0, 40, 1280, 720));
  const bounds = rect(430, 700, 420, 42), message = element(bounds);
  measure(canvas, [{ name: "announcement", element: message }]);
  const initial = snapshot(canvas, 1280, 720);
  assert.equal(initial.insetBottom, 68);
  const firstBar = chargeBar(hud(1280, 720, initial.insetBottom));
  bounds.top = 640; bounds.height = 102;
  measure(canvas, [{ name: "announcement", element: message }]);
  const expanded = snapshot(canvas, 1280, 720);
  assert.equal(expanded.insetBottom, 128);
  const nextBar = chargeBar(hud(1280, 720, expanded.insetBottom));
  assert.ok(nextBar.y < firstBar.y);
  assert.ok(nextBar.y + nextBar.height + 6 * nextBar.scale < expanded.obstructions[0].physical.y);
  measure(canvas, [{ name: "announcement", element: null }]);
  assert.equal(snapshot(canvas, 1280, 720).insetBottom, 0);
  clear(canvas);
});

test("hidden and non-overlapping elements do not reserve space and QA snapshots are independent", () => {
  const canvas = element(rect(0, 0, 640, 480));
  measure(canvas, [{ name: "hidden", element: element(rect(0, 400, 0, 0)) },
    { name: "outside", element: element(rect(650, 400, 100, 60)) }]);
  const result = snapshot(canvas, 640, 480);
  assert.equal(result.insetBottom, 0);
  assert.equal(result.obstructions.length, 0);
  result.cssCanvas.left = 300;
  assert.equal(snapshot(canvas, 640, 480).cssCanvas.left, 0);
  clear(canvas);
  assert.equal(snapshot(canvas, 640, 480).cssCanvas, null);
});
