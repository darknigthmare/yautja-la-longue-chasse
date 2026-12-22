import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const bundled = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
export * from './app/game/playerProstheticsVisualV1';
export * from './app/game/systems/playerProstheticsV1';
export * from './app/game/hunterVisuals';
export * from './app/game/hunterHeadArtV62';
export * from './app/game/biomaskLimbClipV1';
export * from './app/game/hunterRig';
export * from './app/game/userHunterVariants';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/hunterMountedPose';
export { HunterRigPreview } from './app/game/HunterRigPreview';
export { mappedHuntGatesV1 } from './app/game/fps/huntGateV1';
export { defaultSave, normalizeSave, writeSaveWithStatus, loadSaveWithStatus } from './app/game/save';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", jsx: "automatic", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const owner = "2026-12-11T08:00:00.000Z", at = "2026-12-11T09:00:00.000Z";
const context = { ownerCreatedAt: owner, now: at, clanMarks: 80, isBadBlood: false,
  presence: { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true } };
const command = (state, input, overrides = {}) => m.transactPlayerProstheticsV1(state, { ...context, ...overrides }, {
  id: `leg-operation-${state?.revision ?? 0}`, expectedRevision: state?.revision ?? 0, ...input,
});
const project = state => m.playerProstheticsVisualV1(state, owner);
function medicalLeg(slot, mode = "severe") {
  const initial = mode === "standard" ? { ok: true, state: m.emptyPlayerProstheticsV1(owner) }
    : command(null, { action: "set-mode", mode });
  assert.equal(initial.ok, true);
  const trauma = m.recordPlayerSevereInjuryV1(initial.state, owner, {
    id: `declared-leg-fixture-${slot}`, sessionId: "declared-leg-fixture", missionId: "ruins-ancient-guardian", slot,
    source: "boss-finisher", severity: "severed", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(trauma.ok, true);
  const repaired = command(trauma.state, { action: "restore", slot }, { clanMarks: 0 });
  assert.equal(repaired.ok, true);
  return { injured: trauma.state, repaired };
}
function damageLeg(state, slot) {
  const damage = m.recordPlayerSevereInjuryV1(state, owner, {
    id: `declared-damage-${slot}`, sessionId: "declared-second-fixture", missionId: "ruins-ancient-guardian", slot,
    source: "boss-finisher", severity: "serious", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(damage.ok, true);
  return damage.state;
}
const morphs = ["classic", "elder", "super", "feral", "huntress", "young"];
const origin = bone => m.transformPoint(bone, { x: 0, y: 0 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const distal = { legFrontUpper: "legFrontLower", legFrontLower: "footFront", legBackUpper: "legBackLower", legBackLower: "footBack" };

test("only this owner's inspected legs change presentation; disabled tissue stays and old arm descriptors stay compatible", () => {
  for (const slot of ["left-leg", "right-leg"]) {
    const { injured, repaired } = medicalLeg(slot);
    assert.deepEqual(project(injured).missingLegs, [slot]);
    assert.equal(project(injured).legs, undefined);
    const before = JSON.stringify(repaired);
    assert.deepEqual(project(repaired.state), { version: 1, ownerCreatedAt: owner, revision: repaired.state.revision,
      arms: [], missingArms: [], legs: [{ slot, modelId: "clan-leg", damaged: false }] });
    assert.ok(Object.isFrozen(project(repaired.state).legs[0]));
    assert.equal(JSON.stringify(repaired), before);
    assert.equal(m.playerProstheticsVisualV1(repaired.state, at), null);
    assert.equal(m.playerProstheticsVisualV1({ ...repaired.state, version: 2 }, owner), null);
    for (const mode of ["assisted", "standard"]) assert.equal(project(medicalLeg(slot, mode).injured), null);
  }
  const arm = command(null, { action: "install", slot: "left-arm", modelId: "clan-arm", acknowledgeElective: true });
  assert.deepEqual(project(arm.state), { version: 1, ownerCreatedAt: owner, revision: arm.state.revision,
    arms: [{ slot: "left-arm", modelId: "clan-arm", damaged: false }], missingArms: [] });
  assert.equal(project({ cyberneticsV180: { leftLeg: "bionic-hunter" } }), null);
  const fpsAdmission = canvasFunction("nativeHuntFpsUnavailableV1", {
    huntFirstPersonUnavailableV1: () => null, isExplorationMission: () => false, mappedHuntGatesV1: m.mappedHuntGatesV1,
  });
  assert.equal(fpsAdmission({ id: "jungle-vey" }, null, false, false, project(medicalLeg("left-leg").repaired.state)), null,
    "a reconstructed leg does not restrict an arms-only subjective view");
  assert.match(fpsAdmission({ id: "jungle-vey" }, null, false, false, project(arm.state)), /membre absent ou reconstruit/);
  assert.match(fpsAdmission({ id: "jungle-vey" }, null, false, false,
    { ...project(arm.state), arms: [], missingArms: ["left-arm"] }), /membre absent ou reconstruit/,
  "an unavailable clinical arm view cannot substitute a healthy subjective arm");
});

test("both installed legs use six actual mechanical sources without promoting reference-only franchise art", () => {
  let state = null;
  for (const slot of ["left-leg", "right-leg"]) {
    const result = command(state, { action: "install", slot, modelId: "clan-leg", acknowledgeElective: true });
    assert.equal(result.ok, true); state = result.state;
  }
  const parts = m.playerProstheticLimbPartsV1(project(state));
  assert.equal(parts.length, 6);
  assert.equal(new Set(parts.map(item => item.part.src)).size, 6);
  for (const { part, nativePart, side } of parts) {
    assert.equal(part.variantId, "ref12-crowned-cyber-hunter");
    assert.equal(part.id, `ref12-crowned-cyber-hunter-${nativePart}`);
    assert.equal(m.playerProstheticLegForBoneV1(project(state), part.bone).slot, side);
    const bytes = readPublicAssetV252(root, part.src);
    assert.ok(bytes, part.src);
    assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.equal(bytes[25], 6, "authored source retains its alpha channel");
  }
  assert.equal(m.PLAYER_PROSTHETIC_LEG_ART_V1.status, "generated-unvalidated");
  assert.equal(m.PLAYER_PROSTHETIC_LEG_ART_V1.fidelity, "original-clan-adaptation");
  assert.ok(m.PLAYER_PROSTHESIS_MODELS_V1.every(model => model.visualStatus === "reference-only"));
});

test("six morphs and three retargeted outfits including Upgraded retain both leg joints through moving, airborne, mounted, mirrored and paused frames", () => {
  const base = m.defaultSave(owner).appearance;
  const variantIds = ["series03-cyber-jawmask", "ref10-heavy-cannon-statue", "observations-upgraded"];
  const variants = variantIds.map(id => {
    const appearance = m.selectUserHunterVariant(base, id);
    assert.equal(appearance.userVariant?.variantId, id, "the tested anatomy must exist rather than silently fall back");
    return appearance;
  });
  const appearances = [...morphs.map(bodyMorphId => ({ ...base, bodyMorphId })), ...variants];
  for (const slot of ["left-leg", "right-leg"]) for (const appearance of appearances)
    for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "run", "jump", "climb", "mounted"]) {
      const state = medicalLeg(slot).repaired.state, visual = project(state), saved = JSON.stringify(state);
      const frame = m.retargetUserHunterRigFrame(appearance,
        m.solveHunterRig({ pose, facing, phase: .37, speed: 170, scale: .8, worldX: 45, worldY: -30 }));
      const layers = m.playerProstheticLimbLayersV1(visual, frame);
      assert.equal(layers.length, 3);
      assert.equal(m.playerProstheticLimbLayersV1(visual, frame), layers, "a paused frame reuses the same immutable actor presentation");
      for (const layer of layers) {
        const label = [slot, appearance.userVariant?.variantId ?? appearance.bodyMorphId, facing, pose, layer.bone].join(":");
        const source = m.PLAYER_PROSTHETIC_ARM_SOURCE_BIND_V1;
        assert.ok(distance(m.transformPoint(layer.matrix, origin(source.bones[layer.bone])), origin(frame.bones[layer.bone])) < 1e-8, label + ": proximal");
        if (distal[layer.bone]) assert.ok(distance(m.transformPoint(layer.matrix, origin(source.bones[distal[layer.bone]])), origin(frame.bones[distal[layer.bone]])) < 1e-8, label + ": distal");
        assert.equal(Math.sign(layer.matrix.a * layer.matrix.d - layer.matrix.b * layer.matrix.c), facing, label + ": reflection");
      }
      assert.equal(JSON.stringify(state), saved, "rendering and pausing cannot commit the dossier");
    }
});

test("DOM and traversal omit each missing leg and its attachments on every morph without hiding another actor's anatomy", () => {
  const base = m.defaultSave(owner).appearance;
  const appearances = [...morphs.map(bodyMorphId => ({ ...base, bodyMorphId })),
    ...["series03-cyber-jawmask", "ref10-heavy-cannon-statue", "observations-upgraded"].map(id => m.selectUserHunterVariant(base, id))];
  for (const slot of ["left-leg", "right-leg"]) for (const appearance of appearances) for (const facing of [-1, 1]) {
    const visual = project(medicalLeg(slot).injured), absent = m.PLAYER_PROSTHETIC_LEG_BONES_V1[slot];
    const side = slot === "left-leg" ? "front" : "back", opposite = side === "front" ? "back" : "front";
    const frame = m.solveHunterRig({ pose: "run", facing, phase: .37 });
    const props = { appearance, prostheticsVisualV1: visual, armorId: "hunter", weaponIds: ["wristblades"], gearIds: [], rigFrame: frame, facing };
    const layers = m.traversalAvatarLayersV246(props, frame);
    assert.ok(!layers.some(layer => absent.includes(layer.bone)), [slot, appearance.bodyMorphId, facing].join(":"));
    assert.ok(layers.some(layer => layer.bone === (opposite === "front" ? "legFrontLower" : "legBackLower")));
    const html = renderToStaticMarkup(createElement(m.HunterRigPreview, props));
    for (const part of ["thigh", "shin", "foot"]) {
      assert.ok(!html.includes(`data-rig-slot="body-${part}-${side}"`));
      assert.ok(!html.includes(`data-rig-slot="user-variant-${part}-${side}"`));
    }
    assert.ok(html.includes(`data-prosthesis-missing-legs="${slot}"`));
    assert.ok(!html.includes("data-prosthesis-leg="));
    assert.ok(!html.includes("data-prosthesis-visual-status="));
    const neighbour = m.traversalAvatarLayersV246({ ...props, prostheticsVisualV1: null }, frame);
    assert.ok(neighbour.some(layer => absent.includes(layer.bone)));
  }
});

test("functional and damaged legs replace flesh in DOM and traversal while preserving equipment and using explicit metal feedback", () => {
  const base = { ...m.defaultSave(owner).appearance, skinPatternIdV146: "spots", chromaticsV113: { skinHex: "#00ff00" } };
  for (const slot of ["left-leg", "right-leg"]) for (const damaged of [false, true]) {
    const restored = medicalLeg(slot).repaired.state, state = damaged ? damageLeg(restored, slot) : restored, visual = project(state);
    for (const appearance of [base, m.selectUserHunterVariant(base, "series03-cyber-jawmask")]) {
      const frame = m.solveHunterRig({ pose: "mounted", facing: -1, phase: .37 });
      const props = { appearance, prostheticsVisualV1: visual, armorId: "hunter", weaponIds: [], gearIds: [], rigFrame: frame, mountedGripHands: true };
      const layers = m.traversalAvatarLayersV246(props, frame, true), replacements = layers.filter(layer => layer.prosthesisSide);
      assert.equal(replacements.length, 3);
      for (const layer of replacements) {
        assert.equal(layer.prosthesisSide, slot); assert.equal(layer.prosthesisDamaged, damaged);
        assert.equal(layer.filter, damaged ? "brightness(0.7) saturate(0.5)" : undefined);
        assert.equal(layer.channel, undefined); assert.equal(layer.piece, undefined); assert.equal(layer.skinPattern, undefined);
      }
      assert.ok(layers.some(layer => layer.bone === (slot === "left-leg" ? "legFrontLower" : "legBackLower") && !layer.prosthesisSide), "fitted anatomy retains equipment");
      const html = renderToStaticMarkup(createElement(m.HunterRigPreview, props));
      assert.equal((html.match(new RegExp(`data-prosthesis-leg="${slot}"`, "g")) ?? []).length, 3);
      assert.equal((html.match(new RegExp(`data-prosthesis-damaged="${damaged}"`, "g")) ?? []).length, 3);
      assert.ok(!html.includes("data-prosthesis-arm="));
      assert.ok(html.includes('data-prosthesis-art="clan-leg-ref12-adaptation-v1"'));
      const rendered = replacements.filter(layer => m.hunterMountedBoneVisible(layer.bone, "near")).length
        + replacements.filter(layer => m.hunterMountedBoneVisible(layer.bone, "far")).length;
      assert.equal(rendered, 3, "mounted passes do not duplicate or drop a reconstructed leg");
      if (!appearance.userVariant && slot === "left-leg") {
        const wrap = layers.find(layer => layer.bone === "legFrontLower" && layer.id.includes("shin") && layer.id.endsWith("-wrap"));
        assert.ok(wrap?.maskSrc.includes("ref12-crowned-cyber-hunter/shin-front.png"));
        assert.ok(wrap.maskPlacement && wrap.maskMatrix);
      }
    }
  }
});

test("real campaign storage keeps a missing leg during a refused repair, then reloads the committed free reconstruction", () => {
  for (const slot of ["left-leg", "right-leg"]) {
    const data = new Map(), storage = { fail: false, getItem: key => data.get(key) ?? null,
      setItem(key, value) { if (this.fail) throw new Error("quota"); data.set(key, value); }, removeItem: key => data.delete(key) };
    const { injured } = medicalLeg(slot);
    const first = m.writeSaveWithStatus({ ...m.defaultSave(owner), prostheticsV1: injured }, storage, slot);
    assert.equal(first.persisted, true);
    const bytes = data.get(slot), saved = first.save;
    const intervention = command(saved.prostheticsV1, { action: "restore", slot }, { clanMarks: saved.profile.clanMarks });
    const next = { ...saved, ...m.playerProstheticsSavePatchV1(intervention, saved.profile) };
    storage.fail = true;
    assert.equal(m.writeSaveWithStatus(next, storage, slot).failure, "write-failed");
    assert.equal(data.get(slot), bytes);
    assert.deepEqual(project(m.loadSaveWithStatus(storage, slot).save.prostheticsV1).missingLegs, [slot]);
    storage.fail = false;
    assert.equal(m.writeSaveWithStatus(next, storage, slot).persisted, true);
    const reloaded = m.loadSaveWithStatus(storage, slot).save;
    assert.deepEqual(project(reloaded.prostheticsV1).legs, [{ slot, modelId: "clan-leg", damaged: false }]);
    assert.equal(reloaded.prostheticsV1.limbs[slot].condition, "missing");
    assert.equal(reloaded.profile.clanMarks, saved.profile.clanMarks);
    assert.equal(reloaded.profile.honor, saved.profile.honor); assert.equal(reloaded.profile.rankId, saved.profile.rankId);
    assert.deepEqual(reloaded.appearance, saved.appearance); assert.deepEqual(reloaded.loadout, saved.loadout);
    assert.equal(reloaded.appearance.prostheticsVisualV1, undefined);
    const damage = damageLeg(reloaded.prostheticsV1, slot), repaired = command(damage, { action: "restore", slot }, { clanMarks: 0 });
    assert.equal(project(damage).legs[0].damaged, true); assert.equal(project(repaired.state).legs[0].damaged, false);
    assert.equal(repaired.clanMarks, 0); assert.equal(repaired.state.limbs[slot].condition, "missing");
  }
});

const canvasSource = ts.createSourceFile("HuntCanvas.tsx", readFileSync(root + "app/game/HuntCanvas.tsx", "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function evaluateSource(source, dependencies, result) {
  const body = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  return new Function(...Object.keys(dependencies), body + `; return ${result};`)(...Object.values(dependencies));
}
function canvasFunction(name, dependencies) {
  const node = canvasSource.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === name);
  assert.ok(node, name); return evaluateSource(node.getText(canvasSource), dependencies, name);
}

test("actual hunt loader requires the three installed leg images and never falls back to absent natural anatomy", () => {
  const queue = canvasFunction("queuePlayerProstheticArmRuntimeV1", m);
  const missing = canvasFunction("playerProstheticMissingAssetsV1", { ...m, requiredUserHunterPartsV258: () => [] });
  for (const slot of ["left-leg", "right-leg"]) {
    const { injured, repaired } = medicalLeg(slot), appearance = m.defaultSave(owner).appearance;
    const bank = { hunterProstheticsVisualV1: project(repaired.state), hunterProstheticsV1: {},
      hunterBodyParts: Object.fromEntries(m.HUNTER_BODY_PART_IDS.map(id => [id, {}])) };
    const selected = m.playerProstheticLimbPartsV1(bank.hunterProstheticsVisualV1);
    for (const part of selected) delete bank.hunterBodyParts[part.nativePart];
    const queued = [];
    queue(bank, (path, assign) => { queued.push(path); assign({ naturalWidth: 0, naturalHeight: 0 }); });
    assert.deepEqual(missing(appearance, bank).sort(), queued.sort());
    queue(bank, (_path, assign) => assign({ naturalWidth: 100, naturalHeight: 100 }));
    assert.deepEqual(missing(appearance, bank), []);
    bank.hunterProstheticsVisualV1 = project(injured);
    const absent = [];
    queue(bank, path => absent.push(path));
    assert.deepEqual(absent, []); assert.deepEqual(missing(appearance, bank), []);
  }
});

test("actual hunt body draw suppresses flesh and nets on each missing leg, and draws damaged metal with its real transform", () => {
  const calls = [];
  const mechanical = canvasFunction("drawPlayerProstheticArmV1", { ...m,
    drawRegisteredLayer: (...args) => { calls.push(["metal", args[3], args[4]]); return true; } });
  const body = canvasFunction("drawAtomicBodyPart", { ...m, bodyFilter: () => "none",
    drawRegisteredLayer: (...args) => { calls.push(["natural", args[3]]); return true; },
    drawSkinPatternV146: (...args) => calls.push(["skin-pattern", args[3]]), drawPlayerProstheticArmV1: mechanical });
  for (const slot of ["left-leg", "right-leg"]) for (const facing of [-1, 1]) {
    const { injured, repaired } = medicalLeg(slot), frame = m.solveHunterRig({ pose: "run", facing, phase: .37 });
    const suffix = slot === "left-leg" ? "front" : "back", other = suffix === "front" ? "back" : "front";
    const bank = { hunterProstheticsVisualV1: project(injured), hunterBodyParts: {}, hunterNetParts: {}, hunterProstheticsV1: {} };
    calls.length = 0;
    for (const part of ["thigh", "shin", "foot"]) body({}, bank, frame, m.defaultSave(owner).appearance, `${part}-${suffix}`);
    assert.deepEqual(calls, [], "no skin or net survives on absent leg bones");
    body({}, bank, frame, m.defaultSave(owner).appearance, `foot-${other}`);
    assert.ok(calls.some(([kind]) => kind === "natural"));
    bank.hunterProstheticsVisualV1 = project(damageLeg(repaired.state, slot)); calls.length = 0;
    for (const part of ["thigh", "shin", "foot"]) body({}, bank, frame, m.defaultSave(owner).appearance, `${part}-${suffix}`);
    assert.equal(calls.length, 3);
    for (const [kind, _bone, options] of calls) {
      assert.equal(kind, "metal"); assert.equal(options.visionPart, "armor");
      assert.equal(options.filter, "brightness(0.7) saturate(0.5)");
      assert.ok(options.placement && options.registration); assert.equal(options.chromatics, undefined);
    }
  }
});

test("actual hunt leg armour omits missing attachments and wraps installed legs in the reconstruction's silhouette", () => {
  const fn = canvasSource.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === "drawHunterLayeredParts");
  const nodes = [];
  const visit = node => { nodes.push(node); ts.forEachChild(node, visit); }; visit(fn);
  const back = nodes.find(node => ts.isForOfStatement(node) && node.expression.getText(canvasSource) === "HUNTER_BACK_PARTS");
  const variable = name => fn.body.statements.find(node => ts.isVariableStatement(node)
    && node.declarationList.declarations.some(declaration => declaration.name.getText(canvasSource) === name));
  const plates = variable("frontLegPlates"), front = variable("drawFrontLegEquipment");
  assert.ok(back && plates && front);
  for (const slot of ["left-leg", "right-leg"]) for (const fitted of [false, true]) {
    const medical = medicalLeg(slot), visual = project(fitted ? medical.repaired.state : medical.injured);
    const frame = m.solveHunterRig({ pose: "run", facing: -1, phase: .37 }), calls = [];
    const prosthetics = m.playerProstheticLimbLayersV1(visual, frame);
    const dependencies = { ...m, frame, prosthetics, context: {}, appearance: m.defaultSave(owner).appearance,
      assets: { hunterProstheticsVisualV1: visual, hunterProstheticsV1: Object.fromEntries(prosthetics.map(layer => [layer.src, { source: layer.src }])),
        hunterArmor: { thigh: {}, thighLower: {}, shin: {}, thighLowerBack: {}, shinBack: {}, knee: {} }, hunterBodyParts: {} },
      loadout: { armorId: "hunter" }, armorTint: "none", replacedNativeSlots: new Set(), replacesBackHand: false,
      HUNTER_BACK_PARTS: ["thigh-back", "shin-back", "foot-back"], wearFor: () => undefined, platePlacement: () => undefined,
      hunterFarGreaveColorPieceV178: () => "shin", drawAtomicBodyPart: () => {}, drawOfficialEquipment: () => {},
      drawRegisteredLayer: (...args) => calls.push({ kind: "plate", bone: args[3] }),
      drawWrappedLayerV145: (...args) => calls.push({ kind: "wrap", bone: args[4], replacement: args[6] }),
    };
    evaluateSource([back, plates, front].map(node => node.getText(canvasSource)).join("\n") + "\ndrawFrontLegEquipment();", dependencies, "frontLegPlates");
    const clinicalCalls = calls.filter(call => m.PLAYER_PROSTHETIC_LEG_BONES_V1[slot].includes(call.bone));
    if (!fitted) assert.deepEqual(clinicalCalls, []);
    else {
      const wraps = clinicalCalls.filter(call => call.kind === "wrap");
      assert.ok(wraps.length > 0);
      for (const wrap of wraps) {
        assert.equal(wrap.replacement.layer.side, slot);
        assert.equal(wrap.replacement.image.source, wrap.replacement.layer.src);
      }
    }
  }
});
