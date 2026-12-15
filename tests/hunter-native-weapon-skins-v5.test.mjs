import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import { after, test } from "node:test";
import { build } from "esbuild";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "hunter-native-weapon-skins-v5-"));
after(() => rm(temporary, { recursive: true, force: true }));
const outfile = join(temporary, "renderers.cjs");
await build({
  stdin: { contents: [
    'export { createElement } from "react";',
    'export { renderToStaticMarkup } from "react-dom/server";',
    'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
    'export { records as nativeRecords } from "./app/game/PieceZoneLayerV148";',
    'export { records as producedRecords } from "./app/game/HunterEquipmentColorLayer";',
    'export * from "./app/game/hunterWeaponSkinsV5.ts";',
    'export * from "./app/game/hunterEquipmentColors.ts";',
    'export * from "./app/game/hunterPieceZonesV148.ts";',
    'export * from "./app/game/hunterPiecesV146.ts";',
    'export * from "./app/game/hunterCasterColorsV188.ts";',
    'export * from "./app/game/hunterChromaticsV113.ts";',
    'export * from "./app/game/hunterRig.ts";',
    'export * from "./app/game/hunterVisuals.ts";',
    'export * from "./app/game/hunterNativeAccessories.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export * from "./app/game/hunterMountedCarry.ts";',
    'export * from "./app/game/hunterVisionV269.ts";',
    'export * from "./app/game/visionCanvas.ts";',
    'export * from "./app/game/modularWeapons.ts";',
    'export { CLAN_LEADER_TENTACLE_V264 } from "./app/game/hunterClanLeaderTentacleV266.ts";',
    'export { playerMissingLimbForBoneV1 } from "./app/game/playerProstheticsVisualV1.ts";',
    'export { hunterWeaponIsCarried } from "./app/game/systems/huntSystems.ts";',
    'export { resolveWeaponModelGameplay } from "./app/game/systems/weaponModelGameplay.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, format: "cjs", platform: "node", target: "es2022", jsx: "automatic", outfile, logLevel: "silent",
  plugins: [{ name: "native-skin-compositor-boundary", setup(builder) {
    builder.onResolve({ filter: /(?:^|\/)(PieceZoneLayerV148|HunterEquipmentColorLayer)(?:\.tsx)?$/ }, args => ({
      path: args.path.includes("HunterEquipmentColorLayer") ? "produced" : "native", namespace: "skin-composition",
    }));
    builder.onLoad({ filter: /.*/, namespace: "skin-composition" }, () => ({ loader: "js", contents:
      "export const records=[];export default function Composition(props){records.push(props);return props.base;}" }));
  } }],
});
// Keep one file-backed bundle. The actual component decides sources, models,
// placements and colors; only the final pixel-compositor boundary is recorded.
const api = (await import(pathToFileURL(outfile).href)).default;
const skinColors = id => ({ ...api.hunterWeaponSkinV5(id).colors });
const appearance = () => ({
  presetId: "custom", bodyMorphId: "classic", headStyleId: "reference", skinId: "ochre-mottle",
  biomaskId: "jungle", dreadStyleId: "classic", dreadTintId: "obsidian", armorStyleId: "classic",
  armorTintId: "bronze", trophyAdornmentId: "skull-spine", laserColorId: "crimson",
  chromaticsV113: api.normalizeHunterChromaticsV113({}),
  weaponSkinsV5: { wristblades: "field-patina", combistick: "clan-ochre", "smart-disc": "tempered-steel",
    "yautja-bow": "field-patina", netgun: "tempered-steel" },
});
function render(a, weaponId, extra = {}) {
  api.nativeRecords.length = 0; api.producedRecords.length = 0;
  const html = api.renderToStaticMarkup(api.createElement(api.HunterRigPreview, {
    appearance: a, armorId: "hunter", weaponIds: ["wristblades", weaponId], gearIds: ["netgun"],
    bladesExtended: true, aiming: true, ...extra,
  }));
  return { html, native: [...api.nativeRecords], produced: [...api.producedRecords] };
}
const slot = (records, name) => {
  const record = records.find(item => item.slot === name);
  assert.ok(record, `actual renderer emitted ${name}`);
  return record;
};

test("actual DOM native weapons, arrow and netgun receive their own skin without manual pigment", () => {
  const a = appearance();
  for (const facing of [-1, 1]) for (const weaponId of ["combistick", "smart-disc", "yautja-bow"]) {
    const records = render(a, weaponId, { facing }).native;
    assert.deepEqual(slot(records, `weapon-${weaponId}`).colors, skinColors(a.weaponSkinsV5[weaponId]));
    assert.deepEqual(slot(records, "blade-housing").colors, skinColors("field-patina"));
    assert.deepEqual(slot(records, "wristblades").colors, skinColors("field-patina"));
    assert.deepEqual(slot(records, "gear-netgun").colors, skinColors("tempered-steel"));
    if (weaponId === "yautja-bow") assert.deepEqual(slot(records, "weapon-arrow").colors, skinColors("field-patina"));
  }
});

test("manual native colors override skin zones on drawn blades, housing and carried weapons", () => {
  const a = appearance();
  a.piecesV146 = { wristblades: { primary: "#114488", secondary: null, accent: null, light: null },
    weapons: { primary: "#cc2244", secondary: null, accent: null, light: null } };
  const records = render(a, "combistick").native;
  for (const name of ["blade-housing", "wristblades"]) {
    assert.equal(slot(records, name).piece, "wristblades");
    assert.equal(slot(records, name).colors.primary, "#114488");
    assert.equal(slot(records, name).colors.secondary, skinColors("field-patina").secondary);
  }
  assert.equal(slot(records, "weapon-combistick").colors.primary, "#cc2244");
});

test("native mounted carry retains the held weapon skin and all source placements", () => {
  for (const weaponId of ["combistick", "smart-disc", "yautja-bow"]) for (const facing of [-1, 1]) {
    const a = appearance();
    const plain = { ...a, weaponSkinsV5: undefined };
    const before = slot(render(plain, weaponId, { facing, mountedCarry: true }).native, `weapon-mounted-carry-${weaponId}`);
    const after = slot(render(a, weaponId, { facing, mountedCarry: true }).native, `weapon-mounted-carry-${weaponId}`);
    assert.deepEqual(after.colors, skinColors(a.weaponSkinsV5[weaponId]));
    assert.equal(after.src, before.src);
    assert.deepEqual(after.placement, before.placement);
    assert.deepEqual(after.style, before.style, "skin cannot change carry depth, matrix or clipping");
  }
});

test("produced mounted carry keeps the exact selected visual and source-sized palette", () => {
  const a = appearance();
  const model = api.PRODUCED_ARSENAL.find(item => item.binding.id === "combistick");
  assert.ok(model);
  a.producedArsenalSelections = { combistick: model.id };
  for (const facing of [-1, 1]) {
    const frame = api.solveHunterRig({ pose: "idle", phase: 0, facing, aimAngle: 0 });
    const layers = api.mountedHunterCarryLayers(a, ["wristblades", "combistick"], frame);
    const expected = layers.find(layer => layer.equipmentId === "combistick");
    const visual = model.visuals.find(item => item.id === expected.assetId);
    const result = render(a, "combistick", { facing, mountedCarry: true, rigFrame: frame });
    const painted = slot(result.produced, "weapon-mounted-carry-combistick");
    assert.equal(painted.src, expected.src);
    assert.deepEqual(painted.placement, expected.placement);
    assert.deepEqual(painted.colors, api.producedArsenalZoneColors(a, visual));
    assert.equal(painted.style.transform, painted.base.props.style.transform);
    assert.equal(painted.style.zIndex, painted.base.props.style.zIndex);
    assert.ok(result.html.includes(`data-asset-id="${expected.assetId}"`));
  }
});

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["selectedHandWeapon", "applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer",
  "hunterBackWristTentacleV266", "hunterWeaponRecoilSecondsV285", "drawHunterHandWeapon", "drawHunterBeltLoadout"];
const declarations = names.map(name => ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name).getText(ast));
for (const name of ["HUNTER_HAND_WEAPON_PIVOT", "HUNTER_GEAR_SLOT_OFFSETS", "externalWeaponRecoilSecondsV285"]) {
  declarations.unshift(ast.statements.find(node => ts.isVariableStatement(node) &&
    node.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name)).getText(ast));
}
const compiled = ts.transpileModule(declarations.join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
class NativeImage { constructor(src) { this.src = src; this.naturalWidth = 256; this.naturalHeight = 384; } }
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const plain = value => JSON.parse(JSON.stringify(value));
function painter() {
  const colors = [], draws = [], stack = [];
  let matrix = identity();
  const context = {
    globalAlpha: .8, filter: "none",
    save() { stack.push({ matrix, alpha: this.globalAlpha, filter: this.filter }); },
    restore() { const old = stack.pop(); matrix = old.matrix; this.globalAlpha = old.alpha; this.filter = old.filter; },
    transform(a,b,c,d,e,f) { matrix = api.multiplyAffine(matrix, { a,b,c,d,e,f }); },
    translate(x,y) { this.transform(1,0,0,1,x,y); },
    rotate(angle) { this.transform(Math.cos(angle),Math.sin(angle),-Math.sin(angle),Math.cos(angle),0,0); },
    scale(x,y) { this.transform(x,0,0,y,0,0); },
    drawImage(image,x,y,width,height) { draws.push({ image, x,y,width,height, matrix: { ...matrix }, alpha: this.globalAlpha }); },
  };
  const runtime = runInNewContext(`${compiled}\n({${names.join(",")}})`, {
    ...api, HTMLImageElement: NativeImage,
    HUNTER_BIND_FRAME: api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 }),
    pieceCanvasSourceV148(image, zones, placement) {
      colors.push({ src: image.src, zones: plain(zones), placement: plain(placement ?? null) });
      return { src: image.src, painted: true };
    },
  });
  return { ...runtime, context, colors, draws };
}
const state = () => ({ player: { activeWeaponSlot: 1, weaponAmmo: [4,4], climbing: false, aiming: true,
  aimAngle: -.2, weaponCooldown: 0, melee: {} }, projectiles: [], trophyExtracting: false });

test("actual Canvas hand painter applies skin alone to native weapons and the nocked arrow without moving them", () => {
  for (const facing of [-1,1]) for (const weaponId of ["combistick", "smart-disc", "yautja-bow"]) {
    const a = appearance();
    const frame = api.solveHunterRig({ pose: "idle", phase: 0, facing, aimAngle: -.2 });
    const loadout = { armorId: "hunter", weaponIds: ["wristblades", weaponId], gearIds: [] };
    const assets = { hunterWeapons: Object.fromEntries(["combistick", "combistick-folded", "smart-disc", "yautja-bow", "arrow"]
      .map(id => [id, new NativeImage(`native:${id}`)])) };
    const baseline = painter(), painted = painter();
    baseline.drawHunterHandWeapon(baseline.context, state(), loadout, assets, frame, { ...a, weaponSkinsV5: undefined });
    painted.drawHunterHandWeapon(painted.context, state(), loadout, assets, frame, a);
    assert.equal(painted.colors.length, weaponId === "yautja-bow" ? 2 : 1);
    for (const call of painted.colors) assert.deepEqual(call.zones, skinColors(a.weaponSkinsV5[weaponId]));
    assert.deepEqual(painted.draws.map(draw => ({ ...draw, image: null })), baseline.draws.map(draw => ({ ...draw, image: null })));
    assert.deepEqual(painted.draws.map(({image})=>image.src), baseline.draws.map(({image})=>image.src));
  }
});

test("actual Canvas blade and netgun layers retain the right skin owner and manual priority", () => {
  const a = appearance();
  const frame = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  a.piecesV146 = { wristblades: { primary: "#445566", secondary: null, accent: null, light: null } };
  const blades = painter();
  for (const bone of ["armFrontLower", "armBackLower"]) blades.drawRegisteredLayer(blades.context,
    new NativeImage("native:blade-housing"), frame, bone, { pieceTint: { appearance: a, piece: "wristblades" } });
  assert.equal(blades.colors.length, 2);
  for (const call of blades.colors) {
    assert.equal(call.zones.primary, "#445566");
    assert.equal(call.zones.secondary, skinColors("field-patina").secondary);
  }
  const gear = painter();
  gear.drawHunterBeltLoadout(gear.context, { hunterGear: { netgun: new NativeImage("native:netgun") } }, frame,
    { armorId: "hunter", weaponIds: ["wristblades", "combistick"], gearIds: ["netgun"] }, a);
  assert.equal(gear.colors.length, 1);
  assert.deepEqual(gear.colors[0].zones, skinColors("tempered-steel"));
});
