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
const rawCatalogue = JSON.parse(await readFile(root + "app/game/data/producedArsenal.json", "utf8"));
const HISTORICAL_FIREARMS = ["ahab-engineer-gun", "broken-tusk-rifle-neca", "emissary-neca-rifle",
  "feral-spear-gun-neca", "fugitive-lab-rifle-neca", "scarface-spear-gun", "handheld-plasma-caster-phg"];
const COLLECTION_CANNONS = ["user-series03-bronze-engraved-equipment-weapon-3", "user-series03-green-chitin-warrior-equipment-weapon-1"];
const EQUIPMENT_BODY_ID = "ref01-comic-blue-dreads";
const REQUIRED_FIREARMS_V251 = [...HISTORICAL_FIREARMS, "emissary2-neca-rifle-view"];
const bundle = await build({
  stdin: { contents: `
    export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";
    export { defaultSave, normalizeSave } from "./app/game/save.ts";
    export * from "./app/game/hunterOfficialArsenalReferencesV263.ts";
    export * from "./app/game/hunterOfficialArsenalReferencesV264.ts";
    export * from "./app/game/hunterClanLeaderTentacleV266.ts";
    export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";
    export { applyHunterOfficialVariantV181 } from "./app/game/hunterOfficialVariantsV181.ts";
    export { WEAPONS, WEAPON_BY_ID, HUNT_HONOR_CODE } from "./app/game/data.ts";
    export { effectiveWeaponStats } from "./app/game/systems/arsenal.ts";
    export * from "./app/game/playerProstheticsVisualV1.ts";
    export * from "./app/game/biomaskPresentationV1.ts";
    export { biomaskWornV1 } from "./app/game/systems/biomaskLifecycleV1.ts";
    export { biomaskInspectionAllowsUserSlotV1 } from "./app/game/hunterBiomaskInspectionV1.ts";
    export * from "./app/game/hunterVisuals.ts";
    export * from "./app/game/hunterOfficialEquipmentV258.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/hunterEquipmentReadinessV258.ts";
    export * from "./app/game/hunterMuzzleFlashV258.ts";
    export * from "./app/game/feralMedicompV258.ts";
    export * from "./app/game/systems/huntTrophyVictoryV282.ts";
    export { carriedFieldSpecimensV112 } from "./app/game/systems/fieldStashV112.ts";
    export * from "./app/game/systems/weaponModelGameplay.ts";
    export { stepHuntPlasmaLock } from "./app/game/systems/huntPlasmaTargeting.ts";
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/hunterClanLeaderTentacleV265.ts";
    export * from "./app/game/modularWeapons.ts";
    export * from "./app/game/systems/modularWeaponMeleePose.ts";
    export * from "./app/game/systems/phgCrossboltV282.ts";
    export { createHuntMeleeState } from "./app/game/systems/huntMeleeCombat.ts";
    export * from "./app/game/hunterGoldenAngelScabbardV252.ts";
    export * from "./app/game/hunterFeralBackpackV253.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/hunterOfficialEquipmentV258.ts";
    export * from "./app/game/hunterEquipmentReadinessV258.ts";
    export * from "./app/game/hunterKneeGuardsV259.ts";
    export * from "./app/game/hunterMuzzleFlashV258.ts";
    export * from "./app/game/userHunterVariants.ts";
    export * from "./app/game/hunterRig.ts";
    export { hunterWristbladeRegistrationMatrix } from "./app/game/hunterVisuals.ts";
    export * from "./app/game/hunterNativeAccessories.ts";
    export * from "./app/game/hunterVisionV269.ts";
    export * from "./app/game/visionCanvas.ts";
    export * from "./app/game/hunterEquipmentColors.ts";
    export * from "./app/game/hunterNativeColorCanvas.ts";
    export * from "./app/game/hunterPieceZonesV148.ts";
    export * from "./app/game/hunterCasterColorsV188.ts";
    export * from "./app/game/hunterAssembliesV188.ts";
    export * from "./app/game/systems/huntCasterMotionV1.ts";
    export * from "./app/game/userHunterColors.ts";
    export * from "./app/game/hunterLeapPose.ts";
    export { predatorLeapState } from "./app/game/systems/predatorLeapHunt.ts";
    export * from "./app/game/systems/medicompPresentationV270.ts";
    export * from "./app/game/systems/huntFieldPresentationV112.ts";
    export * from "./app/game/systems/huntFieldworkPresentationV272.ts";
    export * from "./app/game/systems/huntFieldworkPresentationV281.ts";
    export * from "./app/game/systems/huntCarcassCarryPresentationV278.ts";
    export { describeSuspendedCorpseV270 } from "./app/game/systems/huntRitualPresentationV270.ts";
    export { huntBloodProfileV270 } from "./app/game/systems/huntBloodV270.ts";
    export { ecologyV8EnemyForId } from "./app/game/ecologyV8.ts";
    export { enemyV7ForId } from "./app/game/enemyRosterV7.ts";
    export * from "./app/game/systems/huntSuspensionPresentationV271.ts";
    export { carcassSupportsForWorldV112 } from "./app/game/systems/carcassSupportsV112.ts";
    export { buildHuntFieldGadgetContextV1 } from "./app/game/huntFieldGadgetBridgeV1.ts";
    export { flayingToolWorkMultiplierV112, toolConditionAfterUsesV112 } from "./app/game/systems/harvestInventoryV112.ts";
    export { riteOperationSecondsV77 } from "./app/game/systems/ritesOfHuntV77.ts";
    export { trophyVictoryPose } from "./app/game/systems/trophyRitual.ts";
    export * from "./app/game/systems/huntScoutV1.ts";
    export * from "./app/game/huntScoutRenderingV1.ts";
    export * from "./app/game/huntSupportArtV1.ts";
    export { cloakDisturbanceSecondsV1 } from "./app/game/systems/huntCodeV1.ts";
    export { bindHunterMask, pulseHunterMask, sampleHuntFace } from "./app/game/huntFacePerformance.ts";
    export * from "./app/game/hunterDreadAdornmentsV264.ts";
    export { userHunterSourceBitmapV1 } from "./app/game/userHunterSourceRectV1.ts";
    export { normalizeYautjaEffectsPreferences } from "./app/game/biomaskStealthEffectsV267.ts";
    export { hunterWeaponIsCarried, hunterWeaponUsesHandAim, hunterWeaponUsesWristAim, hunterWeaponChargeRatio, resolveHunterWeaponAttack } from "./app/game/systems/huntSystems.ts";
    export { PILOT_MISSION_ID, OSERIS_VERTICAL_BOUNDS } from "./app/game/systems/metroidvaniaPilot.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
function nativeEntriesFor(families, requiredIds) {
  const entries = m.PRODUCED_ARSENAL.filter(entry => entry.binding.kind === "weapon" && families.includes(entry.binding.id));
  const ids = entries.map(entry => entry.id).sort();
  for (const id of requiredIds) assert.ok(ids.includes(id), `Historical model ${id} must remain covered`);
  const installed = rawCatalogue.entries.filter(entry => entry.binding.kind === "weapon" && families.includes(entry.binding.id))
    .map(entry => entry.id).sort();
  assert.deepEqual(ids, installed, "Every installed native model must enter the real rendering and firing tests");
  return entries;
}
const bind = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["HUNTER_HAND_WEAPON_PIVOT", "HUNTER_BIND_FRAME", "externalHunterFrames", "huntCasterAssetBanksV1", "externalCrossboltLoadedV282", "clamp", "selectedHandWeapon", "equippedWeapon",
  "externalWeaponRecoilSecondsV285", "hunterWeaponRecoilSecondsV285", "hunterWeaponRecoilV285",
  "applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer", "drawProducedArsenalLayer", "drawProducedHunterArsenal",
  "drawPlayerProstheticArmV1", "readyHuntOfficialEquipmentV258", "huntLasershotHandReadyV258", "currentFieldTrophyVictoryV282",
  "hunterBackWristTentacleV266", "drawHunterHandWeapon", "drawHunterWristCannon", "drawHunterWeaponMechanisms", "distance",
  "huntFieldWorkSourceV281", "currentHuntFieldWorkV112", "currentHuntSuspensionV271", "currentHuntCarcassCarryV278", "currentHuntFieldGadgetWorkV1", "huntCloakDisturbance", "disturbCloak",
  "hunterBiomaskWornV1", "hunterBiomaskAttachmentV1", "huntBiomaskDamageSourceV5", "drawUserHunterInHunt", "hunterInitialMaskState", "requestHunterMaskFlash", "hunterModelUsesWristAimV275", "hunterWeaponProjectileOrigin", "solveProducedWeaponAim", "wristCannonActionBlocked", "wristCannonAimAngle", "solvePlayerRigFrame", "solveIndependentShoulderWeaponRigV1", "drawHuntCasterEmissionV1", "nativeFpsRangedGestureV1", "playerWeapon", "updateAimState"];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, name); return node.getText(ast);
});
// The scout now belongs to the world pass, not the hunter's forearm pass.
// Execute that exact loop with the real support renderer and simulation state.
const scoutLoops = [];
function collectScoutLoop(node) {
  if (ts.isForOfStatement(node) && node.statement.getText(ast).includes("drawHuntScoutV1(")) scoutLoops.push(node);
  ts.forEachChild(node, collectScoutLoop);
}
// The FPS projects its own scouts and observations in a different pass.
const worldPass = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "renderGame");
assert.ok(worldPass?.body, "production renderGame body");
collectScoutLoop(worldPass.body);
assert.equal(scoutLoops.length, 1, "one production world scout dispatch");
const scoutDispatch = `function drawNativeHuntScouts(context, state, assets) { ${scoutLoops[0].getText(ast)} }`;
const code = ts.transpileModule([...declarations, scoutDispatch].join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const runtime = runInNewContext(`${code}\n({${names.join(",")},drawNativeHuntScouts})`, {
  ...m,
  // Body raster and belt drawing are observation boundaries in this weapon
  // suite. Vision, colour descriptors, field work and pose helpers stay native.
  drawPaintedUserHunterLayerV251(context, image) { context.drawUserVariant?.(image); },
  // The head now has its own rasterizer. Preserve its place in the same body trace.
  drawUserHunterFaceV264(context, image) { context.drawUserVariant?.(image); },
  drawHunterBeltLoadout() {},
  isHeld: (input, action) => input.held.has(action),
  forceDecloak() {}, announce() {}, queueSound() {}, emitNoise() {},
  ACHERON_VACUUM_MISSION: "other-mission",
  huntStructuralBarrierV94: () => false, sweptProjectileImpactTime: () => null,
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
function directionClose(direction, angle, tolerance = 1e-8, label = "aim") {
  const length = Math.hypot(direction.x, direction.y);
  close(direction.x / length, Math.cos(angle), tolerance, `${label} X`);
  close(direction.y / length, Math.sin(angle), tolerance, `${label} Y`);
}
function rotationAround(pivot, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { a: cos, b: sin, c: -sin, d: cos,
    e: pivot.x - cos * pivot.x + sin * pivot.y, f: pivot.y - sin * pivot.x - cos * pivot.y };
}

/** Record the matrix actually active when Canvas draws the native image. */
function canvasRecorder() {
  let matrix = identity();
  const stack = [], draws = [], events = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; this.globalAlpha = saved.alpha; },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const cos = Math.cos(angle), sin = Math.sin(angle); this.transform(cos, sin, -sin, cos, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawUserVariant(image) { events.push({ kind: "body", image }); },
    drawImage(image, ...args) {
      let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;
      let x, y, width = sw, height = sh;
      if (args.length === 2) [x, y] = args;
      else if (args.length === 4) [x, y, width, height] = args;
      else { assert.equal(args.length, 8, "a Canvas source crop keeps all eight coordinates");
        [sx, sy, sw, sh, x, y, width, height] = args; }
      events.push({ kind: "image", image });
      draws.push({ image, matrix: m.multiplyAffine(matrix, {
        a: width / sw, b: 0, c: 0, d: height / sh, e: x - sx * width / sw, f: y - sy * height / sh,
      }) });
    },
  };
  return { context, draws, events };
}

function fixture(weaponId, modelId, aiming = true, facing = 1, angle = 0) {
  const save = m.defaultSave("2026-12-04T10:00:00.000Z");
  const appearance = { ...save.appearance, producedArsenalSelections: modelId ? { [weaponId]: modelId } : undefined };
  const loadout = { ...save.loadout, weaponIds: ["wristblades", weaponId] };
  const inventory = { ...save.inventory, weaponUpgrades: Object.fromEntries(m.WEAPONS.map(weapon => [weapon.id, 0])) };
  const state = { elapsed: 0, phase: "target", trophyExtracting: false, trophyExtraction: 0, trophyVictory: null,
    projectiles: [], nextProjectileId: 1, screenShakeEnabled: false, energyWeaponsLocked: false,
    world: { missionId: "ordinary", width: 2000, floorY: 700, platforms: [], covers: [], climbables: [] }, brokenPillarIds: new Set(),
    player: { x: 300, y: 350, width: 72, height: 116, grounded: true, climbing: false, velocityX: 0, velocityY: 0,
      aiming, facing, aimAngle: angle, activeWeaponSlot: 1, weaponAmmo: [-1, m.weaponModelAmmunitionCapacity(weaponId, modelId, m.WEAPON_BY_ID[weaponId].ammo) ?? -1],
      weaponCooldown: 0, weaponChargeSeconds: 0, energy: 100, stamina: 100, maskOn: true,
      melee: m.createHuntMeleeState() } };
  const visual = m.producedArsenalVisualFor(appearance, weaponId);
  const image = visual ? { id: visual.id, naturalWidth: visual.width, naturalHeight: visual.height }
    : { id: "legacy-bow", naturalWidth: 256, naturalHeight: 384 };
  const assets = { hunterProducedArsenal: visual ? { [visual.id]: image } : {}, hunterWeapons: { "yautja-bow": image, arrow: null } };
  runtime.huntCasterAssetBanksV1.set(state, assets);
  return { state, loadout, inventory, appearance, visual, assets };
}
/** Populate the actual native part slots: these cases must never pass through the master fallback. */
function loadNativeParts(f) {
  const kit = m.modularWeaponKit(f.visual.id);
  assert.ok(kit, `${f.visual.id}: the modular continuation must be installed`);
  for (const part of kit.parts) f.assets.hunterProducedArsenal[part.src] = {
    id: part.src, naturalWidth: part.sourceRect.width, naturalHeight: part.sourceRect.height,
  };
  return kit;
}

/** Recover source coordinates independently from every crop drawn by the production painter. */
function fixedAssemblyMatrix(draws, f, markup, slot) {
  const kit = m.modularWeaponKit(f.visual.id);
  assert.ok(kit);
  assert.equal(draws.length, kit.parts.length, `${kit.id}: every piece drawn once, without the master`);
  assert.deepEqual(draws.map(draw => draw.image.id).sort(), kit.parts.map(part => part.src).sort());
  let sourceMatrix;
  for (const part of kit.parts) {
    assert.equal(part.joint.type, "fixed", `${kit.id}: this test only claims a fixed native assembly`);
    const drawn = draws.find(draw => draw.image.id === part.src);
    const restored = m.multiplyAffine(drawn.matrix,
      { a: 1, b: 0, c: 0, d: 1, e: -part.sourceRect.x, f: -part.sourceRect.y });
    if (sourceMatrix) matrixClose(restored, sourceMatrix, 1e-8, `${kit.id}:${part.id}: native master coordinates`);
    else sourceMatrix = restored;
    if (markup) {
      const dom = domSourceMatrix(markup, `${slot}-${part.id}`,
        { id: part.src, width: part.sourceRect.width, height: part.sourceRect.height });
      matrixClose(dom, drawn.matrix, 0.0005, `${kit.id}:${f.renderCaseLabel ?? ""}:${part.id}: DOM and Canvas crop transforms`);
    }
  }
  return sourceMatrix;
}

function cannonOwnerAppearance(appearance, entry) {
  const variants = m.USER_HUNTER_VARIANTS.filter(item => item.weaponEntryIds.includes(entry.id));
  const collections = m.USER_HUNTER_ACCESSORY_COLLECTIONS.filter(item => item.weaponEntryIds?.includes(entry.id));
  assert.equal(variants.length + collections.length, 1, `${entry.id}: exactly one native owner`);
  const collection = collections[0];
  const variant = variants[0] ?? m.userHunterVariantById(EQUIPMENT_BODY_ID);
  assert.ok(variant, `${entry.id}: an existing native body must be available`);
  appearance = m.selectUserHunterVariant(appearance, variant.id);
  if (collection) {
    const body = m.userHunterVariantParts(appearance).filter(part => !part.removable);
    assert.equal(body.length, 15, `${entry.id}: borrow all native body segments`);
    for (const part of m.userHunterVariantParts(appearance).filter(part => part.removable)) {
      appearance = m.selectUserHunterPart(appearance, part.slot, null);
    }
    const equipment = m.USER_HUNTER_PARTS.filter(part => part.variantId === collection.id);
    assert.ok(equipment.length > 0, `${entry.id}: collection equipment must be present`);
    for (const part of equipment) {
      assert.ok(part.removable && !m.USER_HUNTER_BODY_SLOTS.includes(part.slot), part.id);
      appearance = m.selectUserHunterPart(appearance, part.slot, part.id);
    }
    const selected = m.userHunterVariantParts(appearance);
    assert.deepEqual(selected.filter(part => !part.removable).map(part => part.id).sort(), body.map(part => part.id).sort());
    assert.deepEqual(selected.filter(part => part.removable).map(part => part.id).sort(), equipment.map(part => part.id).sort());
    assert.equal(appearance.userVariant.variantId, EQUIPMENT_BODY_ID, "Equipment does not create its own body preset");
  }
  return { appearance, variant, collection };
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
  const kit = m.modularWeaponKit(visual.id);
  if (kit) {
    const rootPart = kit.parts.find(part => !part.parentId && part.joint.type === "fixed");
    assert.ok(rootPart, `${slot}: a fixed assembly root must retain the master coordinate system`);
    const partVisual = { id: rootPart.src, width: rootPart.sourceRect.width, height: rootPart.sourceRect.height };
    const part = domSourceMatrix(markup, `${slot}-${rootPart.id}`, partVisual);
    return m.multiplyAffine(part, { a: 1, b: 0, c: 0, d: 1, e: -rootPart.sourceRect.x, f: -rootPart.sourceRect.y });
  }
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

test("the actual DOM and Canvas agree on native firing axes and exact grips on both sides", t => {
  const entries = nativeEntriesFor(["rifle", "energy-rifle", "spear-gun", "grappling-hook", "yautja-bow"],
    [...REQUIRED_FIREARMS_V251, "lasershot-grappling-hook-neca", "yautja-bow-phg", "handheld-plasma-caster-phg"]);
  t.diagnostic(`${entries.length} installed native models, including every historical firearm and grapple`);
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
    // This native pistol visibly points left; verify that its declared flip
    // really brings that source axis forward instead of trusting registration.
    const sourceForward = f.visual.id === "user-ref06-polearm-partner-weapon-2"
      ? { x: -1, y: 0 } : f.visual.id === "emissary2-rifle-packout-view-neca"
      ? { x: 0, y: -1 } : vector(m.invertAffine(registered.sourceToRig), { x: 1, y: 0 });
    directionClose(vector(actual, sourceForward), aimAngle, 1e-8, `${entry.id}/Canvas`);
    directionClose(vector(dom, sourceForward), aimAngle, 2e-6, `${entry.id}/DOM`);
    const cannon = m.relativeBoneMatrix(frame, bind, "casterCannon");
    const pivot = f.visual.registration.anchor === "shoulder-cannon"
      ? point(m.multiplyAffine(cannon, m.producedArsenalCasterRegistration(f.visual, cannon,
          m.relativeBoneMatrix(frame, bind, m.producedArsenalCasterShoulderBone(f.visual)))), f.visual.registration.rigPivot)
      : frame.anchors.handGrip;
    pointClose(point(actual, f.visual.pivot), pivot);
    pointClose(point(dom, f.visual.pivot), pivot, 0.0005);
    matrixClose(dom, actual, 0.0005, entry.id);
  }
});

test("each produced rifle fires from its visible native launch point across aim, facing and body scale", t => {
  const entries = nativeEntriesFor(["rifle", "energy-rifle", "spear-gun"], REQUIRED_FIREARMS_V251);
  t.diagnostic(`${entries.length} installed firearms tested across aim, facing and body scale`);
  for (const entry of entries) {
    for (const aiming of [false, true]) for (const facing of [-1, 1])
      for (const localAim of [-0.65, 0, 0.65]) for (const height of [96, 153.6]) {
      const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
      const f = fixture(entry.binding.id, entry.id, aiming, facing, aimAngle);
      f.state.player.height = height;
      assert.ok(f.visual.muzzle, entry.id);
      const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, aiming ? aimAngle : undefined);
      const canvas = canvasRecorder();
      runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
      const renderedMuzzle = point(canvas.draws[0].matrix, f.visual.muzzle);
      assert.ok(Math.hypot(renderedMuzzle.x - frame.anchors.handGrip.x,
        renderedMuzzle.y - frame.anchors.handGrip.y) > 3, `${entry.id}: launch point is beyond the hand`);
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.equal(f.state.projectiles.length, 1);
      pointClose(f.state.projectiles[0], renderedMuzzle, 1e-8, `${entry.id}:${aiming}:${facing}:${localAim}:${height}`);
      directionClose({ x: f.state.projectiles[0].velocityX, y: f.state.projectiles[0].velocityY }, aimAngle);
    }
  }
});

test("City's underside stays on the generic yoke in actual DOM and Canvas without stretching its fixed pieces", t => {
  let cases = 0;
  for (const morphology of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"])
    for (const facing of [-1, 1]) for (const pose of ["idle", "run", "jump"])
      for (const localAim of [-.6, 0, .6]) for (const scale of [.5, 1.4]) {
        const angle = facing > 0 ? localAim : Math.PI - localAim;
        const f = fixture("plasma-caster", "city-plasma-caster", true, facing, angle);
        f.appearance = m.applyHunterMorphologyProfileV185(f.appearance, morphology);
        f.renderCaseLabel = `${morphology}:${pose}:${facing}:${localAim}:${scale}`;
        loadNativeParts(f);
        const input = { pose, phase: .37, facing, scale, worldX: 83, worldY: -51, aimAngle: angle };
        const frame = m.retargetUserHunterRigFrame(f.appearance, m.solveHunterRig(input)), canvas = canvasRecorder();
        runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
        const markup = previewMarkup(f, { rigFrame: frame });
        const actual = fixedAssemblyMatrix(canvas.draws, f, markup, "produced-caster");
        pointClose(point(actual, f.visual.pivot), point(frame.bones.casterYoke, { x: 0, y: 0 }), 1e-8,
          `${morphology}:${pose}:${facing}: native underside on yoke`);
        close(Math.hypot(actual.a, actual.b), scale * 95 / 1472);
        close(Math.hypot(actual.c, actual.d), scale * 95 / 1472);
        directionClose(vector(actual, { x: 1, y: 0 }), angle);
        assert.equal(m.producedArsenalCasterIncludesMount(f.visual), false);
        cases++;
      }
  t.diagnostic(`${cases} actual DOM/Canvas poses across three morphologies, both facings, three aims and two scales`);
});

test("City V261's short mounting shoe and visible aperture agree in actual DOM, Canvas and targeting", t => {
  let cases = 0;
  for (const morphology of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"])
    for (const facing of [-1, 1]) for (const pose of ["idle", "run", "climb"])
      for (const localAim of [-.6, 0, .6]) for (const scale of [.5, 1.4]) {
        const angle = facing > 0 ? localAim : Math.PI - localAim;
        const f = fixture("plasma-caster", "city-neca-short-mount-study-v261", true, facing, angle);
        f.appearance = m.applyHunterMorphologyProfileV185(f.appearance, morphology);
        f.renderCaseLabel = `${morphology}:${pose}:${facing}:${localAim}:${scale}`;
        loadNativeParts(f);
        const frame = m.retargetUserHunterRigFrame(f.appearance,
          m.solveHunterRig({ pose, phase: .37, facing, scale, worldX: 83, worldY: -51, aimAngle: angle }));
        const canvas = canvasRecorder();
        runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
        const markup = previewMarkup(f, { rigFrame: frame });
        const actual = fixedAssemblyMatrix(canvas.draws, f, markup, "produced-caster");
        const shoulder = frame.bones[m.producedArsenalCasterShoulderBone(f.visual)];
        pointClose(point(actual, f.visual.pivot), { x: shoulder.e, y: shoulder.f }, 1e-8,
          `${f.renderCaseLabel}: mounting shoe on anatomical shoulder`);
        close(Math.hypot(actual.a, actual.b), scale * 95 / 1190);
        close(Math.hypot(actual.c, actual.d), scale * 95 / 1190);
        pointClose(runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", angle, f.appearance),
          point(actual, f.visual.muzzle), 1e-8, "the rendered oblong aperture owns the launch point");
        directionClose(vector(actual, { x: 1, y: 0 }), angle);
        assert.doesNotMatch(markup, /data-rig-slot="caster-(?:mount|upper-arm|lower-arm|yoke)"/);
        cases++;
      }
  t.diagnostic(`${cases} actual City V261 DOM/Canvas poses with one complete short mount and no generic duplicate`);
});

test("each native shoulder cannon fires from the muzzle actually drawn on the articulated cannon", t => {
  const required = ["jungle-plasmacaster", "boar-removable-shoulder-cannon-neca"];
  const entries = nativeEntriesFor(["plasma-caster"], required).filter(entry =>
    m.producedArsenalVisualFor({ producedArsenalSelections: { "plasma-caster": entry.id } }, "plasma-caster")?.muzzle);
  for (const id of required) assert.ok(entries.some(entry => entry.id === id), `${id}: inspected muzzle cannot be filtered out`);
  assert.ok(entries.length > 0);
  t.diagnostic(`${entries.length} native shoulder cannons with authored muzzles`);
  for (const entry of entries) for (const facing of [-1, 1]) for (const localAim of [-.6, 0, .6]) {
    const angle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture("plasma-caster", entry.id, true, facing, angle);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    const frame = runtime.solvePlayerRigFrame(f.state);
    const canvas = canvasRecorder();
    runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
    const nativeMuzzle = point(canvas.draws[0].matrix, f.visual.muzzle);
    const profile = m.resolveWeaponModelGameplay("plasma-caster", entry.id);
    assert.equal(f.state.projectiles.length, profile.burstCount);
    for (const [index, shot] of f.state.projectiles.entries()) {
      pointClose(shot, nativeMuzzle, 1e-8, `${entry.id}:${facing}:${localAim}:${index}`);
      directionClose({x:shot.velocityX,y:shot.velocityY}, angle);
      close(shot.launchDelaySeconds ?? 0, index * profile.burstIntervalSeconds);
    }
  }
  const legacy = fixture("plasma-caster", undefined);
  const frame = runtime.solvePlayerRigFrame(legacy.state);
  pointClose(runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", 0, legacy.appearance), frame.anchors.muzzle);
});

test("Jungle and Boar shots leave the inspected source openings and retain the selected model", () => {
  // Independent visual observations on the source PNGs, not coordinates copied
  // from the catalogue: a region inside each visible opening, in source pixels.
  // These calibrate the current sprites and do not certify canonical geometry.
  const openings = [
    { model: "jungle-plasmacaster", asset: "jungle-plasmacaster-barrel", left: 150, right: 195, top: 470, bottom: 550 },
    { model: "boar-removable-shoulder-cannon-neca", asset: "boar-removable-shoulder-cannon-neca", left: 120, right: 138, top: 298, bottom: 330 },
  ];
  for (const opening of openings) for (const facing of [-1, 1]) for (const localAim of [-0.5, 0, 0.5])
    for (const height of [96, 153.6]) {
      const angle = facing > 0 ? localAim : Math.PI - localAim;
      const f = fixture("plasma-caster", opening.model, true, facing, angle);
      f.state.player.height = height;
      assert.equal(f.visual?.id, opening.asset, "the selected model supplies its own visual");
      assert.ok(f.visual.muzzle, `${opening.model}: the inspected emitter must be registered`);
      const kit = m.modularWeaponKit(f.visual.id);
      if (kit) loadNativeParts(f);
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.ok(f.state.projectiles.length > 0, `${opening.model}: firing produces a projectile`);
      const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
      const canvas = canvasRecorder();
      runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
      const barrel = kit?.parts.find(part => part.role === "barrel");
      const drawn = canvas.draws.find(draw => draw.image.id === (barrel?.src ?? f.visual.id));
      assert.ok(drawn, `${opening.model}: the visible firing piece is actually drawn`);
      for (const shot of f.state.projectiles) {
        assert.equal(shot.weaponModelId, opening.model, "damage and feedback retain the selected weapon identity");
        const source = point(m.invertAffine(drawn.matrix), shot);
        const sourceX = source.x + (barrel?.sourceRect.x ?? 0);
        const sourceY = source.y + (barrel?.sourceRect.y ?? 0);
        assert.ok(sourceX >= opening.left && sourceX <= opening.right && sourceY >= opening.top && sourceY <= opening.bottom,
          `${opening.model}/${facing}/${localAim}/${height}: shot must leave the visible source opening (${sourceX}, ${sourceY})`);
        directionClose({ x: shot.velocityX, y: shot.velocityY }, angle);
      }
    }
});

test("an integrated cannon hides the spare articulated support and a bare cannon restores it", () => {
  for (const model of ["wolf-plasma-caster-avpr", "jungle-plasmacaster"]) {
    const f = fixture("plasma-caster", model);
    f.loadout.weaponIds = ["articulated-arm", "plasma-caster"];
    f.appearance.producedArsenalSelections["articulated-arm"] = "wolf-articulated-arm";
    const support = m.producedArsenalVisualFor(f.appearance, "articulated-arm"); assert.ok(support);
    f.assets.hunterProducedArsenal[support.id] = {
      id: support.id, naturalWidth: support.width, naturalHeight: support.height };
    const canvas = canvasRecorder();
    runtime.drawHunterWeaponMechanisms(canvas.context, f.state, f.loadout, f.assets, bind, f.appearance);
    assert.equal(canvas.draws.some(draw => draw.image.id === support.id), model === "jungle-plasmacaster",
      `${model}: a retained support selection must not duplicate a complete mount`);
    assert.equal(f.appearance.producedArsenalSelections["articulated-arm"], "wolf-articulated-arm",
      "presentation does not consume or erase the retained support");
  }
});

test("complete user-reference and series03 cannons keep their rendered native base on the firing-side shoulder through poses and aiming", t => {
  const entries = nativeEntriesFor(["plasma-caster"], ["user-series03-black-panther-horned-leader-weapon-2", ...COLLECTION_CANNONS])
    .filter(entry => entry.id.startsWith("user-ref") || entry.id.startsWith("user-series03-"));
  assert.ok(entries.length > 0);
  const collectionIds = new Set();
  for (const entry of entries) for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"])
    for (const facing of [-1, 1]) for (const localAim of [-.6, 0, .6]) {
    const angle = facing > 0 ? localAim : Math.PI - localAim;
    const f = fixture("plasma-caster", entry.id, true, facing, angle);
    const owner = cannonOwnerAppearance(f.appearance, entry);
    f.appearance = owner.appearance;
    if (owner.collection) collectionIds.add(owner.collection.id);
    const input = { pose, phase: .34, facing, aimAngle: angle, aiming: true, speed: 240,
      verticalVelocity: pose === "fall" ? 280 : pose === "jump" ? -180 : 0,
      extractionProgress: pose === "extract" ? .5 : 0 };
    const frame = m.retargetUserHunterRigFrame(f.appearance, m.solveHunterRig(input));
    const canvas = canvasRecorder();
    runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
    const actual = canvas.draws[0].matrix;
    const markup = previewMarkup(f, input);
    const dom = domSourceMatrix(markup, "produced-caster", f.visual);
    const shoulder = m.producedArsenalCasterShoulderBone(f.visual);
    const socket = { x: frame.bones[shoulder].e, y: frame.bones[shoulder].f };
    pointClose(point(actual, f.visual.pivot), socket, 1e-8, `${entry.id}:${pose}:Canvas base`);
    pointClose(point(dom, f.visual.pivot), socket, .0005, `${entry.id}:${pose}:DOM base`);
    matrixClose(actual, dom, .0005, `${entry.id}:${pose}:same native image transform`);
    pointClose(runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", angle, f.appearance),
      point(actual, f.visual.muzzle), 1e-8, `${entry.id}:${pose}:rendered muzzle`);
    assert.doesNotMatch(markup, /data-rig-slot="caster-(?:mount|upper-arm|lower-arm|yoke)"/);
    if (owner.collection) for (const part of m.userHunterVariantParts(f.appearance)) {
      assert.equal(markup.includes(`data-rig-slot="user-variant-${part.slot}"`), part.carriedWeaponEntryId !== entry.id,
        `${entry.id}:${pose}:${part.id}: native body and collection equipment, with no duplicate carried cannon`);
    }
  }
  t.diagnostic(`${entries.length} complete native cannon assemblies, including ${collectionIds.size} equipment collections, six poses, both facings and three aim angles (${entries.length * 36} cases)`);
});

test("the actual modular Hunt painter renders complete native cannons behind the torso and head without duplicate supports", t => {
  const entries = nativeEntriesFor(["plasma-caster"], ["user-series03-black-panther-horned-leader-weapon-2", ...COLLECTION_CANNONS])
    .filter(entry => entry.id.startsWith("user-ref") || entry.id.startsWith("user-series03-"));
  const collectionIds = new Set();
  let collectionEquipmentDraws = 0;
  for (const entry of entries) {
    const f = fixture("plasma-caster", entry.id);
    const owner = cannonOwnerAppearance(f.appearance, entry);
    f.appearance = owner.appearance;
    if (owner.collection) collectionIds.add(owner.collection.id);
    f.loadout.weaponIds = ["plasma-caster"];
    f.state.player.activeWeaponSlot = 0;
    const allParts = m.userHunterVariantParts(f.appearance);
    f.assets.hunterUserVariants = Object.fromEntries(allParts.map(part => [part.id, { id: part.id }]));
    f.assets.hunterPlasma = Object.fromEntries(["mount", "upperArm", "lowerArm", "yoke", "cannon", "barrel", "muzzle"]
      .map(id => [id, { id: `historical-${id}`, naturalWidth: 256, naturalHeight: 384 }]));
    const canvas = canvasRecorder(), frame = runtime.solvePlayerRigFrame(f.state);
    assert.equal(runtime.drawUserHunterInHunt(canvas.context, f.state, f.loadout, f.appearance, f.assets, frame, 1, false), true);
    assert.deepEqual(canvas.draws.map(draw => draw.image.id), [entry.id], entry.id);
    const expectedParts = allParts.filter(part => part.carriedWeaponEntryId !== entry.id);
    assert.deepEqual(canvas.events.filter(event => event.kind === "body").map(event => event.image.id).sort(),
      expectedParts.map(part => part.id).sort(), `${entry.id}: every selected native layer, without its duplicate carried cannon`);
    assert.equal(expectedParts.filter(part => !part.removable).length, 15, `${entry.id}: complete native body retained`);
    if (owner.collection) collectionEquipmentDraws += expectedParts.filter(part => part.variantId === owner.collection.id).length;
    const cannonIndex = canvas.events.findIndex(event => event.image.id === entry.id);
    for (const slot of ["torso", "head"]) {
      const part = m.userHunterVariantParts(f.appearance).find(item => item.slot === slot);
      assert.ok(cannonIndex < canvas.events.findIndex(event => event.image.id === part.id), `${entry.id}: behind ${slot}`);
    }
    const renderedMuzzle = point(canvas.draws[0].matrix, f.visual.muzzle);
    pointClose(runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance), renderedMuzzle);
  }
  t.diagnostic(`${entries.length} complete cannon painter cases, including ${collectionIds.size} equipment collections and ${collectionEquipmentDraws} collection equipment layers; all native body segments retained`);
});

test("only the exact active cannon replaces its linked carried image in DOM and Hunt Canvas, preserving the other Narin cannon and ordinary backpacks", () => {
  const cases = [
    ["series03-cyber-jawmask", 1], ["series03-grey-red-chain", 1], ["series03-dark-plated-red-eyes", 1],
    ["series03-narin-twin-cannon", 1], ["series03-narin-twin-cannon", 2],
    ["series03-flame-armored-swordsman", 2],
  ];
  const foreign = "user-series03-black-panther-horned-leader-weapon-2";
  for (const [variantId, number] of cases) {
    const ownId = `user-${variantId}-weapon-${number}`;
    const variant = m.USER_HUNTER_VARIANTS.find(row => row.id === variantId);
    assert.ok(variant, variantId);
    for (const mode of ["not-equipped", "exact-model", "different-model"]) for (const facing of [1, -1]) {
      const modelId = mode === "different-model" ? foreign : ownId;
      const f = fixture("plasma-caster", modelId, false, facing);
      f.appearance = m.selectUserHunterVariant(f.appearance, variantId);
      f.loadout.weaponIds = mode === "not-equipped" ? [] : ["plasma-caster"];
      f.state.player.activeWeaponSlot = 0;
      const all = m.userHunterVariantParts(f.appearance), linked = all.filter(part => part.carriedWeaponEntryId);
      assert.equal(linked.length, variantId.includes("narin") ? 2 : variantId.includes("flame-") ? 0 : 1);
      const omitted = mode === "exact-model" ? all.filter(part => part.carriedWeaponEntryId === ownId) : [];
      const expected = all.filter(part => !omitted.includes(part));
      f.assets.hunterUserVariants = Object.fromEntries(all.map(part => [part.id, { id: part.id }]));
      const canvas = canvasRecorder(), frame = runtime.solvePlayerRigFrame(f.state);
      assert.equal(runtime.drawUserHunterInHunt(canvas.context, f.state, f.loadout, f.appearance, f.assets, frame, 1, false), true);
      assert.deepEqual(canvas.events.filter(event => event.kind === "body").map(event => event.image.id).sort(), expected.map(part => part.id).sort(), `${ownId}/${mode}/${facing}: Canvas`);
      const markup = previewMarkup(f, { facing, pose: "idle" });
      for (const part of all) assert.equal(markup.includes(`data-rig-slot="user-variant-${part.slot}"`), expected.includes(part), `${ownId}/${mode}/${facing}: DOM ${part.slot}`);
      assert.equal(expected.filter(part => !part.removable).length, 15);
      assert.equal(canvas.draws.filter(draw => draw.image.id === modelId).length, mode === "not-equipped" ? 0 : 1);
      if (variantId.includes("narin") && mode === "exact-model") {
        assert.equal(expected.filter(part => part.carriedWeaponEntryId).length, 1);
        assert.notEqual(expected.find(part => part.carriedWeaponEntryId).carriedWeaponEntryId, ownId);
      }
      if (variantId.includes("flame-")) assert.ok(expected.some(part => part.slot === "backpack"));
      // Rendering never rewrites the saved inventory of selected body parts.
      assert.deepEqual(m.userHunterVariantParts(f.appearance), all);
    }
  }
});

test("Narin's active cannon keeps its own opposite shoulder in DOM, Hunt Canvas and the firing origin", () => {
  for (const [number, shoulder] of [[1, "armBackUpper"], [2, "armFrontUpper"]]) {
    const id = `user-series03-narin-twin-cannon-weapon-${number}`;
    const f = fixture("plasma-caster", id);
    f.appearance = m.selectUserHunterVariant(f.appearance, "series03-narin-twin-cannon");
    assert.equal(m.producedArsenalCasterShoulderBone(f.visual), shoulder);
    assert.equal(f.visual.registration.shoulderBone, number === 1 ? "armBackUpper" : undefined,
      "The second model retains the unchanged historical default");
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [1, -1]) {
      const input = { pose, facing, phase: .34, speed: 240, aimAngle: facing === 1 ? -.24 : Math.PI + .24, aiming: true,
        verticalVelocity: pose === "fall" ? 280 : pose === "jump" ? -180 : 0,
        extractionProgress: pose === "extract" ? .5 : 0 };
      const frame = m.retargetUserHunterRigFrame(f.appearance, m.solveHunterRig(input));
      const canvas = canvasRecorder();
      runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
      const canvasMatrix = canvas.draws[0].matrix;
      const dom = domSourceMatrix(previewMarkup(f, input), "produced-caster", f.visual);
      const socket = { x: frame.bones[shoulder].e, y: frame.bones[shoulder].f };
      pointClose(point(canvasMatrix, f.visual.pivot), socket, 1e-8, `${id}/${pose}/${facing}: own shoulder`);
      matrixClose(canvasMatrix, dom, .0005, `${id}/${pose}/${facing}: shared DOM and Canvas`);
      pointClose(runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", input.aimAngle, f.appearance),
        point(canvasMatrix, f.visual.muzzle), 1e-8, `${id}/${pose}/${facing}: firing origin`);
    }
  }
});

test("native shoulder cannon aim closes against its muzzle after a direction change, including the custom rig", () => {
  const entries = nativeEntriesFor(["plasma-caster"], []).filter(entry =>
    m.producedArsenalVisualFor({ producedArsenalSelections: { "plasma-caster": entry.id } }, "plasma-caster")?.muzzle);
  for (const entry of entries) for (const initialFacing of [-1, 1]) for (const targetSide of [-1, 1]) {
    const f = fixture("plasma-caster", entry.id, true, initialFacing, initialFacing > 0 ? .4 : Math.PI - .4);
    const custom = m.USER_HUNTER_VARIANTS.find(variant => variant.id === "ref02-heavy-twin-cannon");
    if (custom) f.appearance = m.selectUserHunterVariant(f.appearance, custom.id);
    // No target lock here: the geometry of the free pointer is the subject.
    f.state.player.maskOn = false;
    Object.assign(f.state, { enemies: [], boss: { active: false }, cameraX: 0, cameraY: 0,
      world: { ...f.state.world, missionId: "ordinary", width: 2000, floorY: 700 } });
    f.state.player.aimPoint = { x: 0, y: 0 };
    const target = { x: f.state.player.x + f.state.player.width / 2 + targetSide * 200,
      y: f.state.player.y + f.state.player.height * .45 - 30 };
    runtime.updateAimState(f.state, { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target },
      f.loadout, 1/60, f.inventory, f.appearance);
    const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
    const muzzle = runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance);
    directionClose({ x: target.x - muzzle.x, y: target.y - muzzle.y }, f.state.player.aimAngle, 1e-5);
    runtime.playerWeapon(f.state, {id:"ordinary",honorRules:[]}, f.loadout, f.inventory, f.appearance);
    const shot = f.state.projectiles[0];
    const delta = {x:target.x-shot.x,y:target.y-shot.y};
    const speed = Math.hypot(shot.velocityX,shot.velocityY);
    const miss = Math.abs(delta.x*shot.velocityY-delta.y*shot.velocityX)/speed;
    assert.ok(miss < .01, `${entry.id}: post-recoil shot must still reach pointer (${miss}px)`);
  }
});

test("compact modular cannons retract during climb and extraction, then resume fire from the moving barrel", t => {
  const ids = ["wolf-plasma-caster-avpr", "scar-plasma-caster-avp", "celtic-plasma-caster-avp", "chopper-plasma-caster-avp"];
  let cases = 0;
  for (const id of ids) for (const custom of [false, true]) for (const pose of ["climb", "extract"])
    for (const initialFacing of [-1, 1]) for (const targetSide of [-1, 1]) {
      const f = fixture("plasma-caster", id, true, initialFacing, initialFacing > 0 ? .4 : Math.PI - .4);
      const kit = loadNativeParts(f);
      if (custom) f.appearance = m.selectUserHunterVariant(f.appearance, "ref01-comic-blue-dreads");
      f.state.player.maskOn = false;
      f.state.player.casterMotionV1 = { deployment: 1, recoil: 0, aimAngle: f.state.player.aimAngle,
        facing: initialFacing, active: true };
      f.state.player.climbing = pose === "climb";
      f.state.player.grounded = pose !== "climb";
      f.state.trophyExtracting = pose === "extract";
      f.state.trophyExtraction = pose === "extract" ? .4 : 0;
      Object.assign(f.state, { enemies: [], boss: { active: false }, cameraX: 0, cameraY: 0,
        world: { ...f.state.world, missionId: "ordinary", width: 2000, floorY: 700, climbables: [] } });
      f.state.player.aimPoint = { x: 0, y: 0 };
      const target = { x: f.state.player.x + f.state.player.width / 2 + targetSide * 180,
        y: f.state.player.y + f.state.player.height * .45 - 30 };
      runtime.updateAimState(f.state, { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target },
        f.loadout, 1 / 60, f.inventory, f.appearance);
      const energy = f.state.player.energy;
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.equal(f.state.projectiles.length, 0, `${id}/${pose}: the folding cannon cannot emit`);
      close(f.state.player.energy, energy, 1e-8, `${id}/${pose}: no energy consumed`);
      assert.ok(f.state.player.casterMotionV1.deployment > 0 && f.state.player.casterMotionV1.deployment < 1,
        `${id}/${pose}: retraction is progressive`);
      const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
      const canvas = canvasRecorder();
      runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "casterCannon");
      const barrel = kit.parts.find(part => part.role === "barrel");
      const drawn = canvas.draws.find(draw => draw.image.id === barrel.src);
      const muzzle = point(drawn.matrix, { x: f.visual.muzzle.x - barrel.sourceRect.x, y: f.visual.muzzle.y - barrel.sourceRect.y });
      pointClose(runtime.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance), muzzle,
        1e-8, `${id}/${pose}/${custom}: muzzle of rendered barrel`);
      f.state.player.climbing = false; f.state.player.grounded = true; f.state.trophyExtracting = false;
      for (let step = 0; step < 8; step++) runtime.updateAimState(f.state,
        { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target },
        f.loadout, .1, f.inventory, f.appearance);
      assert.equal(f.state.player.casterMotionV1.deployment, 1, `${id}: deployment completes after release`);
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      const shot = f.state.projectiles[0]; assert.ok(shot, `${id}: firing resumes after the action`);
      const firingFrame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
      const firingCanvas = canvasRecorder();
      runtime.drawProducedArsenalLayer(firingCanvas.context, f.assets, f.visual, firingFrame, "casterCannon");
      const firingBarrel = firingCanvas.draws.find(draw => draw.image.id === barrel.src);
      pointClose(shot, point(firingBarrel.matrix,
        { x: f.visual.muzzle.x - barrel.sourceRect.x, y: f.visual.muzzle.y - barrel.sourceRect.y }),
        1e-8, `${id}: real compact launch point`);
      const dx = target.x - shot.x, dy = target.y - shot.y, speed = Math.hypot(shot.velocityX, shot.velocityY);
      assert.ok(dx * shot.velocityX + dy * shot.velocityY > 0, `${id}: target ahead of projectile`);
      assert.ok(Math.abs(dx * shot.velocityY - dy * shot.velocityX) / speed < .01,
        `${id}/${custom}/${initialFacing}/${targetSide}: final compact trajectory reaches pointer`);
      cases++;
    }
  t.diagnostic(`${cases} compact caster cases: four models, both bodies, both facings, target reversals, retraction and resumed emission`);
});

test("a worn custom biomask acquires the real caster lock even if the historical mask was absent", () => {
  const variant = m.USER_HUNTER_VARIANTS.find(item =>
    m.userHunterVariantParts({userVariant:{variantId:item.id,partOverrides:{}}}).some(part => part.slot === "mask"));
  assert.ok(variant);
  const entry = m.PRODUCED_ARSENAL.find(item => item.binding.id === "plasma-caster");
  assert.ok(entry);
  const f = fixture("plasma-caster", entry.id, true);
  f.appearance = m.selectUserHunterVariant({...f.appearance,biomaskId:null}, variant.id);
  const target = {id:"target",x:570,y:365,width:40,height:72,active:true,alive:true};
  Object.assign(f.state, { enemies:[target], boss:{active:false}, cameraX:0, cameraY:0,
    bossThermalVisibility:1, world:{missionId:"ordinary",width:2000,floorY:700,platforms:[],covers:[]} });
  f.state.player.aimPoint = {x:0,y:0};
  const input={held:new Set(["aim"]),gamepadHeld:new Set(),pointerScreen:{x:590,y:395}};
  runtime.updateAimState(f.state,input,f.loadout,.4,f.inventory,f.appearance);
  assert.equal(f.state.plasmaLock?.targetId,"target");
  assert.equal(f.state.plasmaLock?.progress,1);
  f.appearance=m.selectUserHunterPart({...f.appearance,biomaskId:"jungle"},"mask",null);
  runtime.updateAimState(f.state,input,f.loadout,.4,f.inventory,f.appearance);
  assert.equal(f.state.plasmaLock,null,"an old historical mask cannot restore the removed custom mask's lock");
});

test("the grappling hook still launches from the rendered hand", () => {
  for (const aiming of [false, true]) for (const facing of [-1, 1]) {
    const aimAngle = facing > 0 ? -0.5 : Math.PI + 0.5;
    const f = fixture("grappling-hook", undefined, aiming, facing, aimAngle);
    const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, aiming ? aimAngle : undefined);
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    pointClose(f.state.projectiles[0], point(canvas.draws[0].matrix, f.visual.pivot));
    pointClose(f.state.projectiles[0], frame.anchors.handGrip);
  }
});

test("the Lasershot shoulder grapple aims and fires independently while its equipped plasmacaster is folded", () => {
  for (const facing of [-1, 1]) for (const custom of [false, true]) {
    const f = fixture("grappling-hook", "lasershot-assault-cannon-neca", true, facing, facing > 0 ? 0 : Math.PI);
    f.loadout.weaponIds = ["plasma-caster", "grappling-hook"];
    f.appearance.producedArsenalSelections["plasma-caster"] = "wolf-plasma-caster-avpr";
    if (custom) f.appearance = m.selectUserHunterVariant(f.appearance, "ref01-comic-blue-dreads");
    f.state.player.casterMotionV1 = { deployment: .3, recoil: .8, aimAngle: facing > 0 ? .8 : Math.PI - .8,
      facing, active: false };
    f.state.player.maskOn = false; f.state.player.aimPoint = { x: 0, y: 0 };
    Object.assign(f.state, { enemies: [], boss: { active: false }, cameraX: 0, cameraY: 0 });
    const target = { x: f.state.player.x + f.state.player.width / 2 - facing * 230, y: f.state.player.y + 25 };
    runtime.updateAimState(f.state, { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target },
      f.loadout, 1 / 60, f.inventory, f.appearance);
    assert.ok(f.state.player.casterMotionV1.deployment < .3);
    assert.equal(f.state.player.casterMotionV1.active, false);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    const shot = f.state.projectiles[0]; assert.ok(shot, "the independent grapple remains usable");
    const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const drawn = canvas.draws.find(draw => draw.image.id === f.visual.id); assert.ok(drawn);
    pointClose(shot, point(drawn.matrix, f.visual.muzzle), 1e-8, "the actual Lasershot emission stays on its own mouth");
    const sourceForward = vector(m.invertAffine(m.producedArsenalRigPlacement(f.visual).sourceToRig), { x: 1, y: 0 });
    directionClose(vector(drawn.matrix, sourceForward), f.state.player.aimAngle, 1e-8, "independent cannon axis");
    const dx = target.x - shot.x, dy = target.y - shot.y;
    assert.ok(Math.abs(dx * shot.velocityY - dy * shot.velocityX) / Math.hypot(shot.velocityX, shot.velocityY) < .01,
      "the independent cannon reaches the pointer after the facing change");
  }
});

test("rifle targeting agrees with the native muzzle rendered after the aim update", () => {
  const entries = m.PRODUCED_ARSENAL.filter(entry => ["rifle", "energy-rifle", "spear-gun"].includes(entry.binding.id));
  for (const entry of entries) for (const facing of [-1, 1]) {
    const aimAngle = facing > 0 ? 0.45 : Math.PI - 0.45;
    const f = fixture(entry.binding.id, entry.id, true, facing, aimAngle);
    Object.assign(f.state, { enemies: [], boss: { active: false }, cameraX: 0, cameraY: 0,
      world: { ...f.state.world, missionId: "ordinary", width: 2000, floorY: 700 } });
    f.state.player.aimPoint = { x: 0, y: 0 };
    const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, aimAngle);
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const muzzle = point(canvas.draws[0].matrix, f.visual.muzzle);
    const target = { x: muzzle.x + facing * 160, y: muzzle.y - 60 };
    const input = { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target };
    runtime.updateAimState(f.state, input, f.loadout, 1 / 60, f.inventory, f.appearance);
    const updatedFrame = runtime.solvePlayerRigFrame(f.state, f.state.player, f.state.player.aimAngle);
    const updatedCanvas = canvasRecorder();
    runtime.drawHunterHandWeapon(updatedCanvas.context, f.state, f.loadout, f.assets, updatedFrame, f.appearance);
    const updatedMuzzle = point(updatedCanvas.draws[0].matrix, f.visual.muzzle);
    directionClose({ x: target.x - updatedMuzzle.x, y: target.y - updatedMuzzle.y }, f.state.player.aimAngle, 1e-5);
    pointClose(f.state.player.aimPoint, target);
  }
});

test("a newly aimed rifle, calibrated bow or mounted grapple reaches the pointer after a nearby angle or facing change", t => {
  const entries = m.PRODUCED_ARSENAL.filter(entry => ["rifle", "energy-rifle", "spear-gun"].includes(entry.binding.id) ||
    entry.binding.id === "grappling-hook" && entry.visuals.some(visual => visual.role === "main" && visual.registration.anchor === "shoulder-cannon") ||
    entry.binding.id === "yautja-bow" && entry.visuals.some(visual => visual.role === "main" && visual.muzzle));
  let worst = { error: 0, case: "" };
  for (const entry of entries) for (const initialFacing of [-1, 1]) for (const targetSide of [-1, 1])
    for (const separation of [90, 180]) for (const verticalOffset of [-70, 30]) {
    const initialAngle = initialFacing > 0 ? 0.6 : Math.PI - 0.6;
    const f = fixture(entry.binding.id, entry.id, true, initialFacing, initialAngle);
    Object.assign(f.state, { enemies: [], boss: { active: false }, cameraX: 0, cameraY: 0,
      world: { ...f.state.world, missionId: "ordinary", width: 2000, floorY: 700 } });
    f.state.player.aimPoint = { x: 0, y: 0 };
    const target = { x: f.state.player.x + f.state.player.width / 2 + targetSide * separation,
      y: f.state.player.y + f.state.player.height * 0.45 + verticalOffset };
    runtime.updateAimState(f.state, { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target },
      f.loadout, 1 / 60, f.inventory, f.appearance);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    const shot = f.state.projectiles[0];
    assert.ok(shot, entry.id);
    const dx = target.x - shot.x, dy = target.y - shot.y;
    const speed = Math.hypot(shot.velocityX, shot.velocityY);
    const error = Math.abs(dx * shot.velocityY - dy * shot.velocityX) / speed;
    const label = `${entry.id}:from${initialFacing}:to${targetSide}:range${separation}:y${verticalOffset}`;
    assert.ok(dx * shot.velocityX + dy * shot.velocityY > 0, `${label}: target lies ahead of the visible barrel`);
    if (error > worst.error) worst = { error, case: label };
  }
  t.diagnostic(`${entries.length * 16} final trajectories; maximum pointer-ray error ${worst.error} px (${worst.case})`);
  assert.ok(worst.error < 0.01, `Final projectile misses pointer by ${worst.error} px (${worst.case})`);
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
    loadNativeParts(f);
    assert.equal(f.visual.registration.anchor, "wrist-cannon");
    assert.equal(runtime.selectedHandWeapon(f.loadout, 1), null);
    const input = { pose: "idle", phase: 0, facing, aimAngle, wristAimAngle: aimAngle };
    const frame = m.solveHunterRig(input), canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 0, "no cannon in a hand layer");
    runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const markup = previewMarkup(f, input);
    const actual = fixedAssemblyMatrix(canvas.draws, f, markup, "produced-wrist-cannon");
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
    const expectedMuzzle = point(fixedAssemblyMatrix(worldCanvas.draws, f), f.visual.muzzle);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    assert.equal(f.state.projectiles.length, 1);
    pointClose(f.state.projectiles[0], expectedMuzzle);
    directionClose({ x: f.state.projectiles[0].velocityX, y: f.state.projectiles[0].velocityY }, aimAngle);
  }
});

test("City PHG's single wrist-launcher master shares its real DOM, Canvas and projectile aperture after catalogue selection", t => {
  let cases = 0;
  for (const morphology of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"])
    for (const facing of [-1, 1]) for (const localAim of [-.5, 0, .5]) for (const height of [96, 153.6]) {
      const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
      const f = fixture("wrist-cannon", "city-wrist-launcher-phg", true, facing, aimAngle);
      f.appearance = m.applyHunterOfficialVariantV181(
        m.applyHunterMorphologyProfileV185({ ...f.appearance, producedArsenalSelections: undefined }, morphology),
        "v182-illfonic-gauntlet-city-hunter-97-wrist-launcher", "city-wrist-launcher-phg");
      assert.equal(m.producedArsenalVisualFor(f.appearance, "wrist-cannon").id, f.visual.id);
      f.state.player.height = height;
      assert.equal(m.modularWeaponKit(f.visual.id), null, "one master, no articulated kit is claimed");
      assert.equal(f.visual.registration.anchor, "wrist-cannon");
      const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, aimAngle, f.appearance);
      const canvas = canvasRecorder();
      runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
      assert.equal(canvas.draws.length, 0, "the launcher is not held in a hand");
      runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
      assert.equal(canvas.draws.length, 1, "the existing master is drawn once");
      assert.equal(canvas.draws[0].image.id, f.visual.id);
      const actual = canvas.draws[0].matrix;
      const markup = previewMarkup(f, { rigFrame: frame });
      const dom = domSourceMatrix(markup, "produced-wrist-cannon", f.visual);
      matrixClose(dom, actual, .0005, `${morphology}:${facing}:${localAim}:${height}`);
      directionClose(vector(actual, { x: 1, y: 0 }), aimAngle);
      assert.doesNotMatch(markup, /data-rig-slot="(?:produced-caster|caster-cannon|produced-weapon-wrist-cannon)"/);
      const muzzle = point(actual, f.visual.muzzle);
      pointClose(runtime.hunterWeaponProjectileOrigin(frame, "wrist-cannon", aimAngle, f.appearance), muzzle);
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.equal(f.state.projectiles.length, 1);
      pointClose(f.state.projectiles[0], muzzle);
      directionClose({ x: f.state.projectiles[0].velocityX, y: f.state.projectiles[0].velocityY }, aimAngle);
      cases++;
    }
  t.diagnostic(`${cases} actual City PHG wrist-launcher DOM/Canvas/projectile configurations; native and modular bodies`);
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
    const kit = loadNativeParts(f);
    f.state.player.climbing = pose === "climb";
    f.state.trophyExtracting = pose === "extract";
    assert.equal(runtime.wristCannonAimAngle(f.state), undefined);
    const frame = m.solveHunterRig({ pose, facing, phase: 0 });
    const canvas = canvasRecorder();
    runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const resting = fixedAssemblyMatrix(canvas.draws, f);
    assert.equal(canvas.draws.length, kit.parts.length, "every cannon piece remains physically mounted");
    f.state.player.aimAngle = 1.1;
    runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const markup = previewMarkup(f, { pose, phase: 0, facing });
    const current = fixedAssemblyMatrix(canvas.draws.slice(kit.parts.length), f, markup, "produced-wrist-cannon");
    matrixClose(resting, current);
    matrixClose(domSourceMatrix(markup, "produced-wrist-cannon", f.visual), current, 0.0005);
    assert.match(markup, /data-rig-slot="gauntlet-base"/);
    if (pose !== "idle") {
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.equal(f.state.projectiles.length, 0);
      assert.equal(f.state.player.energy, 100);
    }
  }
  const f = fixture("wrist-cannon", "assassin-wrist-cannon-neca", false, 1, -0.4);
  loadNativeParts(f);
  assert.equal(runtime.wristCannonAimAngle(f.state), undefined);
  runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
  assert.equal(f.state.projectiles.length, 1, "hip fire briefly presents the cannon");
  assert.equal(runtime.wristCannonAimAngle(f.state), -0.4);
  const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, runtime.wristCannonAimAngle(f.state));
  const canvas = canvasRecorder();
  runtime.drawHunterWristCannon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
  pointClose(f.state.projectiles[0], point(fixedAssemblyMatrix(canvas.draws, f), f.visual.muzzle));
  f.state.player.wristCannonFirePoseSeconds = 0;
  assert.equal(runtime.wristCannonAimAngle(f.state), undefined);
});

test("the Assassin cannon and Warrior flail preserve the historical master placement and fall back only as a complete assembly", () => {
  for (const [family, modelId, slot] of [
    ["wrist-cannon", "assassin-wrist-cannon-neca", "produced-wrist-cannon"],
    ["heavy-melee", "warrior-flail-neca", "produced-weapon-heavy-melee"],
  ]) for (const facing of [-1, 1]) for (const pose of ["idle", "run", "jump", "climb", "extract"]) {
    const aiming = !["climb", "extract"].includes(pose);
    const angle = facing > 0 ? -0.35 : Math.PI + 0.35;
    const f = fixture(family, modelId, aiming, facing, angle);
    f.renderCaseLabel = `${pose}/${facing}`;
    f.state.player.climbing = pose === "climb";
    f.state.trophyExtracting = pose === "extract";
    // The preview defaults extractionProgress to 0; the bare solver otherwise
    // uses phase. Supply the same explicit extraction progress to both callers.
    const input = { pose, phase: 0.35, facing, extractionProgress: pose === "extract" ? 0.35 : 0,
      aimAngle: aiming ? angle : undefined,
      wristAimAngle: family === "wrist-cannon" && aiming ? angle : undefined };
    const frame = m.solveHunterRig(input);
    const paint = family === "wrist-cannon" ? runtime.drawHunterWristCannon : runtime.drawHunterHandWeapon;
    const baseline = canvasRecorder();
    paint(baseline.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(baseline.draws.length, 1, `${modelId}:${pose}: complete historical master fallback`);
    assert.equal(baseline.draws[0].image.id, f.visual.id);
    const kit = loadNativeParts(f), native = canvasRecorder();
    paint(native.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const nativeMatrix = fixedAssemblyMatrix(native.draws, f, previewMarkup(f, input), slot);
    matrixClose(nativeMatrix, baseline.draws[0].matrix, 1e-8, `${modelId}:${pose}:${facing}: historical scale and anchor`);
    pointClose(point(nativeMatrix, f.visual.pivot), point(baseline.draws[0].matrix, f.visual.pivot));
    if (f.visual.muzzle) pointClose(point(nativeMatrix, f.visual.muzzle), point(baseline.draws[0].matrix, f.visual.muzzle));
    // A cold or missing native part must not leave a partial cannon/flail or
    // render both the complete master and the available pieces together.
    for (const missing of kit.parts) {
      const image = f.assets.hunterProducedArsenal[missing.src];
      delete f.assets.hunterProducedArsenal[missing.src];
      const partial = canvasRecorder();
      paint(partial.context, f.state, f.loadout, f.assets, frame, f.appearance);
      assert.equal(partial.draws.length, 1, `${kit.id}:${missing.id}: whole fallback only`);
      assert.equal(partial.draws[0].image.id, f.visual.id);
      matrixClose(partial.draws[0].matrix, baseline.draws[0].matrix);
      f.assets.hunterProducedArsenal[missing.src] = image;
    }
  }
});

test("the installed recon drone assembly preserves every native part and its whole-master fallback", () => {
  for (const facing of [-1, 1]) {
    const f = fixture("recon-drone", "witch-scout-drone-phg", false, facing);
    assert.ok(f.visual, "the delivered drone is part of the production catalogue");
    const frame = m.solveHunterRig({ pose: "idle", phase: 0, facing });
    const pose = { deployment: 1, phase: f.state.elapsed };
    const draw = () => {
      const canvas = canvasRecorder();
      runtime.drawProducedArsenalLayer(canvas.context, f.assets, f.visual, frame, "handFront",
        { appearance: f.appearance, modularPose: pose });
      return canvas.draws;
    };
    const fallback = draw();
    assert.equal(fallback.length, 1); assert.equal(fallback[0].image.id, f.visual.id);
    const kit = m.modularWeaponKit(f.visual.id);
    assert.ok(kit.parts.length > 1, "the drone has a delivered modular assembly");
    for (const part of kit.parts) f.assets.hunterProducedArsenal[part.src] = {
      id: part.src, naturalWidth: part.sourceRect.width, naturalHeight: part.sourceRect.height,
    };
    const modular = draw(); assert.equal(modular.length, kit.parts.length);
    const transform = m.relativeBoneMatrix(frame, bind, "handFront");
    const fit = m.producedArsenalRigPlacement(f.visual);
    const solved = m.solveModularWeapon(kit, pose);
    for (let index = 0; index < solved.length; index++) {
      assert.equal(modular[index].image.id, solved[index].part.src);
      matrixClose(modular[index].matrix, m.multiplyAffine(transform, m.multiplyAffine(fit.sourceToRig, solved[index].matrix)));
    }
    for (const part of kit.parts) {
      const image = f.assets.hunterProducedArsenal[part.src];
      f.assets.hunterProducedArsenal[part.src] = null;
      assert.deepEqual(draw(), fallback, `${part.id}: one missing part selects the complete master without a partial duplicate`);
      f.assets.hunterProducedArsenal[part.src] = image;
    }
  }
});

test("the actual world scout painter follows finite simulated flight and ignores a legacy drone countdown", () => {
  for (const facing of [-1, 1]) {
    const f = fixture("recon-drone", "witch-scout-drone-phg", false, facing);
    const kind = "witch-scout-drone-phg", profile = m.resolveWeaponModelGameplay("recon-drone", kind);
    const mechanics = m.selectWeaponMechanism(undefined, profile, -1);
    mechanics.droneModelId = kind; mechanics.droneRemainingSeconds = 5;
    f.state.player.weaponMechanics = mechanics;
    const sprite = m.huntSupportSpriteV1(kind);
    assert.ok(sprite, "the real world renderer owns an installed native support image");
    const image = { id: sprite.id, src: sprite.src, naturalWidth: sprite.width, naturalHeight: sprite.height };
    f.assets.huntSupportV1 = { [kind]: image };
    const world = { owner: { x: 500, y: 300, facing }, targets: [], obstacles: [], groundY: 700,
      bounds: { minX: 0, maxX: 2000, minY: 0, maxY: 700 } };
    const draw = () => {
      const canvas = canvasRecorder(), before = JSON.stringify(f.state);
      runtime.drawNativeHuntScouts(canvas.context, f.state, f.assets);
      runtime.drawHunterWeaponMechanisms(canvas.context, f.state, f.loadout, f.assets, bind, f.appearance);
      assert.equal(JSON.stringify(f.state), before, "painting never advances flight, its battery or its charges");
      return canvas.draws;
    };
    assert.equal(draw().length, 0, "a historical timer cannot invent a deployed scout or an arm duplicate");
    let scout = m.createHuntScoutV1(kind, world.owner);
    mechanics.scoutsV1 = { [kind]: scout };
    assert.equal(draw().length, 0, "the real docked state has no floating flight layer");
    const deployed = m.commandHuntScoutV1(scout, { type: "deploy" }, world);
    assert.equal(deployed.accepted, true);
    scout = m.tickHuntScoutV1(deployed.state, 0.1, world).state;
    mechanics.scoutsV1[kind] = scout;
    assert.equal(scout.charges, 1, "the visible flight has spent its actual disposable unit");
    assert.ok(scout.resource < 1, "flight spends the native battery");
    assert.ok(Math.hypot(scout.x - world.owner.x, scout.y - world.owner.y) > 0);
    const flight = draw();
    assert.equal(flight.length, 1); assert.strictEqual(flight[0].image, image);
    pointClose(point(flight[0].matrix, { x: sprite.bounds.x + sprite.bounds.width / 2,
      y: sprite.bounds.y + sprite.bounds.height / 2 }), scout);
    const restored = m.restoreHuntScoutV1(JSON.parse(JSON.stringify(scout)));
    assert.ok(restored, "the real flight is a valid native checkpoint");
    mechanics.scoutsV1[kind] = restored;
    f.state.elapsed = 5000;
    assert.deepEqual(draw(), flight, "the world clock cannot retime an unchanged simulated flight");
    f.loadout.weaponIds = ["wristblades", "plasma-caster"];
    assert.deepEqual(draw(), flight, "changing the held weapon does not teleport an already deployed scout");
    f.assets.huntSupportV1[kind] = null;
    assert.equal(draw().length, 0, "missing native art cannot produce a fabricated fallback or a duplicate arsenal sprite");
    f.assets.huntSupportV1[kind] = image;
    const recalled = m.commandHuntScoutV1(restored, { type: "recall" }, world);
    assert.equal(recalled.accepted, true); assert.equal(recalled.state.phase, "spent");
    assert.equal(recalled.state.charges, 1, "recall never refunds the consumed disposable unit");
    mechanics.scoutsV1[kind] = recalled.state;
    assert.equal(draw().length, 0, "a spent scout stays absent even while the obsolete timer remains positive");
  }
});

test("the Jotun emitter follows the real raised forearm and shares its sonic origin between Canvas, DOM and targeting", () => {
  for (const facing of [-1, 1]) for (const local of [-0.5, 0, 0.6]) {
    const angle = facing > 0 ? local : Math.PI - local;
    const f = fixture("wrist-gauntlet", "jotun-shock-gauntlet-phg", true, facing, angle);
    assert.ok(f.visual.muzzle); assert.equal(f.visual.registration.rotationDegrees, 0);
    const input = { pose: "idle", phase: 0, facing, aimAngle: angle, wristAimAngle: angle };
    const frame = m.solveHunterRig(input), canvas = canvasRecorder();
    runtime.drawHunterWeaponMechanisms(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 1);
    const actual = canvas.draws[0].matrix;
    const dom = domSourceMatrix(previewMarkup(f, input), "produced-wrist-gauntlet", f.visual);
    directionClose(vector(actual, { x: 1, y: 0 }), angle);
    directionClose(vector(dom, { x: 1, y: 0 }), angle, 2e-6);
    matrixClose(dom, actual, 0.0005);
    const origin = runtime.hunterWeaponProjectileOrigin(frame, "wrist-gauntlet", angle, f.appearance);
    pointClose(origin, point(actual, f.visual.muzzle));
    pointClose(origin, point(dom, f.visual.muzzle), 0.0005);
    Object.assign(f.state, { enemies: [], boss: { active: false }, cameraX: 0, cameraY: 0,
      world: { missionId: "ordinary", width: 2000, floorY: 700, covers: [], platforms: [] } });
    f.state.player.aimPoint = { x: 0, y: 0 };
    const target = { x: f.state.player.x + f.state.player.width / 2 + facing * 150, y: f.state.player.y + 20 };
    runtime.updateAimState(f.state, { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: target },
      f.loadout, 1 / 60, f.inventory, f.appearance);
    const aimed = runtime.solvePlayerRigFrame(f.state, f.state.player, undefined, f.state.player.aimAngle, f.appearance);
    const emitted = runtime.hunterWeaponProjectileOrigin(aimed, "wrist-gauntlet", f.state.player.aimAngle, f.appearance);
    directionClose({ x: target.x - emitted.x, y: target.y - emitted.y }, f.state.player.aimAngle, 1e-5);
  }
});

test("a calibrated Dek bow launches at its visible arrow point and leaves the historical bow convention intact", () => {
  for (const facing of [-1, 1]) for (const aiming of [false, true]) {
    const angle = facing > 0 ? 0.4 : Math.PI - 0.4;
    const f = fixture("yautja-bow", "dek-bow-badlands", aiming, facing, angle);
    assert.ok(f.visual?.muzzle);
    const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, aiming ? angle : undefined);
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 1);
    const visibleNock = point(canvas.draws[0].matrix, f.visual.muzzle);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    assert.equal(f.state.projectiles.length, 1);
    pointClose(f.state.projectiles[0], visibleNock);
    directionClose({ x: f.state.projectiles[0].velocityX, y: f.state.projectiles[0].velocityY }, angle);
  }
  const legacy = fixture("yautja-bow", "yautja-bow-phg");
  assert.equal(legacy.visual.muzzle, undefined);
  runtime.playerWeapon(legacy.state, { id: "ordinary", honorRules: [] }, legacy.loadout, legacy.inventory, legacy.appearance);
  assert.equal(legacy.state.projectiles[0].velocityY, -15, "the authored legacy launch lift remains unchanged");
});


test("Oni's wrist-mounted chain launches at its rendered native emitter on either facing and aimed angle", () => {
  for (const facing of [-1, 1]) for (const localAngle of [-0.6, 0, 0.45]) {
    const angle = facing > 0 ? localAngle : Math.PI - localAngle;
    const f = fixture("whip", "oni-chain-whip-phg", true, facing, angle);
    assert.equal(f.visual.registration.anchor, "wrist-gauntlet");
    assert.ok(f.visual.muzzle);
    runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
    assert.equal(f.state.projectiles.length, 1);
    const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, angle,
      runtime.wristCannonAimAngle(f.state), f.appearance);
    const canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    assert.equal(canvas.draws.length, 1, "the chain housing remains attached to its wrist");
    pointClose(f.state.projectiles[0], point(canvas.draws[0].matrix, f.visual.muzzle));
    assert.equal(f.state.projectiles[0].weaponModelId, "oni-chain-whip-phg");
    assert.equal(f.state.projectiles[0].recovery, "none", "the wrist housing is never thrown or recovered as ammunition");
  }
});

// Exercise the new source path through the existing firing implementation;
// the reference bridge must not manufacture a separate weapon or muzzle.
test("V263 Anubis catalogue choice fires from its visible native aperture after save reload", t => {
  const spec = m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.find(row => row.modelId === "anubis-eye-of-ra-phg");
  let cases = 0;
  for (const body of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"])
    for (const facing of [-1, 1]) for (const localAim of [-.5, 0, .5]) for (const pose of ["idle", "run"]) {
      const angle = facing > 0 ? localAim : Math.PI - localAim;
      const f = fixture(spec.weaponId, undefined, true, facing, angle), base = m.defaultSave();
      const bodyAppearance = m.applyHunterMorphologyProfileV185(base.appearance, body);
      const chosen = m.applyHunterOfficialVariantV181(bodyAppearance, spec.referenceId, spec.modelId);
      f.appearance = m.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: chosen }))).appearance;
      f.visual = m.producedArsenalVisualFor(f.appearance, spec.weaponId);
      assert.equal(f.visual.id, spec.assetId);
      f.assets.hunterProducedArsenal = { [f.visual.id]: {
        id: f.visual.id, naturalWidth: f.visual.width, naturalHeight: f.visual.height,
      } };
      loadNativeParts(f);
      f.state.elapsed = .29; f.state.player.velocityX = pose === "run" ? facing * 120 : 0;
      const frame = runtime.solvePlayerRigFrame(f.state, f.state.player, angle, undefined, f.appearance);
      const canvas = canvasRecorder();
      runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
      const markup = previewMarkup(f, { rigFrame: frame, pose, facing, aiming: true });
      const sourceMatrix = fixedAssemblyMatrix(canvas.draws, f, markup, "produced-weapon-energy-rifle");
      const aperture = point(sourceMatrix, f.visual.muzzle);
      runtime.playerWeapon(f.state, { id: "ordinary", honorRules: [] }, f.loadout, f.inventory, f.appearance);
      assert.equal(f.state.projectiles.length, 1);
      pointClose(f.state.projectiles[0], aperture, 1e-8, `${body}:${pose}:${facing}: actual launch point`);
      directionClose({ x: f.state.projectiles[0].velocityX, y: f.state.projectiles[0].velocityY }, angle);
      cases++;
    }
  t.diagnostic(`${cases} actual catalogue/reload/DOM/Canvas/projectile cases across three anatomies, two poses and both facings`);
});

// The independent V266 decoder never runs under SSR. Check its complete
// master and reconstruct every rest crop from that measured DOM transform.
// The ready Canvas still has to draw the seven real parts exactly once.
function compareTentacleToPendingDom(markup, f, kit, draws, depth, label) {
  const sources = m.clanLeaderTentacleSourcesV266(f.visual);
  assert.equal(sources.length, 7);
  assert.equal(markup.split(`src="${f.visual.src}"`).length - 1, 1, label + ": one whole master");
  assert.ok(!markup.includes(`data-modular-model="${kit.modelId}"`), label + ": pending");
  const placement = markup.match(/data-rig-placement="produced-weapon-whip"[^>]*z-index:(\d+)/);
  assert.ok(placement, label + ": registered master");
  assert.equal(Number(placement[1]), depth, label);
  const master = domSourceMatrix(markup, "produced-weapon-whip", { ...f.visual, id: f.visual.src });
  assert.deepEqual(draws.map(draw => draw.image.id).sort(), sources.map(source => source.src).sort(), label);
  for (const { part, matrix } of m.solveModularWeapon(kit)) {
    assert.ok(!markup.includes(`src="${part.src}"`), label + ": no partial kit");
    matrixClose(m.multiplyAffine(master, matrix), draws.find(draw => draw.image.id === part.src).matrix,
      .0005, label + ":" + part.id);
  }
}

test("V263 selected Viper sides and Clan Leader wrist retain their actual modular Hunt attachment", t => {
  let cases = 0;
  for (const modelId of ["viper-wrist-gauntlet-left-neca", "viper-wrist-gauntlet-right-neca", "clan-leader-tentacle-neca"])
    for (const facing of [-1, 1]) for (const pose of ["run", "climb"]) {
      const spec = m.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.find(row => row.modelId === modelId);
      const f = fixture(spec.weaponId, undefined, false, facing), base = m.defaultSave();
      const body = m.applyHunterMorphologyProfileV185(base.appearance, "hornhead-life-and-death");
      f.appearance = m.applyHunterOfficialVariantV181(body, spec.referenceId, spec.modelId);
      f.loadout.weaponIds = [spec.weaponId]; f.state.player.activeWeaponSlot = 0;
      f.state.player.bladeExtension = 1; f.state.player.gauntletOpen = 1;
      f.state.player.climbing = pose === "climb";
      f.visual = m.producedArsenalVisualFor(f.appearance, spec.weaponId);
      f.assets.hunterProducedArsenal = { [f.visual.id]: {
        id: f.visual.id, naturalWidth: f.visual.width, naturalHeight: f.visual.height,
      } };
      const kit = loadNativeParts(f);
      f.assets.hunterUserVariants = Object.fromEntries(m.userHunterVariantParts(f.appearance)
        .map(part => [part.id, { id: part.id }]));
      const frame = m.solveHunterRig({ pose, phase: .37, facing }), canvas = canvasRecorder();
      assert.equal(runtime.drawUserHunterInHunt(canvas.context, f.state, f.loadout, f.appearance, f.assets, frame, 1, false), true);
      const draws = canvas.draws.filter(draw => kit.parts.some(part => part.src === draw.image.id));
      assert.equal(draws.length, kit.parts.length, `${modelId}: one complete assembly, no master duplicate`);
      assert.equal(canvas.draws.some(draw => draw.image.id === f.visual.id), false);
      const markup = previewMarkup(f, { rigFrame: m.retargetUserHunterRigFrame(f.appearance, frame),
        pose, phase: .37, facing, bladesExtended: true, gauntletOpen: true });
      const slot = spec.weaponId === "wristblades" ? `produced-wristblades-${modelId}` : "produced-weapon-whip";
      if (modelId === m.CLAN_LEADER_TENTACLE_V264.modelId) {
        compareTentacleToPendingDom(markup, f, kit, draws, 49, `${modelId}:${pose}:${facing}`);
      } else for (const part of kit.parts) {
        const draw = draws.find(item => item.image.id === part.src);
        const dom = domSourceMatrix(markup, `${slot}-${part.id}`, {
          id: part.src, width: part.sourceRect.width, height: part.sourceRect.height,
        });
        matrixClose(dom, draw.matrix, .0005, `${modelId}:${pose}:${facing}:${part.id}`);
      }
      const root = kit.parts.find(part => part.parentId === null);
      const sourceMatrix = m.multiplyAffine(draws.find(draw => draw.image.id === root.src).matrix,
        { a: 1, b: 0, c: 0, d: 1, e: -root.sourceRect.x, f: -root.sourceRect.y });
      const owner = modelId === "viper-wrist-gauntlet-right-neca" ? "armBackLower" : "armFrontLower";
      const target = m.retargetUserHunterRigFrame(f.appearance, frame);
      const ownerMatrix = m.relativeBoneMatrix(target, bind, owner);
      const socket = spec.weaponId === "wristblades"
        ? point(m.producedArsenalWristbladeRegistration(f.visual, "classic", 1), f.visual.registration.rigPivot)
        : f.visual.registration.rigPivot;
      pointClose(point(sourceMatrix, f.visual.pivot), point(ownerMatrix, socket), 1e-8, `${modelId}: anatomical owner socket`);
      cases++;
    }
  t.diagnostic(`${cases} decoded Hunt kits with their DOM part or complete master placement`);
});

test("V264 Clan Leader right wrist stays anatomical on eight bodies in idle, walk and climb in both facings", t => {
  let cases = 0;
  for (const body of ["classic", "elder", "super", "feral", "huntress", "young", "hornhead-life-and-death", "spiked-tail-kenner"])
    for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "climb"]) for (const phase of [.07, .42]) {
      const f = fixture("whip", undefined, false, facing), original = m.defaultSave().appearance;
      const anatomy = body.includes("-") ? m.applyHunterMorphologyProfileV185(original, body) : { ...original, bodyMorphId: body };
      f.appearance = m.applyHunterOfficialVariantV181(anatomy, m.CLAN_LEADER_TENTACLE_V264.rightReference, m.CLAN_LEADER_TENTACLE_V264.modelId);
      f.appearance = m.normalizeSave({ ...m.defaultSave(), appearance: f.appearance }).appearance;
      assert.equal(f.appearance.bodyMorphId, anatomy.bodyMorphId, "normalization retains the tested anatomy");
      f.loadout.weaponIds = ["whip"]; f.state.player.activeWeaponSlot = 0;
      f.state.player.climbing = pose === "climb";
      f.visual = m.producedArsenalVisualFor(f.appearance, "whip");
      assert.equal(f.visual.registration.wristSide, "right");
      f.assets.hunterProducedArsenal = { [f.visual.id]: { id: f.visual.id, naturalWidth: f.visual.width, naturalHeight: f.visual.height } };
      const kit = loadNativeParts(f), frame = m.solveHunterRig({ pose, phase, facing });
      const target = m.retargetUserHunterRigFrame(f.appearance, frame), canvas = canvasRecorder();
      if (f.appearance.userVariant) {
        f.assets.hunterUserVariants = Object.fromEntries(m.userHunterVariantParts(f.appearance).map(part => [part.id, { id: part.id }]));
        assert.equal(runtime.drawUserHunterInHunt(canvas.context, f.state, f.loadout, f.appearance, f.assets, frame, 1, false), true);
      } else {
        runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, target, f.appearance, "back");
        runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, target, f.appearance, "front");
      }
      const draws = canvas.draws.filter(draw => kit.parts.some(part => part.src === draw.image.id));
      assert.equal(draws.length, 7, `${body}:${pose}:${facing}: all seven parts and no duplicate`);
      assert.equal(canvas.draws.some(draw => draw.image.id === f.visual.id), false);
      const markup = previewMarkup(f, { rigFrame: target, pose, phase, facing, gauntletOpen: true });
      compareTentacleToPendingDom(markup, f, kit, draws, 24, `${body}:${pose}:${facing}`);
      const root = kit.parts.find(part => part.parentId === null);
      const matrix = m.multiplyAffine(draws.find(draw => draw.image.id === root.src).matrix,
        { a: 1, b: 0, c: 0, d: 1, e: -root.sourceRect.x, f: -root.sourceRect.y });
      const owner = m.relativeBoneMatrix(target, bind, "armBackLower");
      pointClose(point(matrix, f.visual.pivot), point(owner, f.visual.registration.rigPivot), 1e-8, `${body}:${pose}:${facing}: right source socket`);
      const wrong = point(m.relativeBoneMatrix(target, bind, "armFrontLower"), { x: 205, y: 220 });
      assert.ok(Math.hypot(point(matrix, f.visual.pivot).x - wrong.x, point(matrix, f.visual.pivot).y - wrong.y) > 10);
      cases++;
    }
  t.diagnostic(`${cases} pending DOM masters and decoded Canvas kits; every source pivot follows the right anatomical forearm`);
});

test("V264 Clan Leader socket choice preserves melee controls and cannot create a front-arm projectile", () => {
  const model = m.CLAN_LEADER_TENTACLE_V264.modelId;
  const profile = m.resolveWeaponModelGameplay("whip", model);
  assert.equal(profile.rangedPrimary, false); assert.equal(profile.damageMultiplier, .72);
  assert.equal(profile.reachMultiplier, 1.2); assert.equal(profile.restrainSeconds, 1.05);
  assert.equal(profile.pullSpeedPx, 190); assert.equal(profile.maxTargetHits, 1);
  const attack = m.resolveWeaponModelAttack("whip", m.effectiveWeaponStats("whip", 0), 0, model);
  assert.equal(attack.family, "melee"); assert.equal(attack.projectileRadius, 0);
  assert.equal(attack.maxTargetHits, 1);
  for (const side of ["left", "right"]) for (const facing of [-1, 1]) {
    const appearance = m.applyHunterOfficialVariantV181(m.defaultSave().appearance,
      side === "right" ? m.CLAN_LEADER_TENTACLE_V264.rightReference : m.CLAN_LEADER_TENTACLE_V264.leftReference, model);
    const visual = m.producedArsenalVisualFor(appearance, "whip"); assert.equal(visual.muzzle, undefined);
    assert.equal(runtime.hunterWeaponProjectileOrigin(m.solveHunterRig({ pose: "idle", facing, phase: .42 }), "whip", .2, appearance), null);
  }
});

test("V265 both upper-chest tentacles share the DOM master transform and Hunt kit pose on eight bare anatomies", t => {
  let cases = 0;
  const c = m.CLAN_LEADER_TENTACLE_V265;
  for (const body of ["classic", "elder", "super", "feral", "huntress", "young", "hornhead-life-and-death", "spiked-tail-kenner"])
    for (const reference of [c.leftShoulderReference, c.rightShoulderReference])
      for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "climb"]) for (const phase of [.07, .42]) {
        const f = fixture("whip", undefined, false, facing), original = m.defaultSave().appearance;
        const anatomy = body.includes("-") ? m.applyHunterMorphologyProfileV185(original, body) : { ...original, bodyMorphId: body };
        f.appearance = m.applyHunterOfficialVariantV181(anatomy, reference, c.modelId);
        f.loadout.weaponIds = ["whip"]; f.state.player.activeWeaponSlot = 0; f.state.player.climbing = pose === "climb";
        f.visual = m.producedArsenalVisualFor(f.appearance, "whip");
        f.assets.hunterProducedArsenal = { [f.visual.id]: { id: f.visual.id, naturalWidth: f.visual.width, naturalHeight: f.visual.height } };
        const kit = loadNativeParts(f), frame = m.solveHunterRig({ pose, phase, facing });
        const target = m.retargetUserHunterRigFrame(f.appearance, frame), canvas = canvasRecorder();
        if (f.appearance.userVariant) {
          f.assets.hunterUserVariants = Object.fromEntries(m.userHunterVariantParts(f.appearance).map(part => [part.id, { id: part.id }]));
          assert.equal(runtime.drawUserHunterInHunt(canvas.context, f.state, f.loadout, f.appearance, f.assets, frame, 1, false), true);
        } else runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, target, f.appearance);
        const draws = canvas.draws.filter(draw => kit.parts.some(part => part.src === draw.image.id));
        assert.equal(draws.length, 7); assert.equal(canvas.draws.some(draw => draw.image.id === f.visual.id), false);
        const markup = previewMarkup(f, { rigFrame: target, pose, phase, facing, showArmor: false,
          showNativeArmor: false, showGauntlet: false, maskWorn: false, mountedCarry: pose === "climb" });
        compareTentacleToPendingDom(markup, f, kit, draws, 35, `${body}:${reference}:${pose}:${facing}`);
        const root = kit.parts.find(part => part.parentId === null);
        const matrix = m.multiplyAffine(draws.find(draw => draw.image.id === root.src).matrix,
          { a: 1, b: 0, c: 0, d: 1, e: -root.sourceRect.x, f: -root.sourceRect.y });
        const mount = m.clanLeaderShoulderMountV265(f.appearance, f.visual, target);
        pointClose(point(matrix, f.visual.pivot), mount.socket, 1e-8, "the rendered connector follows its collar socket");
        assert.equal(runtime.hunterWeaponProjectileOrigin(target, "whip", .2, f.appearance), null);
        cases++;
      }
  t.diagnostic(`${cases} decoded Hunt kits against pending DOM masters, seven part matrices per case, both explicit shoulders, no armor required by the DOM attachment`);
});

test("V265 Hunt keeps a complete source fallback and never borrows cannon or wrist aiming", () => {
  const c = m.CLAN_LEADER_TENTACLE_V265;
  for (const reference of [c.leftShoulderReference, c.rightShoulderReference]) {
    const f = fixture("whip", c.modelId, true, 1, -.8);
    f.appearance = m.applyHunterOfficialVariantV181(f.appearance, reference, c.modelId);
    f.visual = m.producedArsenalVisualFor(f.appearance, "whip");
    const frame = m.solveHunterRig({ pose: "idle", phase: .42, facing: 1, aimAngle: -.8, wristAimAngle: -.8 });
    const mount = m.clanLeaderShoulderMountV265(f.appearance, f.visual, frame), canvas = canvasRecorder();
    runtime.drawHunterHandWeapon(canvas.context, f.state, f.loadout, f.assets, frame, f.appearance);
    const draws = canvas.draws.filter(draw => draw.image.id === c.visualId); assert.equal(draws.length, 1);
    const expected = m.multiplyAffine(m.relativeBoneMatrix(frame, bind, "torso"),
      m.multiplyAffine(mount.registration, m.producedArsenalRigPlacement(f.visual).sourceToRig));
    matrixClose(draws[0].matrix, expected);
    const differentAim = canvasRecorder(); f.state.player.aimAngle = 1.1;
    runtime.drawHunterHandWeapon(differentAim.context, f.state, f.loadout, f.assets, frame, f.appearance);
    matrixClose(differentAim.draws.find(draw => draw.image.id === c.visualId).matrix, expected);
  }
});
