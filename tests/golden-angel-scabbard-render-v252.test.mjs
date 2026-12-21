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
    export { defaultSave, normalizeSave } from "./app/game/save.ts";
    export * from "./app/game/playerProstheticsVisualV1.ts";
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/systems/weaponModelGameplay.ts";
    export * from "./app/game/modularWeapons.ts";
    export { modularWeaponMeleePose } from "./app/game/systems/modularWeaponMeleePose.ts";
    export * from "./app/game/systems/phgCrossboltV282.ts";
    export * from "./app/game/hunterGoldenAngelScabbardV252.ts";
    export * from "./app/game/hunterFeralBackpackV253.ts";
    export * from "./app/game/hunterClanLeaderTentacleV266.ts";
    export * from "./app/game/hunterClanLeaderTentacleV265.ts";
    export * from "./app/game/feralMedicompV258.ts";
    export * from "./app/game/hunterMuzzleFlashV258.ts";
    export * from "./app/game/hunterOfficialEquipmentV258.ts";
    export * from "./app/game/hunterEquipmentReadinessV258.ts";
    export * from "./app/game/hunterKneeGuardsV259.ts";
    export * from "./app/game/hunterOfficialEquipmentArsenalV258.ts";
    export * from "./app/game/hunterRig.ts";
    export * from "./app/game/userHunterVariants.ts";
    export * from "./app/game/hunterNativeAccessories.ts";
    export * from "./app/game/hunterVisionV269.ts";
    export * from "./app/game/visionCanvas.ts";
    export * from "./app/game/hunterEquipmentColors.ts";
    export * from "./app/game/hunterAssembliesV188.ts";
    export * from "./app/game/hunterNativeColorCanvas.ts";
    export * from "./app/game/huntFacePerformance.ts";
    export * from "./app/game/systems/medicompPresentationV270.ts";
    export * from "./app/game/systems/huntFieldPresentationV112.ts";
    export * from "./app/game/systems/huntFieldworkPresentationV272.ts";
    export * from "./app/game/systems/huntFieldworkPresentationV281.ts";
    export * from "./app/game/systems/huntRitualPresentationV270.ts";
    export * from "./app/game/systems/huntSuspensionPresentationV271.ts";
    export * from "./app/game/systems/huntCarcassCarryPresentationV278.ts";
    export * from "./app/game/systems/anatomyHarvestV112.ts";
    export * from "./app/game/systems/anatomyProfilesV282.ts";
    export * from "./app/game/systems/huntCorpseSourceMasksV282.ts";
    export * from "./app/game/systems/huntHumanPartMasksV282.ts";
    export * from "./app/game/systems/huntTrophyVictoryV282.ts";
    export { carriedFieldSpecimensV112 } from "./app/game/systems/fieldStashV112.ts";
    export { huntBloodProfileV270 } from "./app/game/systems/huntBloodV270.ts";
    export { ecologyV8EnemyForId } from "./app/game/ecologyV8.ts";
    export { enemyV7ForId } from "./app/game/enemyRosterV7.ts";
    export * from "./app/game/hunterLeapPose.ts";
    export { predatorLeapState } from "./app/game/systems/predatorLeapHunt.ts";
    export { buildHuntFieldGadgetContextV1 } from "./app/game/huntFieldGadgetBridgeV1.ts";
    export { carcassSupportsForWorldV112 } from "./app/game/systems/carcassSupportsV112.ts";
    export { flayingToolWorkMultiplierV112, toolConditionAfterUsesV112 } from "./app/game/systems/harvestInventoryV112.ts";
    export { riteOperationSecondsV77, createRitesOfHuntV77, registerRitePreyV77, startHuntRiteV77, stepHuntRiteV77 } from "./app/game/systems/ritesOfHuntV77.ts";
    export { createHuntMeleeState } from "./app/game/systems/huntMeleeCombat.ts";
    export { hunterNativeArmorAsset } from "./app/game/hunterNativeOutfits.ts";
    export * from "./app/game/hunterVisuals.ts";
    export { gauntletFrontArmMatrixV145 } from "./app/game/systems/gauntletRigSpritesV139.ts";
    export { hunterWeaponIsCarried, hunterWeaponUsesHandAim, hunterWeaponUsesWristAim, hunterWeaponChargeRatio } from "./app/game/systems/huntSystems.ts";
    export { traversalAvatarLayersV246 } from "./app/game/homeworldTraversalAvatarV246.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
// Keep the real carry and field-work guards used by the current solve/draw
// path. An inactive carry still calls its native selector; admitted flaying
// uses the V281 source anchors and solver rather than a legacy stand-in.
const names = ["HUNTER_HAND_WEAPON_PIVOT", "HUNTER_BIND_FRAME", "HUNTER_BACK_PARTS", "HUNTER_CORE_PARTS", "HUNTER_FRONT_PARTS",
  "externalHunterFrames", "huntCasterAssetBanksV1", "hunterDeathVisionAtV269", "hunterFaceIntentForPlayer", "currentHuntFieldWorkV112", "currentHuntFieldGadgetWorkV1", "currentHuntSuspensionV271", "currentHuntCarcassCarryV278", "huntFieldWorkSourceV281", "drawHarvestedSkullInHandV270", "currentFieldTrophyVictoryV282", "externalCrossboltLoadedV282", "externalWeaponRecoilSecondsV285", "hunterWeaponRecoilSecondsV285", "hunterWeaponRecoilV285",
  "clamp", "selectedHandWeapon", "equippedWeapon", "applyAffine", "drawRegisteredLayer", "drawRegisteredHunterLayer",
  "drawProducedArsenalLayer", "drawProducedHunterArsenal", "drawHunterHandWeapon", "drawHunterWristCannon",
  "drawHunterWeaponMechanisms", "hunterBackWristTentacleV266", "drawUserHunterInHunt", "drawHunterLayered", "drawHunterLayeredParts", "hunterModelUsesWristAimV275",
  "solvePlayerRigFrame", "producedArsenalRuntimeVisuals", "queueUserHunterVariantRuntime", "hunterAppearanceForLoadedVariant",
  "requiredUserHunterPartsV258", "readyHuntOfficialEquipmentV258", "huntLasershotHandReadyV258"];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, name); return node.getText(ast);
});
const code = ts.transpileModule([...new Set(declarations)].join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const runtime = runInNewContext(`${code}\n({${names.join(",")}})`, {
  ...m,
  // Body paint and unrelated costume layers are markers here, not pixel tests.
  // The actual production branches, rig, source registration, clip paths and
  // Canvas hand/dorsal draw calls execute unchanged. The browser recipe checks
  // retained PNG pixels and anatomy/dread occlusion separately.
  pieceZoneColorsV148: () => null, casterZoneColorsV188: () => null,
  armorFilter: () => "none", bodyFilter: () => "none",
  missionWearV146: () => 0, wearFilterV146: () => "none",
  drawPaintedUserHunterLayerV251(context, image) { context.recordBody(image.id); },
  drawFallbackCharacter(context) { context.recordBody("native-body"); },
  drawHunterBeltLoadout() {}, drawWrappedLayerV145() {}, drawMarksV146() {},
});
const sources = m.goldenAngelScabbardSourcesV252();
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const fakeImage = visual => ({ id: visual.id, src: visual.src,
  naturalWidth: visual.width ?? 1024, naturalHeight: visual.height ?? 1536 });

function recorder() {
  let matrix = identity(), clips = [], path = [];
  const stack = [], draws = [], events = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, clips: [...clips], alpha: this.globalAlpha }); },
    restore() { const saved = stack.pop(); matrix = saved.matrix; clips = saved.clips; this.globalAlpha = saved.alpha; },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(angle) { const cos = Math.cos(angle), sin = Math.sin(angle); this.transform(cos, sin, -sin, cos, 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    beginPath() { path = []; }, moveTo(x, y) { path.push({ x, y }); }, lineTo(x, y) { path.push({ x, y }); },
    closePath() {}, rect(x, y, width, height) { path.push({ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }); },
    // Record anatomy/source draws above; the real field-work painter also
    // exercises Canvas primitive operations without creating source images.
    fillRect() {}, strokeRect() {}, fill() {}, stroke() {}, setLineDash() {},
    clip() { clips.push({ matrix: { ...matrix }, points: [...path] }); },
    recordBody(id) { events.push({ kind: "body", id }); },
    drawImage(image, x, y, width, height) {
      const draw = { image, clips: [...clips], alpha: this.globalAlpha,
        matrix: m.multiplyAffine(matrix, { a: width / image.naturalWidth, b: 0, c: 0,
          d: height / image.naturalHeight, e: x, f: y }) };
      draws.push(draw); events.push({ kind: "image", id: image.id });
    },
  };
  return { context, draws, events };
}

function fixture(body = "native", facing = 1, activeSlot = 0, pose = "idle") {
  const save = m.defaultSave("2026-12-08T00:00:00.000Z");
  let appearance = { ...m.selectGoldenAngelScabbardV252(save.appearance, m.GOLDEN_ANGEL_SCABBARD_V252.referenceId),
    trophyAdornmentId: "none", producedArsenalSelections: { sword: "golden-angel-sword", rifle: "broken-tusk-rifle-neca" } };
  if (body !== "native") appearance = m.selectUserHunterVariant(appearance, body);
  const loadout = { ...save.loadout, armorId: "scout", weaponIds: ["rifle", "sword"], gearIds: [] };
  const state = { elapsed: .37, phase: "target", mud: { thermalVisibility: 1 },
    trophyExtracting: pose === "extract", trophyExtraction: .4, trophyVictory: null,
    trophyCarried: false, projectiles: [], damageTaken: 0,
    player: { x: 300, y: 350, width: 72, height: 116, grounded: true,
      climbing: pose === "climb", velocityX: pose === "run" ? 180 : 0, velocityY: 0,
      aiming: true, facing, aimAngle: facing === 1 ? .35 : Math.PI - .35,
      activeWeaponSlot: activeSlot, weaponAmmo: [8, -1], weaponCooldown: 0,
      maskOn: false, health: 100, maxHealth: 100, gauntletOpen: 0, melee: m.createHuntMeleeState() } };
  const frame = runtime.solvePlayerRigFrame(state);
  const assets = {
    hunterProducedArsenal: Object.fromEntries(runtime.producedArsenalRuntimeVisuals(appearance, loadout).map(visual => [visual.id, fakeImage(visual)])),
    hunterUserVariants: Object.fromEntries(m.userHunterVariantLayers(appearance, frame, false).map(layer => [layer.part.id, fakeImage(layer.part)])),
    hunterBodyParts: {}, hunterBodyFull: null, hunterDreads: null, hunterArmor: {},
    hunterGauntlet: { base: null, lid: null }, hunterWeapons: {},
  };
  return { save, appearance, loadout, state, assets };
}
function render(f) {
  const canvas = recorder();
  runtime.drawHunterLayered(canvas.context, f.state, f.loadout, f.appearance, f.assets, .73);
  return canvas;
}
function matching(draws, id) { return draws.filter(draw => draw.image.id === id); }
function matrixClose(a, b) { for (const key of ["a", "b", "c", "d", "e", "f"]) assert.ok(Math.abs(a[key] - b[key]) < 1e-8, key); }

function beginFieldWork(f) {
  const { player } = f.state, runId = "scabbard-render", missionId = "jungle-vey";
  const proof = { id: "scabbard-prey", sourceEnemyId: "hell-hound-stalker", label: "Fixture prey",
    kind: "beast", defeated: true, active: true, health: 0, worthy: true, protectedPrey: false,
    defeatedAt: 0, x: player.x + player.width / 2 + 20, y: player.y + player.height };
  const context = { runId, missionId, actor: { x: player.x + player.width / 2, y: player.y + player.height },
    health: player.health, suspended: false, flayingToolOwned: true, prey: [proof], supports: [], grounded: true, climbing: false };
  const advance = (state, seconds) => {
    for (let remaining = seconds; remaining > 1e-8;) {
      const step = Math.min(1 / 60, remaining);
      state = m.stepHuntRiteV77(state, step, context).state; remaining -= step;
    }
    return state;
  };
  const registered = m.registerRitePreyV77(m.createRitesOfHuntV77(runId, missionId), proof, context);
  assert.equal(registered.accepted, true);
  const analysis = m.startHuntRiteV77(registered.state, proof.id, "analyze", context);
  assert.equal(analysis.accepted, true);
  const analyzed = advance(analysis.state, m.riteOperationSecondsV77("analyze", proof.sourceEnemyId));
  assert.equal(analyzed.corpses[0].analyzed, true);
  const operation = m.startHuntRiteV77(analyzed, proof.id, "flay", context);
  assert.equal(operation.accepted, true);
  f.state.huntRites = advance(operation.state, m.riteOperationSecondsV77("flay", proof.sourceEnemyId) / 2);
  f.state.enemies = [{ id: proof.id, archetype: proof.sourceEnemyId, alive: false, active: true, health: 0, width: 40, height: 60 }];
  const work = runtime.currentHuntFieldWorkV112(f.state);
  assert.ok(work && work.action === "flay" && work.progress > 0 && work.progress < 1,
    "The actual admitted rite must own the field-work pose and occupied-hand guard");
}

test("the actual native and modular Hunt renderers keep the other active firearm while Golden is stowed", t => {
  let cases = 0;
  for (const body of ["native", "observations-spiked-tail", "observations-bone-crown"])
    for (const facing of [-1, 1]) for (const pose of ["idle", "run", "climb", "extract"]) {
      const f = fixture(body, facing, 0, pose), canvas = render(f);
      const rifle = m.producedArsenalVisualFor(f.appearance, "rifle");
      assert.equal(matching(canvas.draws, rifle.id).length, 1, `${body}/${facing}/${pose}: active rifle remains in hand`);
      assert.equal(matching(canvas.draws, sources.sheath.id).length, 1);
      const hilt = matching(canvas.draws, sources.sword.id);
      assert.equal(hilt.length, 1, "one clipped hilt, never a second sword in the hand");
      assert.equal(hilt[0].clips.length, 1, "the sword draw uses the measured hilt clipping plane");
      assert.ok(hilt[0].clips[0].points.length >= 3);
      assert.equal(matching(canvas.draws, rifle.id)[0].clips.length, 0, "hilt clipping does not leak into the active rifle");
      const withoutSword = render({ ...f, loadout: { ...f.loadout, weaponIds: ["rifle"] } });
      matrixClose(matching(canvas.draws, rifle.id)[0].matrix, matching(withoutSword.draws, rifle.id)[0].matrix);
      const bodyIndex = canvas.events.findIndex(event => event.kind === "body");
      assert.ok(bodyIndex > 0);
      for (const id of [sources.sheath.id, sources.sword.id])
        assert.ok(canvas.events.findIndex(event => event.id === id) < bodyIndex, `${id} must be behind the first anatomy draw`);
      for (const draw of canvas.draws) assert.equal(draw.alpha, .73, "dorsal layers retain the actor transparency");
      cases++;
    }
  t.diagnostic(`${cases} actual renderer cases; other-weapon matrices match the same actor without the sword`);
});

test("Feral, Golden and an active rifle coexist in the actual renderers without loading or painting the replaced modular backpack", t => {
  const backpackSource = m.feralBackpackSourceV253();
  let cases = 0;
  for (const body of ["native", "observations-spiked-tail", "observations-hornhead"])
    for (const facing of [-1, 1]) for (const pose of ["idle", "run", "climb", "extract"]) {
      const base = fixture(body, facing, 0, pose), previous = render(base);
      const appearance = m.selectFeralBackpackV253(base.appearance, m.FERAL_BACKPACK_V253.referenceId);
      const f = { ...base, appearance, assets: { ...base.assets,
        // The real loader also prepares a selected mask while it is not worn.
        // Remove only the replaced backpack below, not unrelated hidden assets.
        hunterUserVariants: Object.fromEntries(m.userHunterVariantParts(appearance).map(part => [part.id, fakeImage(part)])),
        hunterProducedArsenal: { ...base.assets.hunterProducedArsenal, [backpackSource.id]: fakeImage(backpackSource) } } };
      const replaced = m.userHunterVariantParts(appearance).filter(part => part.slot === "backpack");
      for (const part of replaced) delete f.assets.hunterUserVariants[part.id];
      assert.strictEqual(runtime.hunterAppearanceForLoadedVariant(appearance, f.assets), appearance,
        "a missing hidden backpack must not replace the chosen anatomy by its native fallback");
      const requested = [];
      runtime.queueUserHunterVariantRuntime(appearance, f.assets, src => requested.push(src));
      for (const part of replaced) assert.ok(!requested.includes(part.src), "a replaced source is not queued");
      const canvas = render(f), draws = matching(canvas.draws, backpackSource.id);
      assert.equal(draws.length, 1, `${body}/${facing}/${pose}`);
      assert.equal(draws[0].alpha, .73);
      assert.equal(draws[0].clips.length, 1);
      assert.ok(canvas.events.findIndex(event => event.id === backpackSource.id)
        < canvas.events.findIndex(event => event.kind === "body"));
      for (const part of replaced) assert.ok(!canvas.events.some(event => event.id === part.id));
      const rifle = m.producedArsenalVisualFor(appearance, "rifle");
      matrixClose(matching(canvas.draws, rifle.id)[0].matrix, matching(previous.draws, rifle.id)[0].matrix);
      assert.equal(matching(canvas.draws, rifle.id)[0].clips.length, 0, "dorsal clipping does not leak into the rifle");
      assert.equal(matching(canvas.draws, sources.sheath.id).length, 1);
      assert.equal(matching(canvas.draws, sources.sword.id).length, 1);
      const input = runtime.solvePlayerRigFrame(f.state);
      const traversal = m.traversalAvatarLayersV246({ appearance, armorId: "scout", weaponIds: ["rifle", "sword"] }, input, true);
      assert.equal(traversal.filter(layer => layer.backpack).length, 1);
      for (const part of replaced) assert.ok(!traversal.some(layer => layer.id === part.id));
      const markup = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, weaponIds: ["rifle", "sword"],
        armorId: "scout", rigFrame: input, mountedCarry: true, facing, layerVisibility: "near" }));
      assert.equal([...markup.matchAll(/data-feral-backpack-v253=/g)].length, 1);
      for (const part of replaced) assert.ok(!markup.includes(`src="${part.src}"`));
      cases++;
    }
  t.diagnostic(`${cases} actual Hunt/DOM/traversal combinations, source-accurate image dimensions and actor alpha`);
});

test("switching the real active slot draws the sword, while climbing, extraction and field work stow only its hand copy", () => {
  for (const body of ["native", "observations-spiked-tail", "observations-bone-crown"]) {
    const f = fixture(body, -1, 1), drawn = render(f);
    assert.equal(drawn.draws.length, 2);
    assert.equal(matching(drawn.draws, sources.sheath.id).length, 1);
    assert.equal(matching(drawn.draws, sources.sword.id).length, 1);
    assert.equal(matching(drawn.draws, sources.sword.id)[0].clips.length, 0, "the complete drawn sword is not clipped as a hilt");
    assert.ok(drawn.events.findIndex(event => event.id === sources.sword.id) > drawn.events.findIndex(event => event.kind === "body"));
    for (const pose of ["climb", "extract"]) {
      const stowed = render(fixture(body, -1, 1, pose));
      assert.equal(stowed.draws.length, 2);
      assert.equal(matching(stowed.draws, sources.sword.id)[0].clips.length, 1, `${pose} leaves only the retained hilt`);
    }
    for (const activeSlot of [0, 1]) {
      const occupied = fixture(body, 1, activeSlot); beginFieldWork(occupied);
      const stowed = render(occupied);
      assert.deepEqual(stowed.draws.map(draw => draw.image.id), [sources.sheath.id, sources.sword.id], "field work frees both hands through its existing guard");
    }
  }
});

test("the actual loader adds only the calibrated sheath for its carried model and deduplicates retained images", () => {
  const f = fixture();
  const visuals = runtime.producedArsenalRuntimeVisuals(f.appearance, f.loadout);
  assert.equal(visuals.filter(visual => visual.role === "sheath").length, 1);
  assert.equal(visuals.find(visual => visual.role === "sheath").id, sources.sheath.id);
  assert.equal(new Set(visuals.map(visual => visual.id)).size, visuals.length);
  assert.equal(runtime.producedArsenalRuntimeVisuals(f.appearance, { ...f.loadout, weaponIds: ["rifle"] }).some(visual => visual.role === "sheath"), false);
  const other = { ...f.appearance, producedArsenalSelections: { ...f.appearance.producedArsenalSelections, sword: "hornhead-champion-sword-neca" } };
  assert.equal(runtime.producedArsenalRuntimeVisuals(other, f.loadout).some(visual => visual.role === "sheath"), false);
});

test("production DOM and traversal layers keep the same secondary sword without suppressing another hand model", () => {
  for (const body of ["native", "observations-spiked-tail", "observations-bone-crown"]) for (const facing of [-1, 1]) {
    const f = fixture(body, facing), frame = m.solveHunterRig({ pose: "idle", phase: .37, facing });
    const markup = mountedCarry => renderToStaticMarkup(createElement(m.HunterRigPreview, {
      appearance: f.appearance, armorId: "scout", weaponIds: f.loadout.weaponIds, gearIds: [],
      rigFrame: frame, rigFrameSource: "locomotion", mountedCarry, maskWorn: false,
    }));
    const hand = markup(false);
    assert.equal((hand.match(/data-rig-slot="produced-weapon-rifle"/g) ?? []).length, 1);
    assert.equal((hand.match(/data-rig-slot="produced-weapon-sword"/g) ?? []).length, 0);
    assert.equal((hand.match(/data-scabbard-layer-v252="stowed-hilt"/g) ?? []).length, 1);
    const mounted = markup(true);
    assert.equal((mounted.match(/data-rig-slot="produced-weapon-/g) ?? []).length, 0);
    assert.equal((mounted.match(/data-scabbard-layer-v252="sheath"/g) ?? []).length, 1);
    assert.equal((mounted.match(/data-scabbard-layer-v252="stowed-hilt"/g) ?? []).length, 1);
    const traversal = m.traversalAvatarLayersV246({ appearance: f.appearance, armorId: "scout", weaponIds: f.loadout.weaponIds, gearIds: [] }, frame);
    const dorsal = traversal.filter(layer => layer.scabbard);
    assert.deepEqual(dorsal.map(layer => layer.scabbard.visual.id), [sources.sheath.id, sources.sword.id]);
    assert.equal(traversal.filter(layer => layer.src === sources.sword.src).length, 1, "the generic mounted carry cannot duplicate this sword");
  }
});

test("a valid owned two-weapon campaign keeps its active rifle and Golden selection through actual normalization", () => {
  const f = fixture(), save = f.save;
  save.appearance = f.appearance;
  save.inventory.unlockedWeaponIds = [...new Set([...save.inventory.unlockedWeaponIds, "rifle", "sword"])];
  save.inventory.unlockedArmorIds = [...new Set([...save.inventory.unlockedArmorIds, "berserker"])];
  save.loadout = { ...save.loadout, armorId: "berserker", weaponIds: ["rifle", "sword"] };
  const restored = m.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(restored.loadout.weaponIds, ["rifle", "sword"]);
  assert.equal(restored.appearance.producedArsenalSelections.sword, "golden-angel-sword");
  assert.deepEqual(restored.inventory, save.inventory);
});
