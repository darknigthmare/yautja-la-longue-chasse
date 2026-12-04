import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
const bundle = await build({
  stdin: { contents: `
    export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";
    export { defaultSave } from "./app/game/save.ts";
    export { WEAPONS, WEAPON_BY_ID } from "./app/game/data.ts";
    export { effectiveWeaponStats } from "./app/game/systems/arsenal.ts";
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/hunterRig.ts";
    export { hunterWeaponIsCarried, hunterWeaponUsesHandAim, hunterWeaponUsesWristAim, resolveHunterWeaponAttack } from "./app/game/systems/huntSystems.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const bind = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["HUNTER_HAND_WEAPON_PIVOT", "HUNTER_BIND_FRAME", "clamp", "selectedHandWeapon", "equippedWeapon",
  "applyAffine", "drawRegisteredLayer", "drawProducedArsenalLayer", "drawHunterHandWeapon", "drawHunterWristCannon",
  "hunterWeaponProjectileOrigin", "wristCannonActionBlocked", "wristCannonAimAngle", "solvePlayerRigFrame", "playerWeapon"];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, name); return node.getText(ast);
});
const code = ts.transpileModule(declarations.join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const runtime = runInNewContext(`${code}\n({${names.join(",")}})`, {
  ...m,
  // Cosmetic processing and field work are inactive for these uncolored weapon
  // layers; the real pose solver, bone matrices and Canvas transforms all run.
  pieceZoneColorsV148: () => null, currentHuntFieldWorkV112: () => null,
  forceDecloak() {}, announce() {}, queueSound() {}, emitNoise() {},
  ACHERON_VACUUM_MISSION: "other-mission",
});
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const determinant = q => q.a * q.d - q.b * q.c;
const vector = (q, v) => ({ x: q.a * v.x + q.c * v.y, y: q.b * v.x + q.d * v.y });
const point = (q, p) => m.transformPoint(q, p);
function close(actual, expected, tolerance = 1e-8, label = "value") {
  assert.ok(Math.abs(actual - expected) < tolerance, `${label}: ${actual} != ${expected}`);
}
function pointClose(actual, expected, tolerance = 1e-8, label = "point") {
  close(actual.x, expected.x, tolerance, `${label}.x`); close(actual.y, expected.y, tolerance, `${label}.y`);
}
function matrixClose(actual, expected, tolerance = 1e-8, label = "matrix") {
  for (const key of ["a", "b", "c", "d", "e", "f"]) close(actual[key], expected[key], tolerance, `${label}.${key}`);
}
function directionClose(direction, angle, tolerance = 1e-8) {
  const length = Math.hypot(direction.x, direction.y);
  close(direction.x / length, Math.cos(angle), tolerance, "aim X");
  close(direction.y / length, Math.sin(angle), tolerance, "aim Y");
}
function rotationAround(pivot, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { a: cos, b: sin, c: -sin, d: cos,
    e: pivot.x - cos * pivot.x + sin * pivot.y, f: pivot.y - sin * pivot.x - cos * pivot.y };
}

/** Record the matrix actually active when Canvas draws the native image. */
function canvasRecorder() {
  let matrix = identity();
  const stack = [], draws = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const cos = Math.cos(angle), sin = Math.sin(angle); this.transform(cos, sin, -sin, cos, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(image, x, y, width, height) {
      draws.push({ image, matrix: m.multiplyAffine(matrix, {
        a: width / image.naturalWidth, b: 0, c: 0, d: height / image.naturalHeight, e: x, f: y,
      }) });
    },
  };
  return { context, draws };
}

function fixture(weaponId, modelId, aiming = true, facing = 1, angle = 0) {
  const save = m.defaultSave("2026-12-04T10:00:00.000Z");
  const appearance = { ...save.appearance, producedArsenalSelections: modelId ? { [weaponId]: modelId } : undefined };
  const loadout = { ...save.loadout, weaponIds: ["wristblades", weaponId] };
  const inventory = { ...save.inventory, weaponUpgrades: Object.fromEntries(m.WEAPONS.map(weapon => [weapon.id, 0])) };
  const state = { elapsed: 0, phase: "target", trophyExtracting: false, trophyExtraction: 0, trophyVictory: null,
    projectiles: [], nextProjectileId: 1, screenShakeEnabled: false, energyWeaponsLocked: false,
    player: { x: 300, y: 350, width: 72, height: 116, grounded: true, climbing: false, velocityX: 0, velocityY: 0,
      aiming, facing, aimAngle: angle, activeWeaponSlot: 1, weaponAmmo: [-1, m.WEAPON_BY_ID[weaponId].ammo ?? -1],
      weaponCooldown: 0, weaponChargeSeconds: 0, energy: 100, stamina: 100, maskOn: true } };
  const visual = m.producedArsenalVisualFor(appearance, weaponId);
  const image = visual ? { id: visual.id, naturalWidth: visual.width, naturalHeight: visual.height }
    : { id: "legacy-bow", naturalWidth: 256, naturalHeight: 384 };
  const assets = { hunterProducedArsenal: visual ? { [visual.id]: image } : {}, hunterWeapons: { "yautja-bow": image, arrow: null } };
  return { state, loadout, inventory, appearance, visual, assets };
}
function previewMarkup(f, input) {
  return renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: f.appearance, armorId: f.loadout.armorId, weaponIds: f.loadout.weaponIds, gearIds: [],
    aiming: f.state.player.aiming, aimAngle: f.state.player.aimAngle, ...input,
  }));
}
function cssLayerMatrix(tag) {
  const transform = tag.match(/transform:translate\(([-\d.e]+)%, ([-\d.e]+)%\) matrix\(([^)]+)\)/);
  assert.ok(transform, tag);
  const [a, b, c, d] = transform[3].split(",").map(Number);
  return { a, b, c, d, e: Number(transform[1]) * 256 / 100, f: Number(transform[2]) * 384 / 100 };
}
function domSourceMatrix(markup, slot, visual) {
  const layer = markup.match(new RegExp(`<span\\b[^>]*data-rig-placement="${slot}"[^>]*><img\\b[^>]*>`));
  assert.ok(layer, slot);
  const [outer, image] = layer[0].split("><img");
  const property = key => {
    const value = image.match(new RegExp(`(?:[;" ])${key}:([-\\d.e]+)%`));
    assert.ok(value, `${slot}:${key}`); return Number(value[1]);
  };
  return m.multiplyAffine(cssLayerMatrix(outer), {
    a: property("width") * 256 / 100 / visual.width, b: 0, c: 0,
    d: property("height") * 384 / 100 / visual.height,
    e: property("left") * 256 / 100, f: property("top") * 384 / 100,
  });
}

test("native aim compensates real articulated hand rotation while preserving grip, scale and reflection", () => {
  const pivot = { x: 218, y: 229 };
  for (const facing of [-1, 1]) for (const localAim of [-1.2, -0.5, 0, 0.5, 1.1]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    for (const pose of ["idle", "run", "jump"]) for (const scale of [0.302083333333, 1.75]) {
      const frame = m.solveHunterRig({ pose, phase: 0.37, facing, scale, worldX: 83, worldY: -51,
        rootRotation: 0.19, aimAngle, handAimAngle: aimAngle });
      const hand = m.relativeBoneMatrix(frame, bind, "handFront");
      const aimed = m.multiplyAffine(hand, m.producedArsenalAimRegistration(hand, aimAngle, pivot));
      directionClose(vector(aimed, { x: 1, y: 0 }), aimAngle);
      pointClose(point(aimed, pivot), frame.anchors.handGrip);
      close(determinant(aimed), determinant(hand));
      close(Math.hypot(aimed.a, aimed.b), scale);
      close(Math.hypot(aimed.c, aimed.d), scale);
    }
  }
});

test("the actual DOM and Canvas agree on native firing axes and exact grips on both sides", () => {
  const entries = m.PRODUCED_ARSENAL.filter(entry =>
    ["rifle", "energy-rifle", "spear-gun", "grappling-hook"].includes(entry.binding.id));
  assert.equal(entries.length, 7);
  for (const entry of entries) for (const facing of [-1, 1]) for (const localAim of [-0.5, 0, 0.5]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture(entry.binding.id, entry.id, true, facing, aimAngle);
    const input = { pose: "idle", phase: 0, facing, aimAngle, handAimAngle: aimAngle };
    const frame = m.solveHunterRig(input), canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 1, entry.id);
    const actual = canvas.draws[0].matrix;
    const dom = domSourceMatrix(previewMarkup(f, input), `produced-weapon-${entry.binding.id}`, f.visual);
    const registered = m.producedArsenalRigPlacement(f.visual);
    const sourceForward = vector(m.invertAffine(registered.sourceToRig), { x: 1, y: 0 });
    directionClose(vector(actual, sourceForward), aimAngle);
    directionClose(vector(dom, sourceForward), aimAngle, 2e-6);
    pointClose(point(actual, f.visual.pivot), frame.anchors.handGrip);
    pointClose(point(dom, f.visual.pivot), frame.anchors.handGrip, 0.0005);
    matrixClose(dom, actual, 0.0005, entry.id);
  }
});

test("new ranged shots originate at the hand actually rendered, with or without aiming", () => {
  for (const weaponId of ["rifle", "energy-rifle", "spear-gun", "grappling-hook"]) {
    for (const aiming of [false, true]) for (const facing of [-1, 1]) {
      const aimAngle = facing > 0 ? -0.5 : Math.PI + 0.5;
      const f = fixture(weaponId, undefined, aiming, facing, aimAngle);
      const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, aiming ? aimAngle : undefined);
      const canvas = canvasRecorder();
      runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
      const renderedGrip = point(canvas.draws[0].matrix, f.visual.pivot);
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory);
      assert.equal(f.state.projectiles.length, 1);
      pointClose(f.state.projectiles[0], renderedGrip);
      pointClose(f.state.projectiles[0], frame.anchors.handGrip);
    }
  }
});

test("the authored legacy bow aim convention remains unchanged in both renderers", () => {
  for (const facing of [-1, 1]) for (const localAim of [-0.5, 0, 0.5]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture("yautja-bow", undefined, true, facing, aimAngle);
    const input = { pose: "idle", phase: 0, facing, aimAngle, handAimAngle: aimAngle };
    const frame = m.solveHunterRig(input), canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const expected = m.multiplyAffine(m.relativeBoneMatrix(frame, bind, "handFront"),
      rotationAround({ x: 218, y: 229 }, localAim));
    matrixClose(canvas.draws[0].matrix, expected);
    const dom = previewMarkup(f, input).match(/<img\b[^>]*data-rig-slot="weapon-yautja-bow"[^>]*>/);
    assert.ok(dom); matrixClose(cssLayerMatrix(dom[0]), expected, 0.0005);
  }
});

test("the Assassin cannon mounts to the forearm, retains its gauntlet and shares its exact muzzle with the shot", () => {
  for (const facing of [-1, 1]) for (const localAim of [-0.5, 0, 0.5]) for (const morph of ["classic", "super", "feral"]) {
    const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture("wrist-cannon", "assassin-wrist-cannon-neca", true, facing, aimAngle);
    f.appearance.bodyMorphId = morph;
    assert.equal(f.visual.registration.anchor, "wrist-cannon");
    assert.equal(runtime.selectedHandWeapon(f.loadout, 1), null);
    const input = { pose: "idle", phase: 0, facing, aimAngle, wristAimAngle: aimAngle };
    const frame = m.solveHunterRig(input), canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 0, "no cannon in a hand layer");
    runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 1);
    const actual = canvas.draws[0].matrix;
    const markup = previewMarkup(f, input);
    assert.match(markup, /data-rig-slot="gauntlet-base"/);
    assert.match(markup, /data-rig-slot="gauntlet-lid"/);
    assert.doesNotMatch(markup, /data-rig-slot="(?:produced-caster|caster-cannon|produced-weapon-wrist-cannon)"/);
    const dom = domSourceMatrix(markup, "produced-wrist-cannon", f.visual);
    matrixClose(dom, actual, 0.0005, `${morph}:${facing}:${localAim}`);
    directionClose(vector(actual, { x: -1, y: 0 }), aimAngle);
    const attachment = point(actual, f.visual.pivot);
    assert.ok(Math.hypot(attachment.x - frame.anchors.handGrip.x, attachment.y - frame.anchors.handGrip.y) > 10);
    assert.ok(Math.hypot(attachment.x - frame.anchors.muzzle.x, attachment.y - frame.anchors.muzzle.y) > 30);

    // The live world frame is scaled/translated, while the actual Canvas transform
    // and source mouth supply an independent expected firing origin.
    const worldFrame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, aimAngle);
    const worldCanvas = canvasRecorder();
    runtime.drawHunterWristCannon(worldCanvas.context, f.state, f.loadout, f.assets, worldFrame, f.appearance);
    const expectedMuzzle = point(worldCanvas.draws[0].matrix, f.visual.muzzle);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    assert.equal(f.state.projectiles.length, 1);
    pointClose(f.state.projectiles[0], expectedMuzzle);
    directionClose({ x: f.state.projectiles[0].velocityX, y: f.state.projectiles[0].velocityY }, aimAngle);
  }
});

test("wrist aim raises its own forearm and leaves the other arm and legacy hand pose unchanged", () => {
  const idle = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0.2 });
  const wrist = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0.2, wristAimAngle: -0.3 });
  for (const bone of ["armBackUpper", "armBackLower", "handBack"]) matrixClose(wrist.bones[bone], idle.bones[bone]);
  assert.notDeepEqual(wrist.bones.armFrontLower, idle.bones.armFrontLower);
  const hand = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0.2, handAimAngle: 0.4 });
  const both = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0.2, handAimAngle: 0.4, wristAimAngle: -0.3 });
  for (const bone of ["armBackUpper", "armBackLower", "handBack", "armFrontLower"]) matrixClose(both.bones[bone], hand.bones[bone]);
  for (const pose of ["climb", "extract"]) {
    const normal = m.solveHunterRig({ pose, facing: 1, phase: 0.2 });
    const blocked = m.solveHunterRig({ pose, facing: 1, phase: 0.2, wristAimAngle: -0.3 });
    for (const bone of ["armFrontUpper", "armFrontLower", "handFront", "armBackLower"]) {
      matrixClose(blocked.bones[bone], normal.bones[bone]);
    }
  }
});

test("the mounted cannon follows the resting/climbing/extracting arm instead of residual aim", () => {
  for (const pose of ["idle", "climb", "extract"]) for (const facing of [-1, 1]) {
    const f = fixture("wrist-cannon", "assassin-wrist-cannon-neca", pose !== "idle", facing, -0.4);
    f.state.player.climbing = pose === "climb";
    f.state.trophyExtracting = pose === "extract";
    assert.equal(runtime.wristCannonAimAngle(f.state), undefined);
    const frame = m.solveHunterRig({ pose, facing, phase: 0 });
    const canvas = canvasRecorder();
    runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 1, "the weapon remains physically mounted");
    f.state.player.aimAngle = 1.1;
    runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    matrixClose(canvas.draws[0].matrix, canvas.draws[1].matrix);
    const markup = previewMarkup(f, { pose, phase: 0, facing });
    matrixClose(domSourceMatrix(markup, "produced-wrist-cannon", f.visual), canvas.draws[1].matrix, 0.0005);
    assert.match(markup, /data-rig-slot="gauntlet-base"/);
    if (pose !== "idle") {
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.equal(f.state.projectiles.length, 0);
      assert.equal(f.state.player.energy, 100);
    }
  }
  const f = fixture("wrist-cannon", "assassin-wrist-cannon-neca", false, 1, -0.4);
  assert.equal(runtime.wristCannonAimAngle(f.state), undefined);
  runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
  assert.equal(f.state.projectiles.length, 1, "hip fire briefly presents the cannon");
  assert.equal(runtime.wristCannonAimAngle(f.state), -0.4);
  const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, runtime.wristCannonAimAngle(f.state));
  const canvas = canvasRecorder();
  runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
  pointClose(f.state.projectiles[0], point(canvas.draws[0].matrix, f.visual.muzzle));
  f.state.player.wristCannonFirePoseSeconds = 0;
  assert.equal(runtime.wristCannonAimAngle(f.state), undefined);
});
