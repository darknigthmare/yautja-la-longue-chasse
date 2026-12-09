import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Same production-module harness as hunt-rituals-feedback-v270: execute the
// actual native/modular Hunt painters, not copies of their call-site logic.
// The browser raster target is a controlled one-pixel sample. This verifies
// physical spectral classification and state restoration, not art fidelity.
const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const bundle = await build({
  stdin: { contents: `${source}
export { makeGameState, drawHunterLayeredParts, createEmptyHunterAssetBank };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { selectUserHunterVariant, userHunterVariantParts } from './userHunterVariants';
export * from './hunterFeralBackpackV253';
export * from './hunterVisionV269';
export * from './visionCanvas';
export * from './visionMaterials';
export * from './shipBoardingArtV17';
export { BOARDING_ART_SPRITES_V16 } from './shipBoardingArtV16';`,
    resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});

const SOURCE_PIXEL = [180, 140, 90, 255];
const sourceLuma = ((SOURCE_PIXEL[0] * 54 + SOURCE_PIXEL[1] * 183 + SOURCE_PIXEL[2] * 19) >> 8) / 255;
function rasterSample() {
  const canvas = { width: 1, height: 1, sourceIdentity: null, pixel: [...SOURCE_PIXEL] };
  const context = {
    clearRect() {},
    drawImage(image) { canvas.sourceIdentity = image.sourceIdentity ?? image.id ?? image.src; canvas.pixel = [...(image.pixel ?? SOURCE_PIXEL)]; },
    getImageData() { return { data: new Uint8ClampedArray(canvas.pixel), width: 1, height: 1 }; },
    putImageData(image) { canvas.pixel = [...image.data]; },
  };
  canvas.getContext = () => context;
  return canvas;
}
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, {
  module: loaded, exports: loaded.exports, require: createRequire(import.meta.url), performance,
  document: { hidden: false, hasFocus: () => true, createElement: name => {
    assert.equal(name, "canvas"); return rasterSample();
  } },
  navigator: { getGamepads: () => [] },
});
const r = loaded.exports;
const modes = ["normal", "thermal", "electro", "predtech"];
const image = (id, width, height, src = id) => ({ id, src, naturalWidth: width, naturalHeight: height,
  width, height, complete: true, pixel: [...SOURCE_PIXEL] });
const expectedPixel = (mode, signature) => mode === "normal" ? SOURCE_PIXEL
  : [...r.getVisionResponse(mode, signature, sourceLuma), 255];
const markerColor = (mode, signature) => mode === "normal" ? "#ffffff"
  : "#" + r.getVisionResponse(mode, signature, 1).map(n => n.toString(16).padStart(2, "0")).join("");

function recorder() {
  let state = { globalAlpha: .61, globalCompositeOperation: "source-over", filter: "none",
    fillStyle: "#123456", strokeStyle: "#234567", shadowColor: "#000000", shadowBlur: 0,
    shadowOffsetX: 0, shadowOffsetY: 0, lineWidth: 1,
    matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
  const stack = [], images = [], fills = [];
  const transform = (a, b, c, d, e, f) => {
    const m = state.matrix;
    state.matrix = { a: m.a*a + m.c*b, b: m.b*a + m.d*b, c: m.a*c + m.c*d,
      d: m.b*c + m.d*d, e: m.a*e + m.c*f + m.e, f: m.b*e + m.d*f + m.f };
  };
  const target = new Proxy({
    canvas: { width: 12000, height: 12000 },
    save() { stack.push(structuredClone(state)); },
    restore() { assert.ok(stack.length, "balanced Canvas state"); state = stack.pop(); },
    getTransform() { return { ...state.matrix }; },
    transform,
    translate: (x, y) => transform(1, 0, 0, 1, x, y),
    scale: (x, y) => transform(x, 0, 0, y, 0, 0),
    rotate: angle => transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0),
    drawImage(source) { images.push({ id: source.sourceIdentity ?? source.id ?? source.src,
      pixel: [...(source.pixel ?? SOURCE_PIXEL)], alpha: state.globalAlpha, matrix: { ...state.matrix } }); },
    fillRect() { fills.push(state.fillStyle); },
    measureText: () => ({ width: 100 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }, {
    get(object, key) { return key in object ? object[key] : key in state ? state[key] : () => {}; },
    set(_object, key, value) { state[key] = value; return true; },
  });
  return { target, images, fills, state: () => structuredClone(state), depth: () => stack.length };
}
function checkRestored(record, before, context, mode, inherited) {
  assert.deepEqual(record.state(), before, "drawing restores alpha, transform and ordinary Canvas styles");
  assert.equal(record.depth(), 0);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, 1, 1);
  assert.equal(record.fills.at(-1), markerColor(mode, inherited), "the enclosing material is restored after the draw");
}

function hunterFixture(modular) {
  const save = r.defaultSave("2026-12-09T08:00:00.000Z");
  let appearance = { ...save.appearance, biomaskId: null, trophyAdornmentId: "none" };
  if (modular) appearance = r.selectUserHunterVariant(appearance, "observations-hornhead");
  appearance = r.selectFeralBackpackV253(appearance, r.FERAL_BACKPACK_V253.referenceId);
  if (appearance.userVariant) appearance.userVariant.slotColors = Object.fromEntries(
    r.userHunterVariantParts(appearance).map(part => [part.slot, null]));
  const loadout = { ...save.loadout, weaponIds: [], gearIds: [], armorId: "scout" };
  const state = r.makeGameState(r.MISSION_BY_ID["jungle-vey"], loadout, save.inventory,
    "hunter", appearance, false, false, 0, save.exploration);
  state.player.maskOn = false;
  const assets = r.createEmptyHunterAssetBank(), backpack = r.feralBackpackSourceV253();
  assets.hunterProducedArsenal[backpack.id] = image(backpack.id, backpack.width, backpack.height, backpack.src);
  for (const part of r.userHunterVariantParts(appearance)) {
    // The Feral source replaces the ordinary modular backpack even when its
    // old image is present. Every other selected part remains loaded.
    assets.hunterUserVariants[part.id] = image(part.id, 256, 384, part.src);
  }
  return { state, loadout, appearance, assets, backpack };
}

test("the actual native and modular Feral draws use device spectra and retain the enclosing cloak alpha", () => {
  for (const modular of [false, true]) for (const mode of modes) {
    const f = hunterFixture(modular), record = recorder(), before = record.state();
    const context = r.createVisionCanvasContext(record.target, mode);
    const inherited = { material: "yautja", heat: .99, electrical: .01, predtech: .1 };
    r.withVisionSignature(context, inherited, () => {
      r.drawHunterLayeredParts(context, f.state, f.loadout, f.appearance, f.assets, .37, true);
      checkRestored(record, before, context, mode, inherited);
    });
    const drawn = record.images.filter(draw => draw.id === f.backpack.id);
    assert.equal(drawn.length, 1, `${modular ? "modular" : "native"}/${mode}: one backpack`);
    assert.deepEqual(drawn[0].pixel, expectedPixel(mode, r.hunterPartVisionV269("device")));
    assert.equal(drawn[0].alpha, .37, "the material scope cannot override the actor's opacity");
    if (mode !== "normal") assert.notDeepEqual(drawn[0].pixel, expectedPixel(mode, inherited));
    const replaced = r.userHunterVariantParts(f.appearance).filter(part => part.slot === "backpack");
    for (const part of replaced) assert.ok(!record.images.some(draw => draw.id === part.id));
  }
});

function captiveFixture(status = "freed") {
  const actor = { id: "barge-ecorcheuse-captive-01", name: "Captif de la soute", species: "offworld-noncombatant",
    origin: "project-original", x: 220, y: 530, width: 48, height: 94,
    health: status === "dead" ? 0 : 60, maxHealth: 60, velocityX: 0, velocityY: 0, grounded: true, status };
  const scene = { world: { width: 1400, floorY: 624, minY: 0, climbables: [], platforms: [] }, elapsed: 0, cameraX: 0,
    player: { x: 400, y: 504, width: 64, height: 120, facing: 1 }, insertion: { origin: { x: 210 } },
    boardingCaptivesV10: [actor] };
  const images = Object.fromEntries([...r.BOARDING_ART_SPRITES_V16, ...r.BOARDING_ART_SPRITES_V17]
    .map(sprite => [sprite.runtimeUrl, image(sprite.id, sprite.width, sprite.height, sprite.runtimeUrl)]));
  return { actor, scene, images };
}

test("the actual V17 protective pose stays alive in thermal and non-technological in predtech, independently of the scene", () => {
  for (const mode of modes) for (const kind of ["brace", "shelter"]) {
    const f = captiveFixture(), original = JSON.stringify(f.scene);
    const record = recorder(), before = record.state(), context = r.createVisionCanvasContext(record.target, mode);
    const inherited = { material: "technology", heat: .1, electrical: 1, predtech: 1 };
    r.withVisionSignature(context, inherited, () => {
      r.drawBoardingCaptivesV17(context, f.scene, f.images, "ground", true, () => ({ kind }));
      checkRestored(record, before, context, mode, inherited);
    });
    assert.equal(record.images.length, 1, "the V16 fallback must not duplicate the protected body");
    assert.equal(record.images[0].id, "captive-brace-01");
    assert.deepEqual(record.images[0].pixel, expectedPixel(mode, { material: "fauna", alive: true }));
    assert.equal(record.images[0].alpha, before.globalAlpha);
    assert.equal(JSON.stringify(f.scene), original, "classification cannot change the body, rescue or world state");
  }
});

test("V17 still delegates missing protective images and dead bodies to the physical V16 signatures", () => {
  for (const mode of modes) for (const dead of [false, true]) {
    const f = captiveFixture(dead ? "dead" : "freed"), record = recorder();
    for (const sprite of r.BOARDING_ART_SPRITES_V17) delete f.images[sprite.runtimeUrl];
    const before = record.state(), context = r.createVisionCanvasContext(record.target, mode);
    const inherited = { material: "technology", heat: 1, electrical: 1, predtech: 1 };
    r.withVisionSignature(context, inherited, () => {
      r.drawBoardingCaptivesV17(context, f.scene, f.images, "ground", true, () => ({ kind: "brace" }));
      checkRestored(record, before, context, mode, inherited);
    });
    assert.equal(record.images.length, 1);
    assert.equal(record.images[0].id, dead ? "captive-downed" : "captive-idle");
    assert.deepEqual(record.images[0].pixel, expectedPixel(mode,
      { material: dead ? "corpse" : "fauna", alive: !dead }));
    assert.equal(record.images[0].alpha, dead ? .35 : 1, "the existing fallback keeps its established opacity");
  }
});
