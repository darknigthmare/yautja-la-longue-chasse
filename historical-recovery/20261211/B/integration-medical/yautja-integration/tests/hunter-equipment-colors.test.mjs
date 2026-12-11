import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import ts from "typescript";
import { confirmedBadlandsEraFixtureV1 } from './helpers/badlands-era-fixture-v1.mjs';

const root = new URL("../", import.meta.url).pathname;
const common = [
  'export * from "./app/game/playerProstheticsVisualV1.ts";',
  'export * from "./app/game/hunterEquipmentColors.ts";',
  'export * from "./app/game/hunterPiecesV146.ts";',
  'export * from "./app/game/hunterPieceZonesV148.ts";',
  'export * from "./app/game/hunterCasterColorsV188.ts";',
  'export * from "./app/game/hunterChromaticCanvasV113.ts";',
  'export * from "./app/game/hunterNativeColorCanvas.ts";',
  'export * from "./app/game/hunterRig.ts";',
  'export * from "./app/game/hunterNativeAccessories.ts";',
  'export * from "./app/game/producedArsenal.ts";',
  'export * from "./app/game/hunterVisionV269.ts";',
  'export * from "./app/game/visionCanvas.ts";',
  'export * from "./app/game/modularWeapons.ts";',
  'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  'export { createSpaceRoutesV159, SPACE_ROUTES_V159 } from "./app/game/systems/spaceRoutesV159.ts";',
  'export { WEAPONS, GEAR } from "./app/game/data.ts";',
];
const bundle = await build({ stdin: { contents: common.join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const pigment = { primary: "#3070b8", secondary: "#173350", accent: "#c2e6f4", light: null };

const expectedPiece = binding => binding.kind === "gear" ? "gear"
  : binding.id === "plasma-caster" ? "caster" : binding.id === "wristblades" ? "wristblades" : "weapons";

test("every produced weapon and gear image owns the colour control of its inventory binding", () => {
  assert.ok(api.PRODUCED_ARSENAL.length >= 157);
  for (const entry of api.PRODUCED_ARSENAL) for (const visual of entry.visuals) {
    assert.equal(api.producedArsenalColorPiece(visual), visual.role === "effect" ? null : expectedPiece(entry.binding), visual.id);
  }
  assert.equal(api.producedArsenalColorPiece({ id: "unknown", role: "main" }), null);
  assert.equal(api.producedArsenalColorPiece({ id: "__proto__", role: "main" }), null);
});

test("gear colours survive the real save round trip without adding inventory, rewards or equipment", () => {
  const before = api.defaultSave("2026-12-07T10:00:00.000Z");
  const painted = { ...before, appearance: { ...before.appearance, piecesV146: { gear: pigment } } };
  const saved = api.normalizeSave(JSON.parse(JSON.stringify(painted)));
  assert.deepEqual(saved.appearance.piecesV146.gear, pigment);
  assert.deepEqual(saved.inventory, before.inventory);
  assert.deepEqual(saved.loadout, before.loadout);
  assert.deepEqual(saved.profile, before.profile);
  assert.equal(api.normalizePieceColorsV146({ gear: { primary: "url(attack)", secondary: "#abc", accent: "blue" } }).gear.secondary, "#aabbcc");
  assert.equal(api.normalizePieceColorsV146({ gear: { primary: "url(attack)" } }).gear, undefined);
});

const dom = await build({ stdin: { contents: [
  ...common, 'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
  'export { records } from "./app/game/HunterEquipmentColorLayer.tsx";',
].join("\n"), resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node",
  jsx: "automatic", write: false, logLevel: "silent", plugins: [{ name: "equipment-color-boundary", setup(builder) {
    builder.onResolve({ filter: /(?:^|\/)HunterEquipmentColorLayer(?:\.tsx)?$/ }, () => ({ path: "equipment-colors", namespace: "colour-boundary" }));
    builder.onLoad({ filter: /.*/, namespace: "colour-boundary" }, () => ({ loader: "js", contents:
      'export const records=[];export default function Layer(props){records.push(props);return props.base;}' }));
  } }] });
const loaded = { exports: {} };
new Function("require", "module", "exports", dom.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const renderer = loaded.exports;

test("the actual DOM sends equipped default models, including modular parts, pairs and gear, to source-sized colour composition while aiming", () => {
  for (const entry of renderer.PRODUCED_ARSENAL) {
    const save = renderer.defaultSave("2026-12-07T10:00:00.000Z");
    Object.assign(save, confirmedBadlandsEraFixtureV1(renderer, save.createdAt));
    save.inventory.unlockedWeaponIds = renderer.WEAPONS.map(item => item.id);
    save.inventory.unlockedGearIds = renderer.GEAR.map(item => item.id);
    save.appearance.piecesV146 = Object.fromEntries(["caster", "wristblades", "weapons", "gear"].map(piece => [piece, pigment]));
    const equipped = renderer.equipProducedArsenal(save, entry.id);
    assert.equal(equipped.ok, true, entry.id);
    const current = equipped.save;
    renderer.records.length = 0;
    renderToStaticMarkup(createElement(renderer.HunterRigPreview, { appearance: current.appearance,
      armorId: current.loadout.armorId, weaponIds: current.loadout.weaponIds, gearIds: current.loadout.gearIds,
      bladesExtended: true, aiming: true }));
    for (const visual of renderer.producedArsenalVisualsFor(current.appearance, entry.binding.id)) {
      const kit = renderer.modularWeaponKit(visual.id);
      const sources = kit ? kit.parts.map(part => ({ src: part.src,
        placement: { x: 0, y: 0, width: part.sourceRect.width, height: part.sourceRect.height } }))
        : [{ src: visual.src, placement: renderer.producedArsenalRigPlacement(visual).placement }];
      for (const { src, placement } of sources) {
        const record = renderer.records.find(item => item.src === src);
        assert.ok(record, `${entry.id}:${src}`);
        assert.equal(record.piece, expectedPiece(entry.binding));
        assert.deepEqual(record.colors, pigment);
        assert.deepEqual(record.placement, placement);
        assert.deepEqual(record.chromatics, current.appearance.chromaticsV113);
        assert.equal(record.style.transform, record.base.props.style.transform, `${src}: native pivot`);
        assert.equal(record.style.zIndex, record.base.props.style.zIndex, `${src}: depth`);
        assert.equal(record.style.opacity, record.base.props.children.props.style.opacity, `${src}: opacity`);
      }
    }
  }
});

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
// Exercise the real vision wrappers and both production painters, not substitutes.
const functions = ["applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer", "drawProducedArsenalLayer", "drawProducedHunterArsenal"];
const code = functions.map(name => ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name).getText(ast)).join("\n");
const compiled = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const bind = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

test("the actual hunting painter keeps native registration and opacity when repainting long weapons", () => {
  for (const family of ["combistick", "wristblades", "plasma-caster", "netgun"]) {
    const entry = api.PRODUCED_ARSENAL.find(item => item.binding.id === family);
    assert.ok(entry, family);
    const visual = api.producedArsenalEntryVisual(entry);
    for (const facing of [-1, 1]) {
      const image = { src: visual.src, naturalWidth: visual.width, naturalHeight: visual.height };
      const coloredImage = { ...image, painted: true };
      const paints = [];
      const runtime = runInNewContext(`${compiled}\n({${functions.join(",")}})`, {
        ...api, HUNTER_BIND_FRAME: bind,
        nativeHunterColorCanvasSource(source, options) { paints.push({ source, options }); return coloredImage; },
      });
      const frame = api.solveHunterRig({ pose: "run", phase: .3, facing, aimAngle: -.2 });
      const bone = family === "plasma-caster" ? "casterCannon" : family === "wristblades" ? "armBackLower" : family === "netgun" ? "pelvis" : "handFront";
      const runs = [];
      for (const appearance of [undefined, { piecesV146: { [expectedPiece(entry.binding)]: pigment } }]) {
        let matrix = identity(); const draws = [], stack = [];
        const context = { globalAlpha: .7, save() { stack.push({ matrix, alpha: this.globalAlpha }); }, restore() { const old = stack.pop(); matrix = old.matrix; this.globalAlpha = old.alpha; },
          transform(a,b,c,d,e,f) { matrix = api.multiplyAffine(matrix,{a,b,c,d,e,f}); }, translate(x,y) { this.transform(1,0,0,1,x,y); },
          drawImage(source,x,y,width,height) { draws.push({ source, x,y,width,height, matrix, opacity: this.globalAlpha }); } };
        assert.equal(runtime.drawProducedArsenalLayer(context, { hunterProducedArsenal: { [visual.id]: image } }, visual, frame, bone,
          { appearance, alpha: .4, registration: { a: 1, b: 0, c: 0, d: 1, e: 8, f: -5 } }), true);
        runs.push(draws[0]);
      }
      assert.deepEqual({ ...runs[1], source: null }, { ...runs[0], source: null }, `${family}:${facing}`);
      assert.equal(runs[0].source, image); assert.equal(runs[1].source, coloredImage);
      assert.equal(paints.length, 1); assert.deepEqual(paints[0].options.colors, pigment);
      assert.equal(paints[0].options.placement, undefined, "native weapon texture must not be clipped to the body frame");
    }
  }
});
