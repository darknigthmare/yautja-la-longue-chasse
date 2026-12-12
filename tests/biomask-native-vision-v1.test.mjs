import assert from "node:assert/strict";
import test from "node:test";
import { biomaskVisionLabelV1, biomaskVisionModeV1, resolveBiomaskNativeVisionProfileV1 } from "../app/game/biomaskVisionV1.ts";
import { VISION_MODES, cycleVisionMode, getVisionResponse, nativeRedPaletteV1, normalizeVisionMode } from "../app/game/visionMaterials.ts";
import { createVisionCanvasContext, currentCanvasVision, withVisionSignature, markVisionImageImmutable,
  clearVisionCanvasCache, visionCanvasStats } from "../app/game/visionCanvas.ts";
import { spectralCanvasColorV271 } from "../app/game/visionPaintV271.ts";

const worn = (maskId = "jungle") => ({ version: 1, maskId, location: "worn", condition: 100, ground: null, operation: null });
const offline = (maskId = "jungle") => ({ ...worn(maskId), location: "stowed" });

test("native red is a lifecycle render state, not a selectable electronic mode", () => {
  assert.deepEqual(VISION_MODES.map(mode => mode.id), ["normal", "thermal", "electro", "predtech"]);
  assert.equal(normalizeVisionMode("native-red"), "normal");
  assert.equal(cycleVisionMode("predtech"), "normal");
  for (const { id } of VISION_MODES) {
    assert.equal(biomaskVisionModeV1(id, worn()), id);
    assert.equal(biomaskVisionModeV1(id, offline()), "native-red");
    assert.equal(biomaskVisionModeV1(id, { ...worn(), condition: 0 }), "native-red");
    assert.equal(biomaskVisionModeV1(id, worn()), id, "reconnection restores the selected mode exactly");
  }
});

test("disconnect and boot markers, including normal selection, control the render mode", () => {
  const removing = { ...worn(), operation: { kind: "remove", elapsed: 0, destination: "stowed", forced: false } };
  const equipping = { ...worn(), operation: { kind: "equip", elapsed: 0, destination: "stowed", forced: false } };
  assert.equal(biomaskVisionModeV1("normal", removing), "normal");
  assert.equal(biomaskVisionModeV1("normal", { ...removing, operation: { ...removing.operation, elapsed: 100 } }), "native-red");
  assert.equal(biomaskVisionModeV1("electro", equipping), "native-red");
  assert.equal(biomaskVisionModeV1("electro", { ...equipping, operation: { ...equipping.operation, elapsed: 100 } }), "electro");
});

test("known individuals win over borrowed masks and unknown/Feral vision is not invented", () => {
  assert.equal(resolveBiomaskNativeVisionProfileV1({ biomaskId: "jungle" }), "jungle-1987");
  assert.equal(resolveBiomaskNativeVisionProfileV1({ maskId: "classic" }), "jungle-1987");
  assert.equal(resolveBiomaskNativeVisionProfileV1({ biomaskId: "jungle", characterId: "feral" }), "natural-native");
  assert.equal(resolveBiomaskNativeVisionProfileV1({ biomaskId: "jungle", presetId: "feral" }), "natural-native");
  assert.equal(resolveBiomaskNativeVisionProfileV1({ biomaskId: "jungle", bodyMorphId: "feral" }), "natural-native");
  assert.equal(resolveBiomaskNativeVisionProfileV1({ biomaskId: "feral", characterId: "jungle-hunter" }), "jungle-1987");
  assert.equal(resolveBiomaskNativeVisionProfileV1({ maskId: "unknown" }), "natural-native");
  for (const mask of ["feral", "city", "berserker", "unknown"]) {
    assert.equal(biomaskVisionModeV1("thermal", offline(mask)), "normal");
  }
  assert.equal(biomaskVisionModeV1("thermal", null), "normal");
  assert.equal(biomaskVisionModeV1("thermal", null, "jungle-1987"), "native-red");
  assert.equal(biomaskVisionModeV1("thermal", offline(), "natural-native"), "normal");
  assert.match(biomaskVisionLabelV1("normal", false), /sans assistance/);
  assert.match(biomaskVisionLabelV1("native-red", false), /1987/);
  assert.equal(biomaskVisionLabelV1("electro", true), "Électromagnétique");
});

test("native-red maps temperature signatures, not sprite colour or electronic affinity", () => {
  const coldWhite = getVisionResponse("native-red", { material: "vegetation" }, 1);
  const hotBlack = getVisionResponse("native-red", { material: "human" }, 0);
  assert.ok(coldWhite[0] > coldWhite[1] * 5 && coldWhite[0] > coldWhite[2] * 5);
  assert.ok(hotBlack[1] > coldWhite[1] * 3, "a black living body remains warmer than a painted white tree");
  assert.ok(hotBlack[0] > coldWhite[0]);
  const heatedTree = getVisionResponse("native-red", { material: "vegetation", heat: .99 });
  assert.ok(heatedTree[1] > hotBlack[1], "explicit simulation heat outranks material defaults");
  assert.deepEqual(getVisionResponse("native-red", { material: "metal", heat: .3, electrical: 0, predtech: 0 }),
    getVisionResponse("native-red", { material: "metal", heat: .3, electrical: 1, predtech: 1 }),
    "unassisted sight grants no machine or Yautja technology classifier");
  assert.notDeepEqual(getVisionResponse("native-red", { material: "vegetation" }),
    getVisionResponse("thermal", { material: "vegetation" }));
});

test("mud and corpse cooling reduce native contrast just as their heat signatures do", () => {
  const bare = getVisionResponse("native-red", { material: "human" });
  const muddy = getVisionResponse("native-red", { material: "human", mud: 1 });
  const fresh = getVisionResponse("native-red", { material: "human", alive: false, deadFor: 0 });
  const old = getVisionResponse("native-red", { material: "human", alive: false, deadFor: 120 });
  assert.ok(muddy[1] < bare[1] / 3);
  assert.ok(old[1] < fresh[1] / 3);
  assert.deepEqual(fresh, bare);
  for (const heat of [NaN, Infinity, -Infinity, -5, 5]) {
    assert.ok(nativeRedPaletteV1(heat).every(channel => Number.isInteger(channel) && channel >= 0 && channel <= 255));
  }
  assert.deepEqual(nativeRedPaletteV1(-10), nativeRedPaletteV1(0));
  assert.deepEqual(nativeRedPaletteV1(10), nativeRedPaletteV1(1));
});

test("primitive paint keeps source alpha and additive black while sampling each object's native heat", () => {
  const tree = spectralCanvasColorV271("rgba(255,255,255,.25)", "native-red", { material: "vegetation" });
  const human = spectralCanvasColorV271("rgba(255,255,255,.25)", "native-red", { material: "human" });
  assert.notEqual(tree, human);
  assert.match(tree, /,0\.25\)$/);
  assert.match(human, /,0\.25\)$/);
  assert.equal(spectralCanvasColorV271("#000", "native-red", { material: "plasma" }, true), "#000000");
});

// Small in-memory raster surface: exercises the production adapter's actual LUT,
// source ownership and mode cache. It does not claim browser/artistic review.
function rasterHarness() {
  const draws = [];
  function canvas() {
    const surface = { width: 0, height: 0, data: new Uint8ClampedArray() };
    surface.getContext = () => ({
      clearRect() { surface.data = new Uint8ClampedArray(surface.width * surface.height * 4); },
      drawImage(source) { surface.data = new Uint8ClampedArray(source.data); },
      getImageData() { return { data: new Uint8ClampedArray(surface.data) }; },
      putImageData(image) { surface.data = new Uint8ClampedArray(image.data); },
    });
    return surface;
  }
  const target = { canvas: { width: 100, height: 100 }, fillStyle: "#fff", strokeStyle: "#fff",
    shadowColor: "#000", shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalCompositeOperation: "source-over",
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    drawImage(source) { draws.push({ source, data: new Uint8ClampedArray(source.data) }); },
  };
  return { target, draws, document: { createElement: canvas } };
}

test("the same immutable sprite survives masked/unmasked/reconnected rendering without stale cached colours", () => {
  const oldDocument = globalThis.document, harness = rasterHarness();
  globalThis.document = harness.document;
  clearVisionCanvasCache();
  try {
    const source = { width: 2, height: 1, data: new Uint8ClampedArray([255,255,255,255,30,30,30,77]) };
    const before = new Uint8ClampedArray(source.data);
    markVisionImageImmutable(source);
    const paint = (mode, signature) => {
      const ctx = createVisionCanvasContext(harness.target, mode);
      assert.equal(currentCanvasVision(ctx), mode);
      withVisionSignature(ctx, signature, () => ctx.drawImage(source, 0, 0));
      return harness.draws.at(-1);
    };
    const thermal = paint("thermal", { material: "vegetation" });
    const native = paint("native-red", { material: "vegetation" });
    assert.ok(thermal.data[2] > thermal.data[0]);
    assert.ok(native.data[0] > native.data[2] * 5);
    assert.notEqual(native.source, thermal.source);
    assert.deepEqual([native.data[3], native.data[7]], [255, 77]);
    const human = paint("native-red", { material: "human" });
    assert.ok(human.data[1] > native.data[1] * 3);
    const again = paint("thermal", { material: "vegetation" });
    assert.equal(again.source, thermal.source);
    assert.equal(visionCanvasStats().cacheHits, 1);
    assert.deepEqual(paint("normal", { material: "human" }).data, before);
    assert.deepEqual(source.data, before, "neither pixels nor pigment are permanently rewritten");
  } finally {
    if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
    clearVisionCanvasCache();
  }
});
