import assert from "node:assert/strict";
import test from "node:test";
import { chromaticCanvasSourceV113, prepareBiomaskTextureV113 } from "./helpers/chromatic-canvas-runtime-v113.mjs";
import { biomaskZoneColorsV148 } from "./helpers/chromatic-canvas-runtime-v113.mjs";
import { PHG_OGRE_BIOMASK_ID_V131 } from "../app/game/phgBiomaskTintsV131.ts";

test("an inherited plate primary is applied only once", () => {
  const result = biomaskZoneColorsV148({ piecesV146: {
    biomask: { primary: "#224466", secondary: "#775533", accent: null, light: null },
  } }, "#224466");
  assert.equal(result.primary, null);
  assert.equal(result.secondary, "#775533");
});

test("the authored tile covers the mask alpha, with pigment and independent zones above it", async () => {
  let loadedTexture;
  const draft = { maskHex: "#415578", maskMaterialId: PHG_OGRE_BIOMASK_ID_V131 };
  const placement = { x: 29, y: 2, width: 256, height: 384 };
  const zones = { primary: null, secondary: "#742829", accent: "#ddddbb", light: null };
  const source = {};
  const originalImage = globalThis.Image;
  const originalDocument = globalThis.document;
  globalThis.Image = function Image() {
    const image = { set src(value) { image.path = value; } };
    loadedTexture = image;
    return image;
  };
  globalThis.document = {
    createElement() {
      const operations = [];
      const context = {
        filter: "none", globalAlpha: 1, globalCompositeOperation: "source-over",
        drawImage(img, ...geometry) {
          operations.push({ img, geometry, alpha: this.globalAlpha, blend: this.globalCompositeOperation });
        },
        fillRect() { operations.push({ color: this.fillStyle, alpha: this.globalAlpha }); },
        getImageData() {
          const data = new Uint8ClampedArray(256 * 384 * 4);
          data.set([20, 20, 20, 128], (30 * 256 + 110) * 4);
          data.set([160, 160, 160, 255], (60 * 256 + 160) * 4);
          return { data };
        },
        putImageData(pixels) { assert(pixels.data[(30 * 256 + 110) * 4 + 3] <= 128); },
      };
      return { operations, getContext: () => context };
    },
  };
  try {
    const ready = prepareBiomaskTextureV113(draft);
    assert.match(loadedTexture.path, /phg-patches\/atlas\.webp$/);
    loadedTexture.naturalWidth = 512;
    loadedTexture.naturalHeight = 512;
    loadedTexture.onload();
    await ready;

    const canvas = chromaticCanvasSourceV113(source, draft, "biomask", placement, "none", zones);
    const [native, material, pigment, zoneColors] = canvas.operations;
    assert.deepEqual(native.geometry, [29, 2, 256, 384]);
    assert.deepEqual(material.geometry, [256, 256, 256, 256, 110, 20, 51, 51]);
    assert.equal(material.blend, "source-atop");
    assert.equal(pigment.color, draft.maskHex);
    assert.equal(zoneColors.blend, "source-atop");
    assert.ok(zoneColors.alpha < 1, "zone pigment leaves the material visible");
    assert.equal(chromaticCanvasSourceV113(source, draft, "biomask", placement, "none", zones), canvas);
  } finally {
    if (originalImage === undefined) delete globalThis.Image;
    else globalThis.Image = originalImage;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});
