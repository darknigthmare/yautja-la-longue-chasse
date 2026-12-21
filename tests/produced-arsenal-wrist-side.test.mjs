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
const bundle = await build({
  stdin: { contents: `
    export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";
    export { default as ModularWeaponInspector } from "./app/game/ModularWeaponInspector.tsx";
    export { default as WeaponModelGameplayDetails } from "./app/game/WeaponModelGameplayDetails.tsx";
    export { defaultSave } from "./app/game/save.ts";
    export * from "./app/game/playerProstheticsVisualV1.ts";
    export * from "./app/game/biomaskPresentationV1.ts";
    export { biomaskWornV1 } from "./app/game/systems/biomaskLifecycleV1.ts";
    export { biomaskInspectionAllowsUserSlotV1 } from "./app/game/hunterBiomaskInspectionV1.ts";
    export * from "./app/game/hunterKneeGuardsV259.ts";
    export * from "./app/game/hunterOfficialEquipmentV258.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/hunterEquipmentReadinessV258.ts";
    export * from "./app/game/hunterMuzzleFlashV258.ts";
    export * from "./app/game/feralMedicompV258.ts";
    export * from "./app/game/systems/huntTrophyVictoryV282.ts";
    export { carriedFieldSpecimensV112 } from "./app/game/systems/fieldStashV112.ts";
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/hunterClanLeaderTentacleV265.ts";
    export { CLAN_LEADER_TENTACLE_V264, producedArsenalWristOwnerV264 } from "./app/game/hunterClanLeaderTentacleV266.ts";
    export { hunterDreadAdornmentLayersV264, drawHunterDreadAdornmentV264 } from "./app/game/hunterDreadAdornmentsV264.ts";
    export { userHunterSourceBitmapV1 } from "./app/game/userHunterSourceRectV1.ts";
    export { drawUserHunterFaceV264 } from "./app/game/userHunterFaceCanvasV264.ts";
    export { modularWeaponMeleePose } from "./app/game/systems/modularWeaponMeleePose.ts";
    export * from "./app/game/systems/phgCrossboltV282.ts";
    export * from "./app/game/systems/weaponModelGameplay.ts";
    export * from "./app/game/modularWeapons.ts";
    export * from "./app/game/hunterRig.ts";
    export * from "./app/game/hunterVisuals.ts";
    export * from "./app/game/userHunterVariants.ts";
    export * from "./app/game/hunterNativeAccessories.ts";
    export * from "./app/game/hunterGoldenAngelScabbardV252.ts";
    export * from "./app/game/hunterFeralBackpackV253.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/hunterOfficialEquipmentV258.ts";
    export * from "./app/game/hunterEquipmentReadinessV258.ts";
    export * from "./app/game/hunterKneeGuardsV259.ts";
    export * from "./app/game/hunterMuzzleFlashV258.ts";
    export * from "./app/game/hunterVisionV269.ts";
    export * from "./app/game/visionCanvas.ts";
    export * from "./app/game/hunterEquipmentColors.ts";
    export * from "./app/game/hunterAssembliesV188.ts";
    export * from "./app/game/hunterCasterColorsV188.ts";
    export * from "./app/game/systems/huntCasterMotionV1.ts";
    export { WEAPON_BY_ID } from "./app/game/data.ts";
    export * from "./app/game/hunterNativeColorCanvas.ts";
    export * from "./app/game/huntFacePerformance.ts";
    export * from "./app/game/systems/medicompPresentationV270.ts";
    export * from "./app/game/systems/huntFieldworkPresentationV272.ts";
    export * from "./app/game/systems/huntFieldworkPresentationV281.ts";
    export * from "./app/game/systems/huntCarcassCarryPresentationV278.ts";
    export { describeSuspendedCorpseV270 } from "./app/game/systems/huntRitualPresentationV270.ts";
    export { huntBloodProfileV270 } from "./app/game/systems/huntBloodV270.ts";
    export { ecologyV8EnemyForId } from "./app/game/ecologyV8.ts";
    export { enemyV7ForId } from "./app/game/enemyRosterV7.ts";
    export * from "./app/game/systems/huntSuspensionPresentationV271.ts";
    export { carcassSupportsForWorldV112 } from "./app/game/systems/carcassSupportsV112.ts";
    export { flayingToolWorkMultiplierV112, toolConditionAfterUsesV112 } from "./app/game/systems/harvestInventoryV112.ts";
    export { riteOperationSecondsV77 } from "./app/game/systems/ritesOfHuntV77.ts";
    export { createHuntMeleeState } from "./app/game/systems/huntMeleeCombat.ts";
    export * from "./app/game/systems/gauntletRigSpritesV139.ts";
    export { hunterWeaponIsCarried, hunterWeaponUsesHandAim, hunterWeaponUsesWristAim, hunterWeaponChargeRatio } from "./app/game/systems/huntSystems.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", outfile: "wrist-side-test.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const rawCatalogue = JSON.parse(await readFile(root + "app/game/data/producedArsenal.json", "utf8"));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["HUNTER_BIND_FRAME", "HUNTER_BACK_PARTS", "HUNTER_CORE_PARTS", "HUNTER_FRONT_PARTS", "clamp",
  "readyHuntOfficialEquipmentV258", "huntLasershotHandReadyV258",
  "externalCrossboltLoadedV282", "externalWeaponRecoilSecondsV285", "hunterWeaponRecoilSecondsV285", "hunterWeaponRecoilV285",
  "selectedHandWeapon", "hunterBackWristTentacleV266", "drawHunterHandWeapon",
  "externalHunterFrames", "huntCasterAssetBanksV1", "hunterDeathVisionAtV269", "hunterFaceIntentForPlayer", "huntFieldWorkSourceV281", "currentHuntFieldWorkV112", "currentHuntSuspensionV271", "currentHuntCarcassCarryV278",
  "applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer", "drawProducedArsenalLayer", "drawProducedHunterArsenal",
  "drawPlayerProstheticArmV1", "currentFieldTrophyVictoryV282",
  "hunterBiomaskWornV1", "hunterBiomaskAttachmentV1", "drawUserHunterInHunt", "drawHunterLayered", "drawHuntCasterEmissionV1", "drawHunterLayeredParts", "wristCannonAimAngle", "wristCannonActionBlocked", "hunterModelUsesWristAimV275", "hunterWeaponProjectileOrigin"];
const code = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, name); return node.getText(ast);
}).join("\n");
const renderInput = { frame: null };
const runtime = runInNewContext(`${ts.transpileModule(code, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText}\n({${names.join(",")}})`, {
  ...m, renderInput,
  // Keep the actual weapon painters, vision/face wrappers, layer ordering and
  // source transforms. The existing body-raster observation boundary follows
  // its production painter name; it still records the selected layer's slot.
  solvePlayerRigFrame: () => renderInput.frame,
  drawAtomicBodyPart(context, assets, frame, appearance, partId) { context.body(partId); },
  drawPaintedUserHunterLayerV251(context, image, layer) { context.body(layer.part.slot); },
  drawHunterBeltLoadout() {}, drawHunterWristCannon() {}, drawHunterWeaponMechanisms() {},
  drawWrappedLayerV145() {}, drawMarksV146() {},
  missionWearV146: () => 0, armorFilter: () => "none", wearFilterV146: () => "none",
  hunterNativeArmorAsset: () => ({}),
  pieceZoneColorsV148: () => null, casterZoneColorsV188: () => null,
});
const bind = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const multiply = m.multiplyAffine;
const models = ["viper-wrist-gauntlet-left-neca", "viper-wrist-gauntlet-right-neca"];
function close(actual, expected, tolerance = 1e-8, label = "value") {
  assert.ok(Math.abs(actual - expected) < tolerance, `${label}: ${actual} != ${expected}`);
}
function matrixClose(actual, expected, label, tolerance = .00001) {
  for (const key of ["a", "b", "c", "d", "e", "f"]) close(actual[key], expected[key], tolerance, `${label}.${key}`);
}
function recorder() {
  let matrix = identity();
  const stack = [], draws = [], events = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const state = stack.pop(); matrix = state.matrix; this.globalAlpha = state.alpha; },
    transform(a, b, c, d, e, f) { matrix = multiply(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const cos = Math.cos(angle), sin = Math.sin(angle); this.transform(cos, sin, -sin, cos, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    body(slot) { events.push({ kind: "body", slot }); },
    drawImage(image, x, y, width = image.naturalWidth, height = image.naturalHeight) {
      events.push({ kind: "image", src: image.src });
      draws.push({ src: image.src, alpha: this.globalAlpha,
        matrix: multiply(matrix, { a: width / image.naturalWidth, b: 0, c: 0, d: height / image.naturalHeight, e: x, f: y }) });
    },
  };
  return { context, draws, events };
}
function fixture(id, input, userVariant = false, weaponId = "wristblades") {
  const save = m.defaultSave("2026-12-07T10:00:00Z");
  let appearance = { ...save.appearance, biomaskId: null, trophyAdornmentId: "none",
    producedArsenalSelections: { [weaponId]: id } };
  if (userVariant) appearance = m.selectUserHunterVariant(appearance, "ref01-comic-blue-dreads");
  const visual = m.producedArsenalVisualFor(appearance, weaponId);
  assert.ok(visual, `${id}: installed catalogue identity`);
  const kit = m.modularWeaponKit(id);
  assert.ok(weaponId === "wristblades" ? kit?.includesHousing : kit?.includesMount, `${id}: own housing/support`);
  const image = (src, width = 256, height = 384) => ({ src, naturalWidth: width, naturalHeight: height });
  const parts = m.userHunterVariantParts(appearance);
  const assets = {
    hunterProducedArsenal: Object.fromEntries([[id, image(visual.src, visual.width, visual.height)],
      ...kit.parts.map(part => [part.src, image(part.src, part.sourceRect.width, part.sourceRect.height)])]),
    hunterUserVariants: Object.fromEntries(parts.map(part => [part.id, image(part.src)])),
    hunterBodyParts: Object.fromEntries(m.HUNTER_BODY_PART_IDS.map(id => [id, image(id)])),
    hunterArmor: {}, hunterPlasma: {}, hunterDreads: null,
    hunterWristblades: { housing: image("legacy-housing"), blades: image("legacy-blades") },
    hunterGauntlet: { base: image("legacy-computer"), lid: image("legacy-computer-lid") },
  };
  const frame = m.solveHunterRig(input);
  const state = { elapsed: 0, phase: "target", mud: { thermalVisibility: 1 }, damageTaken: 0, trophyCarried: false,
    player: { maskOn: false, aiming: input.aiming ?? false, aimAngle: input.aimAngle ?? 0, facing: input.facing,
      velocityX: input.speed ?? 0, velocityY: 0, grounded: input.pose !== "jump", melee: m.createHuntMeleeState(),
      bladeExtension: input.deployment, gauntletOpen: 0, activeWeaponSlot: 0, maxHealth: 100 } };
  const loadout = { ...save.loadout, weaponIds: [weaponId], armorId: "scout", gearIds: [] };
  const markup = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance,
    weaponIds: loadout.weaponIds, armorId: "scout", maskWorn: false, rigFrame: frame,
    pose: input.pose, facing: input.facing, phase: input.phase, aiming: input.aiming,
    aimAngle: input.aimAngle, bladesExtended: input.deployment === 1 }));
  return { appearance, visual, kit, assets, frame, state, loadout, markup };
}
function domPart(markup, slot, part) {
  const match = markup.match(new RegExp(`<span\\b[^>]*data-rig-placement="${slot}"[^>]*><img\\b[^>]*>`));
  assert.ok(match, slot);
  const [outer, image] = match[0].split("><img");
  const transform = outer.match(/transform:translate\(([-\d.e]+)%, ([-\d.e]+)%\) matrix\(([^)]+)\)/);
  assert.ok(transform, slot);
  const [a, b, c, d] = transform[3].split(",").map(Number);
  const property = key => Number(image.match(new RegExp(`(?:[;" ])${key}:([-\\d.e]+)%`))[1]);
  return { z: Number(outer.match(/z-index:([-\d.]+)/)[1]),
    matrix: multiply({ a, b, c, d, e: Number(transform[1]) * 2.56, f: Number(transform[2]) * 3.84 }, {
      a: property("width") * 2.56 / part.sourceRect.width, b: 0, c: 0,
      d: property("height") * 3.84 / part.sourceRect.height, e: property("left") * 2.56, f: property("top") * 3.84,
    }) };
}

function modularOwnerDepth(markup, slot, visual, modelId) {
  const ancestors = [];
  for (const [tag] of markup.matchAll(/<\/?span\b[^>]*>/g)) {
    if (tag.startsWith("</")) { ancestors.pop(); continue; }
    if (tag.includes(`data-rig-placement="${slot}"`)) {
      const parent = [...ancestors].reverse().find(ancestor => ancestor.includes("data-modular-visual=") || ancestor.includes("data-modular-model="));
      assert.ok(parent?.includes(`data-modular-visual="${visual.src}"`) && parent.includes(`data-modular-model="${modelId}"`),
        `${slot}: exact native modular owner`);
      const depth = Number(parent.match(/z-index:([-\d.]+)/)?.[1]);
      assert.ok(Number.isInteger(depth), `${slot}: integer owner depth`);
      return depth;
    }
    ancestors.push(tag);
  }
  assert.fail(`${slot}: native placement is missing`);
}

function domAssemblyDepth(markup, modelId) {
  const group = markup.match(new RegExp(`<span\\b[^>]*data-modular-model="${modelId}"[^>]*>`));
  assert.ok(group, `${modelId}: the actual assembly stacking context is present`);
  const depth = Number(group[0].match(/z-index:([-\d.]+)/)?.[1]);
  assert.ok(Number.isInteger(depth), `${modelId}: CSS assembly depth must be an integer`);
  return depth;
}

test("anatomical wrist metadata fails closed and unspecified historical weapons retain their exact fit", () => {
  for (const id of models) assert.ok(m.producedArsenalById(id));
  for (const wristSide of ["front", "Left", 1, null, ["left"], { side: "left" }]) {
    const raw = structuredClone(rawCatalogue);
    raw.assets.find(asset => asset.id === models[0]).registration.wristSide = wristSide;
    assert.ok(!m.compileProducedArsenalCatalogue(raw).entries.some(entry => entry.id === models[0]));
  }
  const raw = structuredClone(rawCatalogue);
  raw.assets.find(asset => asset.id === models[0]).registration.anchor = "hand-grip";
  assert.ok(!m.compileProducedArsenalCatalogue(raw).entries.some(entry => entry.id === models[0]));
  for (const id of ["jungle-wrist-blades", "assassin-wristblade-neca"]) {
    const visual = m.producedArsenalEntryVisual(m.producedArsenalById(id));
    assert.equal(m.producedArsenalWristbladeBone(visual), "armBackLower");
    for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) for (const deployment of [0, .4, 1]) {
      const fit = m.hunterWristbladeRegistrationMatrix(morph);
      const expected = m.modularWeaponKit(id)?.includesHousing ? fit
        : multiply(fit, { a: 1, b: 0, c: 0, d: 1, e: -46 * (1 - deployment), f: 0 });
      matrixClose(m.producedArsenalWristbladeRegistration(visual, morph, deployment), expected, `${id}:${morph}`);
    }
  }
});

test("both real Viper kits use the correct forearm in DOM and both Hunt painters, with identical per-part transforms", t => {
  let cases = 0;
  for (const id of models) for (const userVariant of [false, true]) for (const facing of [-1, 1])
    for (const pose of ["idle", "run", "jump", "climb"]) for (const deployment of [0, 1]) {
      const f = fixture(id, { pose, phase: .37, facing, deployment }, userVariant);
      const left = id === models[0], bone = left ? "armFrontLower" : "armBackLower";
      assert.equal(m.producedArsenalWristbladeBone(f.visual), bone);
      assert.equal(f.visual.registration.wristSide, left ? "left" : "right");
      const canvas = recorder(); renderInput.frame = f.frame;
      runtime.drawHunterLayered(canvas.context, f.state, f.loadout, f.appearance, f.assets, 1, false);
      const frame = userVariant ? m.retargetUserHunterRigFrame(f.appearance, f.frame) : f.frame;
      const mount = multiply(m.relativeBoneMatrix(frame, bind, bone),
        m.producedArsenalWristbladeRegistration(f.visual, userVariant ? "classic" : f.appearance.bodyMorphId, deployment));
      const sourceToRig = m.producedArsenalRigPlacement(f.visual).sourceToRig;
      const draws = canvas.draws.filter(draw => f.kit.parts.some(part => part.src === draw.src));
      assert.equal(draws.length, f.kit.parts.length, id);
      assert.equal(domAssemblyDepth(f.markup, id), left ? 48 : 31, `${id}: anatomical forearm assembly depth`);
      for (const { part, matrix } of m.solveModularWeapon(f.kit, { deployment })) {
        const actual = draws.find(draw => draw.src === part.src), expected = multiply(mount, multiply(sourceToRig, matrix));
        matrixClose(actual.matrix, expected, `${id}:${pose}:${part.id}:Canvas`);
        const slot = `produced-wristblades-${id}-${part.id}`;
        const dom = domPart(f.markup, slot, part);
        matrixClose(dom.matrix, actual.matrix, `${id}:${pose}:${part.id}:DOM`);
        assert.ok(Number.isInteger(dom.z), `${id}:${part.id}: CSS part depth must be an integer`);
        assert.equal(dom.z, Math.round(part.z), `${id}:${part.id}: native order inside its forearm stacking context`);
        assert.equal(dom.z, Math.round(part.z), `${id}: integer local part depth`);
        assert.equal(modularOwnerDepth(f.markup, slot, f.visual, f.kit.modelId), left ? 48 : 31, `${id}: forearm depth`);
        assert.equal(actual.alpha, 1, `${id}: housing stays visible while retracted`);
      }
      const nativePivot = m.transformPoint(multiply(mount, sourceToRig), f.visual.pivot);
      const expectedSocket = left ? { x: 197.2 + m.GAUNTLET_FRONT_ARM_V145.shiftXByMorph[userVariant ? "classic" : f.appearance.bodyMorphId], y: 185.8 }
        : m.transformPoint(m.hunterWristbladeRegistrationMatrix(userVariant ? "classic" : f.appearance.bodyMorphId), { x: 198, y: 211 });
      const socket = m.transformPoint(m.relativeBoneMatrix(frame, bind, bone), expectedSocket);
      close(nativePivot.x, socket.x); close(nativePivot.y, socket.y);
      const elbow = m.transformPoint(m.relativeBoneMatrix(frame, bind, bone), m.HUNTER_RIG_BIND_POINTS[bone]);
      const hand = m.transformPoint(m.relativeBoneMatrix(frame, bind, bone), m.HUNTER_RIG_BIND_POINTS[left ? "handFront" : "handBack"]);
      const nativeForward = multiply(mount, sourceToRig);
      const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y), axisLength = Math.hypot(nativeForward.a, nativeForward.b);
      close(nativeForward.a / axisLength, (hand.x - elbow.x) / length);
      close(nativeForward.b / axisLength, (hand.y - elbow.y) / length);
      const weaponIndex = canvas.events.findIndex(event => event.src === f.kit.parts[0].src);
      const torsoIndex = canvas.events.findIndex(event => event.kind === "body" && event.slot === "torso");
      const forearmIndex = side => canvas.events.findIndex(event => event.kind === "body"
        && event.slot === `${userVariant ? "forearm" : "lower-arm"}-${side}`);
      assert.ok(weaponIndex > forearmIndex(left ? "front" : "back"), `${id}: housing draws over its own forearm`);
      if (left) assert.ok(weaponIndex > torsoIndex, `${id}: left housing draws in front of the torso`);
      else {
        assert.ok(weaponIndex < forearmIndex("front"), `${id}: historical right housing stays behind the near arm`);
        // Native body collections author their torso at z=25; retain their
        // existing right-wrist z=31 instead of silently reordering old models.
        if (!userVariant) assert.ok(weaponIndex < torsoIndex, `${id}: standard far housing stays behind the torso`);
      }
      assert.ok(!canvas.draws.some(draw => draw.src === "legacy-housing" || draw.src === "legacy-blades"), `${id}: no duplicate blades or housing`);
      if (left) {
        assert.ok(!canvas.draws.some(draw => draw.src.startsWith("legacy-computer")));
        assert.ok(!canvas.events.some(event => event.kind === "body" && event.slot === "gauntlet-front"));
        assert.doesNotMatch(f.markup, /data-rig-slot="(?:gauntlet-base|gauntlet-lid|user-variant-gauntlet-front)"/);
      }
      cases++;
    }
  t.diagnostic(`${cases} equipped cases; standard and native variant bodies, four poses, two facings, retracted/deployed`);
});

test("complete modular casters share compact poses and the moving barrel muzzle across DOM and both Hunt painters", t => {
  const ids = ["wolf-plasma-caster-avpr", "scar-plasma-caster-avp", "celtic-plasma-caster-avp", "chopper-plasma-caster-avp"];
  let cases = 0;
  for (const id of ids) for (const userVariant of [false, true])
    for (const pose of ["idle", "run", "climb", "extract"]) for (const facing of [-1, 1]) for (const localAim of [-.45, .35]) {
      const input = { pose, facing, phase: .37, speed: 220, aiming: true,
        aimAngle: facing > 0 ? localAim : Math.PI - localAim, extractionProgress: .4, deployment: 1 };
      const f = fixture(id, input, userVariant, "plasma-caster");
      renderInput.frame = f.frame;
      const canvas = recorder();
      runtime.drawHunterLayered(canvas.context, f.state, f.loadout, f.appearance, f.assets, 1, false);
      for (const part of f.kit.parts) {
        const drawn = canvas.draws.filter(draw => draw.src === part.src);
        assert.equal(drawn.length, 1, `${id}/${pose}/${facing}/${userVariant}/${part.id}: exactly one native part`);
        const dom = domPart(f.markup, `produced-caster-${part.id}`, part);
        matrixClose(drawn[0].matrix, dom.matrix, `${id}/${pose}/${facing}/${userVariant}/${part.id}`, .0005);
      }
      const barrel = f.kit.parts.find(part => part.role === "barrel");
      assert.ok(barrel, `${id}: authored barrel`);
      const rendered = canvas.draws.find(draw => draw.src === barrel.src);
      const renderedMuzzle = m.transformPoint(rendered.matrix, {
        x: f.visual.muzzle.x - barrel.sourceRect.x, y: f.visual.muzzle.y - barrel.sourceRect.y,
      });
      const emitted = runtime.hunterWeaponProjectileOrigin(f.frame, "plasma-caster", input.aimAngle, f.appearance);
      close(emitted.x, renderedMuzzle.x, 1e-8, `${id}/${pose}: rendered muzzle X`);
      close(emitted.y, renderedMuzzle.y, 1e-8, `${id}/${pose}: rendered muzzle Y`);
      if (pose === "climb" || pose === "extract") {
        const frame = userVariant ? m.retargetUserHunterRigFrame(f.appearance, f.frame) : f.frame;
        const cannon = m.relativeBoneMatrix(frame, bind, "casterCannon");
        const mount = m.producedArsenalCasterRegistration(f.visual, cannon,
          m.relativeBoneMatrix(frame, bind, m.producedArsenalCasterShoulderBone(f.visual)));
        const staticMuzzle = m.producedArsenalMuzzlePoint(f.visual, multiply(cannon, mount));
        assert.ok(Math.hypot(emitted.x - staticMuzzle.x, emitted.y - staticMuzzle.y) > .1,
          `${id}/${pose}: the barrel must actually move away from its unfolded launch point`);
      }
      cases++;
    }
  t.diagnostic(`${cases} equipped caster cases, ${cases * 3} part matrices; both body painters, both facings, four poses, two aim angles`);
});

test("inspection shows each model's actions and computed upgrade values, including distinct Viper wrists", () => {
  for (const id of models) {
    const markup = renderToStaticMarkup(createElement(m.ModularWeaponInspector, { visualId: id, upgradeLevel: 2 }));
    assert.ok(markup.includes(`data-weapon-gameplay="${id}"`));
    assert.match(markup, /data-upgrade-level="2"/);
    assert.ok(markup.includes(id === models[0] ? "avant-bras gauche" : "avant-bras droit"));
    for (const key of ["damage", "cooldown", "reach", "energy"]) assert.ok(markup.includes(`data-weapon-stat="${key}"`));
    assert.match(markup, /combo de trois coups/);
  }
  const entry = m.producedArsenalById("scar-wrist-blades-avp");
  const value = level => renderToStaticMarkup(createElement(m.WeaponModelGameplayDetails, { entry, level }))
    .match(/data-weapon-stat="damage">([^<]+)/)[1];
  assert.notEqual(value(0), value(2), "saved upgrades must change the displayed resolved damage");
  const charged = renderToStaticMarkup(createElement(m.WeaponModelGameplayDetails, { entry: m.producedArsenalById("scar-plasma-caster-avp") }));
  assert.match(charged, /charge maximale/); assert.match(charged, /data-weapon-stat="damage">[^<]+ → [^<]+/);
  const bleeding = renderToStaticMarkup(createElement(m.WeaponModelGameplayDetails, { entry: m.producedArsenalById("samurai-katana-phg") }));
  assert.match(bleeding, /Saignement par entaille/); assert.match(bleeding, /Entailles cumulables/);
});

test("support calculators show zero damage at every upgrade, while Jotun keeps its sonic damage and Combisticks their melee actions", () => {
  const render = (id, level = 0) => {
    const entry = m.producedArsenalById(id); assert.ok(entry, `${id}: installed identity`);
    return renderToStaticMarkup(createElement(m.WeaponModelGameplayDetails, { entry, level }));
  };
  for (const id of ["jungle-wrist-gauntlet", "city-wrist-gauntlet", "feral-wrist-shield",
    "jungle-articulated-arm", "scar-articulated-arm-avp", "witch-scout-drone-phg", "falconer-drone"]) {
    for (const level of [0, 1, 2]) assert.match(render(id, level), /data-weapon-stat="damage">0<\//,
      `${id}: support action never acquires the damaging family variant's stats`);
  }
  const sonicDamage = [0, 1, 2].map(level => {
    const markup = render("jotun-shock-gauntlet-phg", level); assert.match(markup, /cône sonique/);
    return Number(markup.match(/data-weapon-stat="damage">([^<]+)/)[1].replace(",", "."));
  });
  assert.ok(sonicDamage[0] > 0 && sonicDamage[1] > sonicDamage[0] && sonicDamage[2] > sonicDamage[1]);
  for (const entry of m.PRODUCED_ARSENAL.filter(entry => entry.binding.kind === "weapon" && entry.binding.id === "combistick")) {
    const markup = render(entry.id);
    for (const action of ["combo de trois coups", "lourd", "aérien", "parade", "projection", "exécution", "lancer", "récupération"])
      assert.ok(markup.includes(action), `${entry.id}: ${action} exposed in the real component`);
  }
});

test("V265 native collar tentacles draw once over the torso and below the head/front limbs", () => {
  const c = m.CLAN_LEADER_TENTACLE_V265;
  for (const side of ["shoulder-left", "shoulder-right"]) for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "climb"]) {
    const f = fixture(models[0], { pose, phase: .42, facing, deployment: 0 });
    f.appearance = { ...f.appearance, producedArsenalSelections: { whip: c.modelId }, clanLeaderTentacleMountV265: side,
      officialSelectionsV181: { [side === "shoulder-left" ? "epaule-gauche" : "epaule-droite"]:
        side === "shoulder-left" ? c.leftShoulderReference : c.rightShoulderReference } };
    f.loadout.weaponIds = ["whip"];
    // The rear and front painters are both invoked. Count the draw of the
    // real visual with its kit still pending, not calls to the hand helper.
    const visual = m.producedArsenalVisualFor(f.appearance, "whip");
    assert.equal(visual.id, c.visualId);
    f.assets.hunterProducedArsenal[visual.id] = { src: visual.src, naturalWidth: visual.width, naturalHeight: visual.height };
    f.state.projectiles = [];
    Object.assign(f.state.player, { weaponAmmo: [-1], weaponCooldown: 0 });
    const canvas = recorder(); renderInput.frame = f.frame;
    runtime.drawHunterLayered(canvas.context, f.state, f.loadout, f.appearance, f.assets, 1, false);
    const events = canvas.events.filter(event => event.kind === "body" || event.src === visual.src)
      .map(event => event.kind === "body" ? event.slot : "tentacle-v265");
    assert.equal(events.filter(slot => slot === "tentacle-v265").length, 1, "one full attachment, no later hand pass");
    const index = events.indexOf("tentacle-v265");
    assert.ok(index > events.indexOf("torso")); assert.ok(index < events.indexOf("head"));
    assert.ok(index < events.indexOf("upper-arm-front"));
  }
});
