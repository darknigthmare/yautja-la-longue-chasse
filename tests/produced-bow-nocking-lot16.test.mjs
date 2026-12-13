import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const { outputFiles } = await build({
  stdin: { contents: [
    'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
    'export { defaultSave } from "./app/game/save.ts";',
    'export * from "./app/game/playerProstheticsVisualV1.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export { hunterLasershotVisualV258, hunterLasershotImagesReadyV258, hunterLasershotRegistrationV258 } from "./app/game/hunterOfficialEquipmentArsenalV258.ts";',
    'export { CLAN_LEADER_TENTACLE_V264, producedArsenalWristOwnerV264 } from "./app/game/hunterClanLeaderTentacleV266.ts";',
    'export { clanLeaderShoulderMountV265 } from "./app/game/hunterClanLeaderTentacleV265.ts";',
    'export { userHunterSourceBitmapV1 } from "./app/game/userHunterSourceRectV1.ts";',
    'export { normalizeUserHunterVariant } from "./app/game/userHunterVariants.ts";',
    'export * from "./app/game/hunterEquipmentColors.ts";',
    'export * from "./app/game/hunterNativeColorCanvas.ts";',
    'export * from "./app/game/hunterRig.ts";',
    'export * from "./app/game/hunterNativeAccessories.ts";',
    'export * from "./app/game/hunterVisionV269.ts";',
    'export * from "./app/game/visionCanvas.ts";',
    'export * from "./app/game/modularWeapons.ts";',
    'export * from "./app/game/systems/modularWeaponMeleePose.ts";',
    'export * from "./app/game/systems/phgCrossboltV282.ts";',
    'export { resolveWeaponModelGameplay } from "./app/game/systems/weaponModelGameplay.ts";',
    'export { HUNTER_WEAPONS_V3 } from "./app/game/hunterVisuals.ts";',
    'export { hunterWeaponIsCarried, hunterWeaponUsesHandAim } from "./app/game/systems/huntSystems.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(require, loaded, loaded.exports);
const api = loaded.exports;
const source = readFileSync(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["HUNTER_HAND_WEAPON_PIVOT", "HUNTER_BIND_FRAME", "HUNTER_LOADOUT_ASSET_ROOT", "externalCrossboltLoadedV282", "hunterRegisteredAssetPath", "selectedHandWeapon",
  "hunterBackWristTentacleV266", "externalWeaponRecoilSecondsV285", "hunterWeaponRecoilSecondsV285", "hunterWeaponRecoilV285",
  "clamp", "applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer", "drawProducedArsenalLayer", "drawProducedHunterArsenal", "drawHunterHandWeapon"];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, name);
  return node.getText(ast);
});
const transpile = text => ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
// Execute the actual render functions and preload loop. Only unrelated colour
// processors are inactive; matrices, selection, draw calls and queues are real.
const runtime = runInNewContext(`${transpile(declarations.join("\n"))}\n({${names.join(",")}})`, {
  ...api, pieceZoneColorsV148: () => null,
});
const preloadLoops = [];
function findPreload(node) {
  if (ts.isForOfStatement(node) && node.statement.getText(ast).includes("assets.hunterWeapons.arrow")
    && node.statement.getText(ast).includes("selectedHandWeapon")) preloadLoops.push(node.getText(ast));
  ts.forEachChild(node, findPreload);
}
findPreload(ast);
assert.equal(preloadLoops.length, 1, "one real HuntCanvas hand-weapon preload loop");
const preloadCode = transpile(preloadLoops[0]);
const bind = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const pivot = { x: 218, y: 229 };
// Inspected visible working landmarks, not a claim of canonical dimensions.
const arrowNock = { x: 124, y: 229 };
const nativeString = { x: 368, y: 775 };
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const close = (actual, expected, tolerance = 1e-8, label = "value") =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${label}: ${actual} != ${expected}`);
function matrixClose(actual, expected, tolerance = 1e-8) {
  for (const key of ["a", "b", "c", "d", "e", "f"]) close(actual[key], expected[key], tolerance, key);
}
function rotationAround(point, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { a: cos, b: sin, c: -sin, d: cos,
    e: point.x - cos * point.x + sin * point.y, f: point.y - sin * point.x - cos * point.y };
}
function canvasRecorder() {
  let matrix = identity();
  const stack = [], draws = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; },
    transform(a, b, c, d, e, f) { matrix = api.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { this.transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(image, x, y, width, height) {
      draws.push({ image, matrix: api.multiplyAffine(matrix, {
        a: width / image.naturalWidth, b: 0, c: 0, d: height / image.naturalHeight, e: x, f: y,
      }) });
    },
  };
  return { context, draws };
}
function fixture(model = "yautja-bow-phg", overrides = {}) {
  const save = api.defaultSave("2026-12-05T12:00:00.000Z");
  const appearance = { ...save.appearance, producedArsenalSelections: model ? { "yautja-bow": model } : undefined };
  const visual = api.producedArsenalVisualFor(appearance, "yautja-bow");
  if (model) assert.ok(visual, "the received native bow must be installed before this test runs");
  const arrow = { id: "legacy-arrow", naturalWidth: 256, naturalHeight: 384 };
  const bow = visual ? { id: visual.id, naturalWidth: visual.width, naturalHeight: visual.height }
    : { id: "legacy-bow", naturalWidth: 256, naturalHeight: 384 };
  return {
    appearance, visual, arrow, bow, loadout: { ...save.loadout, weaponIds: ["wristblades", "yautja-bow"] },
    state: { projectiles: [], trophyExtracting: false, elapsed: 0,
      player: { activeWeaponSlot: 1, weaponAmmo: [-1, 6], climbing: false, aiming: true, aimAngle: 0,
        weaponCooldown: 0, melee: { phase: "idle" }, ...overrides } },
    assets: { hunterProducedArsenal: visual ? { [visual.id]: bow } : {}, hunterWeapons: { "yautja-bow": bow, arrow } },
  };
}
function render(f, input) {
  return renderToStaticMarkup(createElement(api.HunterRigPreview, {
    appearance: f.appearance, armorId: f.loadout.armorId, weaponIds: f.loadout.weaponIds, gearIds: [],
    aiming: f.state.player.aiming, aimAngle: f.state.player.aimAngle, ...input,
  }));
}
function layer(html, slot) {
  return html.match(new RegExp(`<img\\b[^>]*data-rig-slot="${slot}"[^>]*>`))?.[0];
}
function cssLayerMatrix(tag) {
  const parts = tag.match(/transform:translate\(([-\d.e]+)%, ([-\d.e]+)%\) matrix\(([^)]+)\)/);
  assert.ok(parts, tag);
  const [a, b, c, d] = parts[3].split(",").map(Number);
  return { a, b, c, d, e: Number(parts[1]) * 256 / 100, f: Number(parts[2]) * 384 / 100 };
}
function nativeSourceMatrix(html, visual) {
  const layer = html.match(/<span\b[^>]*data-rig-placement="produced-weapon-yautja-bow"[^>]*><img\b[^>]*>/);
  assert.ok(layer);
  const [outer, image] = layer[0].split("><img");
  const property = key => {
    const value = image.match(new RegExp(`(?:[;" ])${key}:([-\\d.e]+)%`));
    assert.ok(value, key);
    return Number(value[1]);
  };
  return api.multiplyAffine(cssLayerMatrix(outer), {
    a: property("width") * 256 / 100 / visual.width, b: 0, c: 0,
    d: property("height") * 384 / 100 / visual.height,
    e: property("left") * 256 / 100, f: property("top") * 384 / 100,
  });
}
function assertNockContact(arrowMatrix, bowMatrix, tolerance = 1e-8) {
  const nock = api.transformPoint(arrowMatrix, arrowNock);
  const string = api.transformPoint(bowMatrix, nativeString);
  const distance = Math.hypot(nock.x - string.x, nock.y - string.y);
  assert.ok(distance < tolerance, `nock-to-string distance ${distance} px exceeds ${tolerance}`);
}

test("LOT16 the native bow preview nocks the existing arrow only while aiming on both facings", () => {
  for (const facing of [-1, 1]) for (const localAim of [-0.6, 0, 0.6]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture("yautja-bow-phg", { aimAngle });
    const input = { pose: "idle", phase: 0.37, facing };
    const html = render(f, input);
    assert.ok(layer(html, "produced-weapon-yautja-bow"));
    assert.equal(layer(html, "weapon-yautja-bow"), undefined, "no legacy bow over the native image");
    const arrow = layer(html, "weapon-arrow");
    assert.ok(arrow, `native bow needs a nocked arrow: ${facing}/${localAim}`);
    assert.ok(arrow.includes(api.HUNTER_WEAPONS_V3.arrow));
    const frame = api.solveHunterRig({ ...input, aimAngle, handAimAngle: aimAngle });
    const hand = api.relativeBoneMatrix(frame, bind, "handFront");
    const expectedAim = api.multiplyAffine(hand,
      api.producedArsenalAimRegistration(hand, aimAngle, f.visual.registration.rigPivot));
    const arrowMatrix = cssLayerMatrix(arrow);
    for (const key of ["a", "b", "c", "d"]) close(arrowMatrix[key], expectedAim[key], 0.0005, key);
    assertNockContact(arrowMatrix, nativeSourceMatrix(html, f.visual), 0.002);
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    matrixClose(arrowMatrix, canvas.draws[1].matrix, 0.0005);
    f.state.player.aiming = false;
    assert.equal(layer(render(f, input), "weapon-arrow"), undefined, "resting preview does not show a loose arrow");
  }
});

test("LOT16 Canvas draws the native bow and existing arrow under the same hand aim without scaling the arrow as a PNG bow", () => {
  for (const facing of [-1, 1]) for (const localAim of [-0.6, 0.4]) for (const scale of [0.302083333333, 1.75]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture("yautja-bow-phg", { aimAngle });
    const frame = api.solveHunterRig({ pose: "run", phase: 0.37, facing, scale, worldX: 83, worldY: -51,
      rootRotation: 0.19, aimAngle, handAimAngle: aimAngle });
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 2);
    assert.strictEqual(canvas.draws[0].image, f.bow);
    assert.strictEqual(canvas.draws[1].image, f.arrow);
    const hand = api.relativeBoneMatrix(frame, bind, "handFront");
    const expected = api.multiplyAffine(hand, api.producedArsenalAimRegistration(hand, aimAngle, f.visual.registration.rigPivot));
    for (const key of ["a", "b", "c", "d"]) close(canvas.draws[1].matrix[key], expected[key], 1e-8, key);
    const fit = api.producedArsenalRigPlacement(f.visual);
    matrixClose(canvas.draws[0].matrix, api.multiplyAffine(expected, fit.sourceToRig));
    assertNockContact(canvas.draws[1].matrix, canvas.draws[0].matrix);
    close(Math.hypot(canvas.draws[1].matrix.a, canvas.draws[1].matrix.b), scale);
    close(canvas.draws[1].matrix.a / scale, Math.cos(aimAngle));
    close(canvas.draws[1].matrix.b / scale, Math.sin(aimAngle));
  }
});

test("LOT16 produced and legacy bows use the same aiming, cooldown and in-flight arrow visibility gates", () => {
  const states = [
    { aiming: false, cooldown: 0, projectile: null, shown: false },
    { aiming: true, cooldown: 0, projectile: null, shown: true },
    { aiming: false, cooldown: 0.08, projectile: null, shown: false },
    { aiming: false, cooldown: 0.09, projectile: null, shown: true },
    { aiming: true, cooldown: 0.2, projectile: { hostile: false, life: 1, weaponId: "yautja-bow" }, shown: false },
    { aiming: true, cooldown: 0.2, projectile: { hostile: false, life: 0, weaponId: "yautja-bow" }, shown: true },
    { aiming: true, cooldown: 0.2, projectile: { hostile: true, life: 1, weaponId: "yautja-bow" }, shown: true },
    { aiming: true, cooldown: 0.2, projectile: { hostile: false, life: 1, weaponId: "smart-disc" }, shown: true },
  ];
  for (const model of [undefined, "yautja-bow-phg"]) for (const state of states) {
    const f = fixture(model ?? null, { aiming: state.aiming, weaponCooldown: state.cooldown });
    if (state.projectile) f.state.projectiles.push(state.projectile);
    const before = structuredClone(f.state);
    const frame = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.filter(draw => draw.image === f.arrow).length, state.shown ? 1 : 0,
      `${model ?? "legacy"} ${JSON.stringify(state)}`);
    assert.deepEqual(f.state, before, "drawing must not mutate charge, ammunition, projectiles or cooldown");
  }
});

test("V285 native and legacy bows retain presentation recoil without modifying the real shot cooldown", () => {
  for (const model of [null, "yautja-bow-phg"]) for (const facing of [-1, 1]) {
    const f = fixture(model, { aiming: false, weaponCooldown: .68 });
    const frame = api.solveHunterRig({ pose: "idle", phase: 0, facing });
    const draw = (value, expected, label) => {
      if (value === undefined) runtime.externalWeaponRecoilSecondsV285.delete(f.state.player);
      else runtime.externalWeaponRecoilSecondsV285.set(f.state.player, value);
      const before = structuredClone(f.state), canvas = canvasRecorder();
      runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
      assert.equal(canvas.draws.filter(row => row.image === f.arrow).length, expected,
        `${model ?? "legacy"} facing ${facing}: ${label}`);
      assert.deepEqual(f.state, before, "the painter cannot change ammunition, projectiles, pose or the .68 s simulation timer");
      assert.equal(f.state.player.weaponCooldown, .68);
    };
    draw(.12, 1, "presentation recoil keeps the existing nocked-arrow guard without aiming");
    close(runtime.hunterWeaponRecoilV285(f.state.player), .96, 1e-10, "the same presentation seconds reach the modular recoil");
    draw(0, 0, "an explicit zero takes precedence over the nonzero gameplay timer");
    draw(.08, 0, "the original visibility threshold is strict");
    draw(.081, 1, "a presentation value above the threshold keeps the arrow");
    draw(undefined, 1, "removing the presentation snapshot restores the native timer fallback");
    f.state.projectiles.push({ hostile: false, life: 1, weaponId: "yautja-bow" });
    draw(.12, 0, "a real arrow in flight still suppresses the carried arrow");
    const other = fixture(model, { aiming: false, weaponCooldown: 0 }), canvas = canvasRecorder();
    const otherBefore = structuredClone(other.state);
    runtime.drawHunterHandWeapon(canvas.context, other.state, other.loadout, other.assets, frame, other.appearance);
    assert.equal(canvas.draws.filter(row => row.image === other.arrow).length, 0,
      "another player without a presentation snapshot cannot inherit recoil");
    assert.deepEqual(other.state, otherBefore);
    runtime.externalWeaponRecoilSecondsV285.delete(f.state.player);
  }
});

test("LOT16 the actual HuntCanvas preload keeps the arrow when a native bow replaces only the bow body", () => {
  for (const model of [null, "yautja-bow-phg"]) for (const slot of [0, 1]) {
    const f = fixture(model);
    f.loadout.weaponIds = slot === 0 ? ["yautja-bow", "wristblades"] : ["wristblades", "yautja-bow"];
    const queued = [];
    const assets = { hunterWeapons: {} };
    runInNewContext(preloadCode, {
      ...api, hunterRegisteredAssetPath: runtime.hunterRegisteredAssetPath,
      selectedHandWeapon: runtime.selectedHandWeapon, loadout: f.loadout, appearance: f.appearance, assets,
      queueImage(path, assign) { queued.push(path); assign({ source: path }); },
    });
    const arrowPath = runtime.hunterRegisteredAssetPath("weapons", "arrow");
    const bowPath = runtime.hunterRegisteredAssetPath("weapons", "yautja-bow");
    assert.equal(queued.filter(path => path === arrowPath).length, 1, `${model ?? "legacy"} slot ${slot}`);
    assert.equal(assets.hunterWeapons.arrow.source, arrowPath);
    assert.equal(queued.includes(bowPath), !model, "a native bow does not load an unused legacy bow body");
    assert.equal(Object.keys(assets.hunterWeapons).length, model ? 1 : 2);
  }
});

test("LOT16 the legacy bow and arrow retain their original two-sided aim transforms in both renderers", () => {
  for (const facing of [-1, 1]) for (const localAim of [-0.6, 0, 0.6]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture(null, { aimAngle });
    const input = { pose: "idle", phase: 0, facing };
    const frame = api.solveHunterRig({ ...input, aimAngle, handAimAngle: aimAngle });
    const expected = api.multiplyAffine(api.relativeBoneMatrix(frame, bind, "handFront"), rotationAround(pivot, localAim));
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 2);
    for (const draw of canvas.draws) matrixClose(draw.matrix, expected);
    const html = render(f, input);
    for (const slot of ["weapon-yautja-bow", "weapon-arrow"]) matrixClose(cssLayerMatrix(layer(html, slot)), expected, 0.0005);
    assert.equal(layer(html, "produced-weapon-yautja-bow"), undefined);
  }
});
