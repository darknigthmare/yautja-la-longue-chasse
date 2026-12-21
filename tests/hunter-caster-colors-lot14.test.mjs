import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import ts from "typescript";

const root = new URL("../", import.meta.url).pathname;
const core = await build({
  stdin: { contents: [
    'export * from "./app/game/playerProstheticsVisualV1.ts";',
    'export * from "./app/game/hunterCasterColorsV188.ts";',
    'export * from "./app/game/hunterAssembliesV188.ts";',
    'export * from "./app/game/hunterPieceZonesV148.ts";',
    'export * from "./app/game/hunterRig.ts";',
    'export * from "./app/game/hunterNativeAccessories.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export { hunterLasershotVisualV258, hunterLasershotImagesReadyV258, hunterLasershotRegistrationV258 } from "./app/game/hunterOfficialEquipmentArsenalV258.ts";',
    'export * from "./app/game/hunterVisionV269.ts";',
    'export * from "./app/game/visionCanvas.ts";',
    'export * from "./app/game/modularWeapons.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(core.outputFiles[0].text).toString("base64"));

// Capture the real DOM renderer's colour-compositor props. Pixel display is
// covered by the separate interactive browser proof, not this SSR boundary.
const dom = await build({
  stdin: { contents: [
    'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
    'export { defaultSave } from "./app/game/save.ts";',
    'export { records } from "./app/game/PieceZoneLayerV148";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", outfile: "caster-colors-lot14.cjs", write: false, logLevel: "silent",
  plugins: [{ name: "caster-colour-compositor-boundary", setup(builder) {
    builder.onResolve({ filter: /(?:^|\/)PieceZoneLayerV148(?:\.tsx)?$/ }, () => ({ path: "piece-zones", namespace: "colour-boundary" }));
    builder.onLoad({ filter: /.*/, namespace: "colour-boundary" }, () => ({ loader: "js", contents:
      'export const records=[]; export default function PieceZoneLayerV148(props) { records.push({slot:props.slot,colors:props.colors,piece:props.piece,src:props.src}); return props.base; }' }));
  } }],
});
const loaded = { exports: {} };
new Function("require", "module", "exports", dom.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const renderer = loaded.exports;

const authored = { primary: "#112233", secondary: "#334455", accent: "#667788", light: "#99aabb", finish: "matte" };
const pigments = { base: "#d02030", articulation: "#20d040", cannon: "#3040d0", energy: "#f0e010" };
const caster = { baseId: "authored-base", articulationIds: ["authored-joint"], cannonSegmentIds: ["authored-cannon"], mountSide: "left", colors: pigments };
const appearance = { ...renderer.defaultSave().appearance, piecesV146: { caster: authored }, assembliesV188: { caster } };
const layers = [
  ["caster-mount", "casterShoulderMount", "base"],
  ["caster-upper-arm", "casterUpperArm", "articulation"],
  ["caster-lower-arm", "casterLowerArm", "articulation"],
  ["caster-yoke", "casterYoke", "articulation"],
  ["caster-cannon", "casterCannon", "cannon"],
  ["caster-barrel", "casterBarrel", "cannon"],
  ["caster-muzzle", "casterMuzzle", "cannon"],
];

test("LOT14 caster layers share their DOM and Canvas pigments while retaining authored detail zones", () => {
  const before = structuredClone(appearance);
  for (const [slot, bone, group] of layers) {
    const expected = { ...authored, primary: pigments[group] };
    assert.deepEqual(api.casterZoneColorsV188(appearance, slot), expected, slot);
    assert.deepEqual(api.casterZoneColorsV188(appearance, bone), expected, bone);
  }
  assert.deepEqual(appearance, before);
});

test("LOT14 assembly pigment preserves a finish even when the inherited piece had no colour", () => {
  const result = api.casterZoneColorsV188({ piecesV146: { caster: { finish: "matte" } }, assembliesV188: { caster } }, "caster-mount");
  assert.deepEqual(result, { primary: pigments.base, secondary: null, accent: null, light: null, finish: "matte" });
  assert.deepEqual(api.casterZoneColorsV188({ assembliesV188: { caster } }, "caster-barrel"),
    { primary: pigments.cannon, secondary: null, accent: null, light: null });
});

test("LOT14 missing, invalid and unsupported caster pigments fall back to existing piece colours", () => {
  const inherited = { piecesV146: { caster: authored } };
  for (const [slot] of layers) assert.deepEqual(api.casterZoneColorsV188(inherited, slot), api.pieceZoneColorsV148(inherited, "caster"));
  for (const color of [undefined, null, "red", "#fff", "#zzzzzz", 0, {}]) {
    const invalid = { ...appearance, assembliesV188: { caster: { ...caster, colors: { base: color } } } };
    assert.deepEqual(api.casterZoneColorsV188(invalid, "caster-mount"), authored);
  }
  for (const slot of ["produced-caster", "caster-laser", "handFront", "unknown", "__proto__"]) {
    assert.deepEqual(api.casterZoneColorsV188(appearance, slot), authored, slot);
  }
  const energyOnly = { ...appearance, assembliesV188: { caster: { ...caster, colors: { energy: pigments.energy } } } };
  assert.deepEqual(api.casterZoneColorsV188(energyOnly, "caster-muzzle"), authored);
  assert.equal(api.casterZoneColorsV188({}, "caster-mount"), null);
  assert.equal(api.casterZoneColorsV188(null, "caster-mount"), null);
});

function renderPreview(selectedAppearance) {
  renderer.records.length = 0;
  const markup = renderToStaticMarkup(createElement(renderer.HunterRigPreview, {
    appearance: selectedAppearance, armorId: "hunter", weaponIds: ["plasma-caster"], facing: 1, aiming: true,
  }));
  return { markup, parts: renderer.records.filter(record => record.piece === "caster") };
}

test("LOT14 the real DOM preview supplies the three pigments to its seven native caster layers", () => {
  const { markup, parts } = renderPreview(appearance);
  assert.equal(parts.length, 7);
  for (const [slot, , group] of layers) {
    const part = parts.find(record => record.slot === slot);
    assert.ok(part, slot);
    assert.deepEqual(part.colors, { ...authored, primary: pigments[group] }, slot);
    assert.ok(markup.includes(`data-rig-slot="${slot}"`));
  }
  const fallback = renderPreview({ ...appearance, assembliesV188: undefined });
  assert.ok(fallback.parts.every(part => JSON.stringify(part.colors) === JSON.stringify(authored)));
});

test("LOT14 the DOM renderer retains authored whole-model pigments without inventing segmented joint zones", () => {
  const entries = api.PRODUCED_ARSENAL.filter(entry => entry.binding.id === "plasma-caster");
  assert.ok(entries.some(entry => entry.id === "boar-removable-shoulder-cannon-neca"));
  for (const entry of entries) {
    const result = renderPreview({ ...appearance, producedArsenalSelections: { "plasma-caster": entry.id } });
    const visual = api.producedArsenalEntryVisual(entry);
    const kit = api.modularWeaponKit(visual.id);
    const sources = kit ? kit.parts.map(part => part.src) : [visual.src];
    for (const src of sources) {
      assert.ok(result.markup.includes(`src="${src}"`), `${entry.id}:${src}`);
      assert.ok(!result.parts.some(part => part.src === src), `${entry.id}:${src}`);
    }
    assert.deepEqual(result.parts.map(part => part.slot), api.producedArsenalCasterIncludesMount(visual)
      ? [] : layers.slice(0, 4).map(([slot]) => slot));
  }
});

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
// Keep the real vision wrappers and their painters together in the extracted runtime.
const names = ["applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer", "drawProducedArsenalLayer", "drawProducedHunterArsenal"];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  assert.ok(node, `production function ${name}`);
  return node.getText(ast);
});
const nativeCode = ts.transpileModule(declarations.join("\n"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const bindFrame = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });

function canvasRuntime() {
  const colours = [], draws = [], transforms = [];
  class NativeImage { constructor(src) { this.src = src; } }
  const context = { globalAlpha: 1, save() {}, restore() {}, translate() {},
    transform(...values) { transforms.push(values); }, drawImage(...values) { draws.push(values); } };
  const native = runInNewContext(`${nativeCode}\n({${names.join(",")}});`, {
    ...api, HTMLImageElement: NativeImage, HUNTER_BIND_FRAME: bindFrame,
    pieceCanvasSourceV148(image, colors) { colours.push({ src: image.src, colors }); return { painted: image.src }; },
  }, { displayErrors: false });
  return { ...native, context, NativeImage, colours, draws, transforms };
}

test("LOT14 the actual Canvas layer painter consumes caster pigments without changing bone transforms", () => {
  for (const facing of [-1, 1]) {
    const frame = api.solveHunterRig({ pose: "run", phase: 0.3, facing, aimAngle: facing > 0 ? -0.3 : Math.PI + 0.3, recoil: 0.4 });
    const before = structuredClone(frame);
    for (const [, bone, group] of layers) {
      const painted = canvasRuntime(), fallback = canvasRuntime();
      painted.drawRegisteredLayer(painted.context, new painted.NativeImage(bone), frame, bone, { pieceTint: { appearance, piece: "caster" } });
      fallback.drawRegisteredLayer(fallback.context, new fallback.NativeImage(bone), frame, bone, { pieceTint: { appearance: {}, piece: "caster" } });
      assert.deepEqual(painted.colours, [{ src: bone, colors: { ...authored, primary: pigments[group] } }]);
      assert.deepEqual(painted.transforms, fallback.transforms);
      assert.deepEqual(painted.draws.map(draw => draw.slice(1)), fallback.draws.map(draw => draw.slice(1)));
    }
    assert.deepEqual(frame, before);
  }
});

test("LOT14 the Canvas painter keeps authored monobloc pixels when no appearance colour is requested", () => {
  const inherited = canvasRuntime();
  inherited.drawRegisteredLayer(inherited.context, new inherited.NativeImage("mount"), bindFrame, "casterShoulderMount",
    { pieceTint: { appearance: { piecesV146: { caster: authored } }, piece: "caster" } });
  assert.deepEqual(inherited.colours, [{ src: "mount", colors: authored }]);
  for (const entry of api.PRODUCED_ARSENAL.filter(item => item.binding.id === "plasma-caster")) {
    const runtime = canvasRuntime(), visual = api.producedArsenalEntryVisual(entry), image = new runtime.NativeImage(visual.src);
    assert.equal(runtime.drawProducedArsenalLayer(runtime.context, { hunterProducedArsenal: { [visual.id]: image } }, visual, bindFrame, "casterCannon"), true);
    assert.deepEqual(runtime.colours, []);
    assert.strictEqual(runtime.draws[0][0], image);
  }
});
