import assert from "node:assert/strict";
import test from "node:test";
import { getVisionResponse } from "../app/game/visionMaterials.ts";
import { spectralCanvasColorV271 } from "../app/game/visionPaintV271.ts";
import { createVisionCanvasContext, withVisionSignature } from "../app/game/visionCanvas.ts";

const hex = values => `#${values.map(value => value.toString(16).padStart(2, "0")).join("")}`;
const color = value => {
  if (value.startsWith("#")) return [0, 2, 4].map(offset => parseInt(value.slice(1 + offset, 3 + offset), 16));
  return value.match(/[\d.]+/g).map(Number);
};
const gradient = (method, args) => ({ method, args, stops: [], addColorStop(offset, value) {
  if (!Number.isFinite(offset) || offset < 0 || offset > 1) throw new RangeError("offset");
  this.stops.push([offset, value]);
} });
function context() {
  const calls = [], stack = [];
  const real = {
    canvas: { width: 200, height: 100 }, fillStyle: "#ffffff", strokeStyle: "#00ff00",
    shadowColor: "rgba(255,0,0,.4)", shadowBlur: 5, shadowOffsetX: 0, shadowOffsetY: 0,
    globalCompositeOperation: "source-over", globalAlpha: .7,
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    createLinearGradient: (...args) => gradient("linear", args),
    createRadialGradient: (...args) => gradient("radial", args),
    createConicGradient: (...args) => gradient("conic", args),
    fillRect(...args) { calls.push({ kind: "fill", style: this.fillStyle, shadow: this.shadowColor, alpha: this.globalAlpha, args }); },
    strokeRect(...args) { calls.push({ kind: "stroke", style: this.strokeStyle, shadow: this.shadowColor, alpha: this.globalAlpha, args }); },
    save() { stack.push([this.fillStyle, this.strokeStyle, this.shadowColor]); },
    restore() { [this.fillStyle, this.strokeStyle, this.shadowColor] = stack.pop(); },
  };
  return { real, calls, ctx: createVisionCanvasContext(real, "thermal") };
}

test("hex shorthand, explicit alpha and legacy/modern RGB follow the same material response", () => {
  const signature = { material: "vegetation" }, expected = hex(getVisionResponse("thermal", signature, 1));
  for (const value of ["#fff", "#ffffff", "rgb(255, 255, 255)", "rgb(100% 100% 100%)"]) {
    assert.equal(spectralCanvasColorV271(value, "thermal", signature), expected);
  }
  assert.equal(color(spectralCanvasColorV271("#fff8", "thermal", signature))[3], 136 / 255);
  for (const value of ["rgba(255,255,255,.25)", "rgb(255 255 255 / 25%)"]) {
    assert.equal(color(spectralCanvasColorV271(value, "thermal", signature))[3], .25);
  }
  assert.equal(color(spectralCanvasColorV271("transparent", "thermal", signature))[3], 0);
});

test("paint brightness cannot invent heat and original normal colours remain unchanged", () => {
  const whiteTree = color(spectralCanvasColorV271("#fff", "thermal", { material: "vegetation" }));
  const darkHuman = color(spectralCanvasColorV271("rgb(0,0,0)", "thermal", { material: "human" }));
  assert.ok(whiteTree[2] > whiteTree[0] * 2);
  assert.ok(darkHuman[0] > darkHuman[2] * 3);
  for (const value of ["#fff8", "rgba(255,0,30,.4)", "hsl(80 70% 50%)"]) assert.equal(spectralCanvasColorV271(value, "normal"), value);
  for (const value of ["not-a-color", "rgb(NaN,0,0)", "rgb(Infinity,0,0)"]) assert.equal(spectralCanvasColorV271(value, "thermal"), value);
});

test("additive paint retains black's zero contribution and independent alpha", () => {
  for (const mode of ["thermal", "electro", "predtech"]) {
    assert.equal(spectralCanvasColorV271("#000", mode, { material: "plasma" }, true), "#000000");
    assert.equal(spectralCanvasColorV271("rgba(0,0,0,.3)", mode, { material: "plasma" }, true), "rgba(0,0,0,0.3)");
    const dim = color(spectralCanvasColorV271("#202020", mode, { material: "plasma" }, true));
    const bright = color(spectralCanvasColorV271("#fff", mode, { material: "plasma" }, true));
    assert.ok(dim.every((channel, index) => channel <= bright[index]));
  }
});

test("reused fill and stroke styles sample each drawn object's current signature", () => {
  const { ctx, real, calls } = context();
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(255,255,255,.6)";
  for (const material of ["vegetation", "human", "technology"]) withVisionSignature(ctx, { material }, () => {
    ctx.fillRect(1, 2, 3, 4); ctx.strokeRect(4, 3, 2, 1);
  });
  assert.deepEqual(calls.map(call => call.args), [[1,2,3,4],[4,3,2,1],[1,2,3,4],[4,3,2,1],[1,2,3,4],[4,3,2,1]]);
  assert.notEqual(calls[0].style, calls[2].style);
  assert.notEqual(calls[2].style, calls[4].style);
  assert.equal(calls[1].style, spectralCanvasColorV271("rgba(255,255,255,.6)", "thermal", { material: "vegetation" }));
  assert.equal(real.fillStyle, "#fff"); assert.equal(real.strokeStyle, "rgba(255,255,255,.6)");
  assert.equal(real.shadowColor, "rgba(255,0,0,.4)"); assert.ok(calls.every(call => call.alpha === .7));
});

test("save/restore and a return to natural vision recover exact authored styles", () => {
  const { ctx, real, calls } = context();
  ctx.fillStyle = "#f00"; ctx.save(); ctx.fillStyle = "#0f0"; ctx.fillRect(0,0,5,5); ctx.restore();
  assert.equal(ctx.fillStyle, "#f00");
  const natural = createVisionCanvasContext(ctx, "normal");
  natural.fillRect(0,0,5,5);
  assert.equal(calls[1].style, "#f00"); assert.equal(real.fillStyle, "#f00");
});

test("linear, radial and conic gradients retain geometry, stops and alpha without source mutation", () => {
  const { ctx, calls } = context();
  for (const [method, args] of [["createLinearGradient", [3,4,50,4]], ["createRadialGradient", [10,10,1,12,10,30]], ["createConicGradient", [.4,10,10]]]) {
    const original = ctx[method](...args); original.addColorStop(0, "rgba(255,0,0,.2)"); original.addColorStop(1, "#fff0");
    assert.throws(() => original.addColorStop(2, "#fff"), RangeError);
    ctx.fillStyle = original;
    withVisionSignature(ctx, { material: "vegetation" }, () => ctx.fillRect(0,0,10,10));
    const mapped = calls.at(-1).style;
    assert.notEqual(mapped, original); assert.deepEqual(mapped.args, args);
    assert.equal(color(mapped.stops[0][1])[3], .2); assert.equal(color(mapped.stops[1][1])[3], 0);
    assert.deepEqual(original.stops, [[0,"rgba(255,0,0,.2)"],[1,"#fff0"]]);
    assert.equal(ctx.fillStyle, original);
    withVisionSignature(ctx, { material: "human" }, () => ctx.fillRect(0,0,10,10));
    assert.notEqual(calls.at(-1).style.stops[0][1], mapped.stops[0][1]);
  }
});

test("adding a gradient stop invalidates only its converted variants", () => {
  const { ctx, calls } = context(), paint = ctx.createLinearGradient(0,0,10,0);
  paint.addColorStop(0, "#000"); paint.addColorStop(1, "#fff"); ctx.fillStyle = paint;
  ctx.fillRect(0,0,10,10); const before = calls.at(-1).style;
  ctx.fillRect(0,0,10,10); assert.equal(calls.at(-1).style, before);
  paint.addColorStop(.5, "#f00"); ctx.fillRect(0,0,10,10);
  assert.notEqual(calls.at(-1).style, before); assert.equal(calls.at(-1).style.stops.length, 3);
  assert.equal(before.stops.length, 2);
});

test("a failed draw restores source styles and the enclosing material scope", () => {
  const { ctx, real, calls } = context();
  const originalFill = real.fillRect; real.fillRect = () => { throw new Error("draw rejected"); };
  assert.throws(() => withVisionSignature(ctx, { material: "human" }, () => ctx.fillRect(0,0,10,10)), /draw rejected/);
  assert.equal(real.fillStyle, "#ffffff"); assert.equal(real.shadowColor, "rgba(255,0,0,.4)");
  real.fillRect = originalFill; ctx.fillRect(0,0,10,10);
  assert.equal(calls.at(-1).style, spectralCanvasColorV271("#ffffff", "thermal"));
});
