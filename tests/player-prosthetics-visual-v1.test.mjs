import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import ts from "typescript";

const root = new URL("../", import.meta.url).pathname;
const bundled = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
export * from './app/game/playerProstheticsVisualV1';
export * from './app/game/systems/playerProstheticsV1';
export * from './app/game/systems/playerProstheticsCombatV1';
export * from './app/game/hunterVisuals';
export * from './app/game/hunterHeadArtV62';
export * from './app/game/biomaskLimbClipV1';
export * from './app/game/hunterRig';
export * from './app/game/userHunterVariants';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/hunterMountedPose';
export { HunterRigPreview } from './app/game/HunterRigPreview';
export { default as PlayerOcularDiagramV1 } from './app/game/PlayerOcularDiagramV1';
export { defaultSave, normalizeSave } from './app/game/save';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", jsx: "automatic", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const owner = "2026-12-10T08:00:00.000Z";
const at = "2026-12-10T09:00:00.000Z";
const presence = { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true };
const context = { ownerCreatedAt: owner, now: at, presence, clanMarks: 80, isBadBlood: false };
const command = (state, input, overrides = {}) => m.transactPlayerProstheticsV1(state, { ...context, ...overrides }, {
  id: `visual-operation-${state?.revision ?? 0}`, expectedRevision: state?.revision ?? 0, ...input,
});
function medicalArm(slot) {
  const severe = command(null, { action: "set-mode", mode: "severe" });
  assert.equal(severe.ok, true);
  const trauma = m.recordPlayerSevereInjuryV1(severe.state, owner, {
    id: "visual-trauma", sessionId: "visual-hunt", missionId: "ruins-ancient-guardian", slot,
    source: "boss-finisher", severity: "severed", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(trauma.ok, true);
  const repaired = command(trauma.state, { action: "restore", slot }, { clanMarks: 0 });
  assert.equal(repaired.ok, true);
  return { injured: trauma.state, repaired };
}

const diagram = (raw, slot, claimant = owner) => renderToStaticMarkup(createElement(m.PlayerOcularDiagramV1, {
  inspection: m.inspectPlayerProstheticsV1(raw, claimant), slot,
}));

test("the clinical eye diagram only describes a known owner and the selected anatomical side", () => {
  const clean = m.emptyPlayerProstheticsV1(owner);
  for (const raw of [null, { ...clean, version: 2 }, { version: 1 }]) assert.equal(diagram(raw, "right-eye"), "");
  assert.equal(diagram(clean, "left-eye", "2026-12-10T07:00:00.000Z"), "");
  assert.equal(diagram(clean, "torso"), "");
  const reduced = m.recordPlayerSevereInjuryV1(clean, owner, {
    id: "ocular-impact", sessionId: "visual-encounter", missionId: "ruins-ancient-guardian",
    slot: "right-eye", source: "severe-hazard", severity: "serious", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(reduced.ok, true);
  assert.match(diagram(reduced.state, "right-eye"), /data-ocular-state="disabled"/);
  const natural = command(reduced.state, { action: "restore", slot: "right-eye" }, { clanMarks: 0 });
  assert.equal(natural.ok, true);
  assert.equal(diagram(natural.state, "right-eye"), diagram(clean, "right-eye"));
  const result = command(clean, { action: "install", slot: "left-eye", modelId: "clan-eye", acknowledgeElective: true });
  assert.equal(result.ok, true);
  assert.equal(result.clanMarks, 50);
  const old = JSON.stringify(result);
  assert.match(diagram(result.state, "left-eye"), /data-ocular-state="fitted"/);
  assert.match(diagram(result.state, "left-eye"), /data-ocular-relay-v1="clan-eye"/);
  assert.match(diagram(result.state, "right-eye"), /data-ocular-state="sound"/);
  assert.doesNotMatch(diagram(result.state, "right-eye"), /data-ocular-relay-v1/);
  assert.equal(m.playerProstheticsVisualV1(result.state, owner), null, "no invented facial placement");
  assert.equal(JSON.stringify(result), old);
});

test("clinical diagrams follow confirmed eye loss, free reconstruction, damage, stabilization and repair", () => {
  for (const slot of ["left-eye", "right-eye"]) {
    const severe = command(null, { action: "set-mode", mode: "severe" });
    const trauma = (state, id) => m.recordPlayerSevereInjuryV1(state, owner, {
      id, sessionId: id + "-session", missionId: "ruins-ancient-guardian", slot, at,
      source: "boss-finisher", severity: "severed",
    }, { confirmedSevere: true, protectedEncounter: false });
    const lost = trauma(severe.state, "ocular-loss");
    assert.equal(lost.ok, true);
    assert.match(diagram(lost.state, slot), /data-ocular-state="missing"/);
    assert.doesNotMatch(diagram(lost.state, slot), /data-ocular-relay-v1/);
    const fitted = command(lost.state, { action: "restore", slot }, { clanMarks: 0 });
    assert.equal(fitted.ok, true);
    const intact = diagram(fitted.state, slot);
    assert.ok(intact.includes(`data-ocular-diagram-v1="${slot}"`));
    assert.match(intact, /Relais oculaire fonctionnel/);
    const broken = trauma(fitted.state, "ocular-damage");
    assert.match(diagram(broken.state, slot), /data-ocular-state="damaged"/);
    const stable = command(broken.state, { action: "stabilize", slot }, { clanMarks: 0 });
    assert.match(diagram(stable.state, slot), /État stabilisé/);
    assert.match(diagram(stable.state, slot), /Relais oculaire à réparer/);
    const repaired = command(stable.state, { action: "restore", slot }, { clanMarks: 0 });
    assert.equal(repaired.ok, true);
    assert.equal(repaired.clanMarks, 0);
    assert.equal(repaired.state.limbs[slot].condition, "missing");
    assert.equal(diagram(JSON.parse(JSON.stringify(repaired.state)), slot), intact);
  }
});

test("only this owner's inspected absent or fitted arm produces a clinical visual projection", () => {
  const { injured, repaired } = medicalArm("right-arm");
  assert.equal(m.playerProstheticsVisualV1(null, owner), null);
  assert.deepEqual(m.playerProstheticsVisualV1(injured, owner).missingArms, ["right-arm"]);
  assert.deepEqual(m.playerProstheticsVisualV1(injured, owner).arms, []);
  assert.equal(m.playerProstheticsVisualV1(repaired.state, "2026-12-10T07:00:00.000Z"), null);
  assert.equal(m.playerProstheticsVisualV1({ ...repaired.state, version: 2 }, owner), null);
  const before = JSON.stringify(repaired);
  const visual = m.playerProstheticsVisualV1(repaired.state, owner);
  assert.deepEqual(visual, { version: 1, ownerCreatedAt: owner, revision: repaired.state.revision,
    arms: [{ slot: "right-arm", modelId: "clan-arm", damaged: false }], missingArms: [] });
  assert.ok(Object.isFrozen(visual) && Object.isFrozen(visual.arms) && Object.isFrozen(visual.arms[0]));
  assert.equal(JSON.stringify(repaired), before);
  assert.equal(repaired.clanMarks, 0);
  assert.equal(repaired.state.limbs["right-arm"].condition, "missing");
});

test("damage and free repair preserve the same installed arm and never restore natural anatomy", () => {
  const { repaired } = medicalArm("left-arm");
  const damaged = m.recordPlayerSevereInjuryV1(repaired.state, owner, {
    id: "second-visual-trauma", sessionId: "second-visual-hunt", missionId: "ruins-ancient-guardian", slot: "left-arm",
    source: "boss-finisher", severity: "serious", at,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(damaged.ok, true);
  assert.equal(m.playerProstheticsVisualV1(damaged.state, owner).arms[0].damaged, true);
  const restored = command(damaged.state, { action: "restore", slot: "left-arm" }, { clanMarks: 0 });
  assert.equal(restored.ok, true);
  assert.equal(m.playerProstheticsVisualV1(restored.state, owner).arms[0].damaged, false);
  assert.equal(restored.clanMarks, 0);
  assert.equal(restored.state.limbs["left-arm"].condition, "missing");
});

test("the visual is derived again after save reload, never persisted in an outfit or appearance", () => {
  const { repaired } = medicalArm("right-arm");
  const base = m.defaultSave(owner);
  const save = { ...base, prostheticsV1: repaired.state };
  const reloaded = m.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(m.playerProstheticsVisualV1(reloaded.prostheticsV1, reloaded.createdAt),
    m.playerProstheticsVisualV1(save.prostheticsV1, save.createdAt));
  assert.deepEqual(reloaded.appearance, m.normalizeSave(base).appearance);
  assert.equal(reloaded.appearance.prostheticsVisualV1, undefined);
  assert.equal(m.playerProstheticsVisualV1({ cyberneticsV180: { leftArm: "bionic-hunter" } }, owner), null);
});

test("anatomical sides are explicit and a descriptor is never inferred from facing or a cosmetic slot", () => {
  const right = m.playerProstheticsVisualV1(medicalArm("right-arm").repaired.state, owner);
  const left = m.playerProstheticsVisualV1(medicalArm("left-arm").repaired.state, owner);
  for (const facing of [-1, 1]) for (const pose of ["idle", "run", "jump", "climb"]) {
    const frame = m.solveHunterRig({ pose, facing, phase: .37 });
    assert.ok(frame.bones.armFrontLower && frame.bones.armBackLower);
    assert.equal(m.playerProstheticArmForBoneV1(right, "armBackLower").slot, "right-arm");
    assert.equal(m.playerProstheticArmForBoneV1(right, "armFrontLower"), null);
    assert.equal(m.playerProstheticArmForBoneV1(left, "armFrontLower").slot, "left-arm");
    assert.equal(m.playerProstheticArmForBoneV1(left, "handBack"), null);
  }
});

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const origin = bone => m.transformPoint(bone, { x: 0, y: 0 });
const distal = { armBackUpper: "armBackLower", armBackLower: "handBack", armFrontUpper: "armFrontLower", armFrontLower: "handFront" };

test("the original clan adaptation keeps its exact six source pieces, without promoting Bionic or Jotun", () => {
  let state = null;
  for (const slot of ["right-arm", "left-arm"]) {
    const result = command(state, { action: "install", slot, modelId: "clan-arm", acknowledgeElective: true });
    assert.equal(result.ok, true); state = result.state;
  }
  const parts = m.playerProstheticArmPartsV1(m.playerProstheticsVisualV1(state, owner));
  assert.equal(parts.length, 6);
  assert.equal(new Set(parts.map(item => item.part.src)).size, 6);
  for (const { part, nativePart } of parts) {
    assert.equal(part.variantId, "ref12-crowned-cyber-hunter");
    assert.match(part.src, /^\/assets\/user-variants\/ref12-crowned-cyber-hunter\//);
    assert.ok(nativePart.includes("arm") || nativePart.startsWith("hand"));
    const png = readFileSync(root + "public" + part.src);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.ok(png.readUInt32BE(16) > 40 && png.readUInt32BE(20) > 60);
    assert.equal(png[25], 6, "source retains its RGBA format");
  }
  assert.equal(m.PLAYER_PROSTHETIC_ARM_ART_V1.status, "generated-unvalidated");
  assert.equal(m.PLAYER_PROSTHETIC_ARM_ART_V1.fidelity, "original-clan-adaptation");
  assert.ok(m.PLAYER_PROSTHESIS_MODELS_V1.every(model => model.visualStatus === "reference-only"));
});

test("both reconstruction joints remain attached in locomotion, airborne, mirrored and retargeted poses", () => {
  const base = m.defaultSave(owner).appearance;
  const appearances = [base, m.selectUserHunterVariant(base, "series03-cyber-jawmask"),
    m.selectUserHunterVariant(base, "ref10-heavy-cannon-statue")];
  for (const side of ["right-arm", "left-arm"]) {
    const visual = m.playerProstheticsVisualV1(medicalArm(side).repaired.state, owner);
    for (const appearance of appearances) for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "run", "jump", "climb", "mounted"]) {
      const input = m.solveHunterRig({ pose, facing, phase: .37, speed: 170, scale: .8, worldX: 45, worldY: -30 });
      const frame = m.retargetUserHunterRigFrame(appearance, input);
      const layers = m.playerProstheticArmLayersV1(visual, frame);
      assert.equal(layers.length, 3);
      for (const layer of layers) {
        const label = [side, appearance.userVariant?.variantId ?? "native", facing, pose, layer.bone].join(":");
        const source = m.PLAYER_PROSTHETIC_ARM_SOURCE_BIND_V1;
        assert.ok(distance(m.transformPoint(layer.matrix, origin(source.bones[layer.bone])), origin(frame.bones[layer.bone])) < 1e-8, label + ": proximal");
        const end = distal[layer.bone];
        if (end) assert.ok(distance(m.transformPoint(layer.matrix, origin(source.bones[end])), origin(frame.bones[end])) < 1e-8, label + ": distal");
        assert.equal(Math.sign(layer.matrix.a * layer.matrix.d - layer.matrix.b * layer.matrix.c), facing, label + ": reflection");
      }
    }
  }
});

test("DOM and traversal replace one arm only, retain its equipment and never pigment the metal as skin", () => {
  const visual = m.playerProstheticsVisualV1(medicalArm("right-arm").repaired.state, owner);
  const base = { ...m.defaultSave(owner).appearance, skinPatternIdV146: "spots", chromaticsV113: { skinHex: "#00ff00" } };
  for (const appearance of [base, m.selectUserHunterVariant(base, "series03-cyber-jawmask")]) {
    const input = m.solveHunterRig({ pose: "run", facing: -1, phase: .37, speed: 170 });
    const props = { appearance, prostheticsVisualV1: visual, armorId: "hunter", weaponIds: ["wristblades"], gearIds: [] };
    const layers = m.traversalAvatarLayersV246(props, input);
    const replacements = layers.filter(layer => layer.prosthesisSide);
    assert.equal(replacements.length, 3);
    for (const layer of replacements) {
      assert.equal(layer.prosthesisSide, "right-arm");
      assert.equal(layer.channel, undefined); assert.equal(layer.piece, undefined);
      assert.equal(layer.skinPattern, undefined); assert.equal(layer.userPartSlot, undefined);
      assert.equal(layer.filter, undefined);
    }
    assert.ok(!layers.some(layer => /^(?:body|net)-(?:upper-arm|lower-arm|hand)-back$/.test(layer.id)));
    assert.ok(!layers.some(layer => /^(?:upper-arm|forearm|hand|upper-arm-net)-back$/.test(layer.userPartSlot ?? "")));
    const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { ...props, rigFrame: input, facing: -1 }));
    assert.equal((html.match(/data-prosthesis-arm="right-arm"/g) ?? []).length, 3);
    assert.ok(!html.includes('data-rig-slot="body-lower-arm-back"'));
    assert.ok(!html.includes('data-rig-slot="net-lower-arm-back"'));
    assert.ok(!html.includes('data-rig-slot="user-variant-forearm-back"'));
    assert.ok(html.includes('data-prosthesis-owner="' + owner + '"'));
    assert.ok(html.includes("wristblade"), "owned weapon stays visible");
    assert.ok(!renderToStaticMarkup(createElement(m.HunterRigPreview, { ...props, prostheticsVisualV1: undefined }))
      .includes("data-prosthesis-arm="), "another actor receives no reconstruction");
  }
});

test("front armour wraps use the reconstruction silhouette and mounted passes never restore a biological grip", () => {
  const appearance = m.defaultSave(owner).appearance;
  const visual = m.playerProstheticsVisualV1(medicalArm("left-arm").repaired.state, owner);
  const input = m.solveHunterRig({ pose: "mounted", facing: 1, phase: .37 });
  const props = { appearance, prostheticsVisualV1: visual, armorId: "hunter", weaponIds: [], gearIds: [] };
  const layers = m.traversalAvatarLayersV246(props, input, true);
  const shoulder = layers.find(layer => layer.id.includes("shoulder") && layer.id.endsWith("-wrap"));
  assert.ok(shoulder.maskSrc.includes("ref12-crowned-cyber-hunter/upper-arm-front.png"));
  assert.ok(shoulder.maskPlacement && shoulder.maskMatrix);
  assert.equal(layers.filter(layer => layer.prosthesisSide).length, 3);
  assert.ok(!layers.some(layer => layer.id === "body-hand-front"));
  const near = layers.filter(layer => m.hunterMountedBoneVisible(layer.bone, "near"));
  const far = layers.filter(layer => m.hunterMountedBoneVisible(layer.bone, "far"));
  const grip = layers.filter(layer => m.hunterMountedBoneVisible(layer.bone, "grip"));
  assert.equal(near.filter(layer => layer.prosthesisSide).length + far.filter(layer => layer.prosthesisSide).length
    + grip.filter(layer => layer.prosthesisSide).length, 3);
  const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { ...props, rigFrame: input, mountedGripHands: true }));
  assert.ok(html.includes('data-prosthesis-wrap="left-arm"'));
  assert.ok(!html.includes('data-rig-slot="body-hand-front"'));
});


test("an observed field loss is bound to the inspected owner and exact enabled native encounter", () => {
  const healthy = command(null, { action: "set-mode", mode: "severe" }).state;
  const departure = m.playerProstheticsVisualV1(healthy, owner, true);
  assert.deepEqual(departure.missingArms, []);
  assert.equal(m.playerProstheticsVisualV1(healthy, owner), null);
  assert.equal(m.playerProstheticsVisualV1(healthy, "foreign-owner", true), null);
  const context = { enabled: true, missionId: "ruins-ancient-guardian", encounterRun: 3, mode: "severe" };
  const event = m.observePlayerAnatomicalTraumaV1({ ...context, customLevel: false, attackId: "guardian-blade",
    elapsed: 3, healthBefore: 8, appliedDamage: 14, maxHealth: 100, shieldAbsorbed: false, secondWindTriggered: true });
  const before = JSON.stringify({ healthy, departure, event });
  const projected = m.playerProstheticsForAnatomicalTraumaV1(departure, event, context);
  assert.deepEqual(projected.missingArms, ["right-arm"]);
  assert.equal(projected.ownerCreatedAt, owner);
  assert.equal(projected.revision, healthy.revision, "the render cannot commit a medical transaction");
  assert.ok(Object.isFrozen(projected) && Object.isFrozen(projected.missingArms));
  assert.equal(JSON.stringify({ healthy, departure, event }), before);
  assert.deepEqual(m.playerProstheticsForAnatomicalTraumaV1(departure, JSON.parse(JSON.stringify(event)), context), projected,
    "a native resumed checkpoint has the same presentation");
  for (const mismatch of [{ enabled: false }, { missionId: "jungle-vey" }, { encounterRun: 4 }, { mode: "standard" }])
    assert.equal(m.playerProstheticsForAnatomicalTraumaV1(departure, event, { ...context, ...mismatch }), departure);
  assert.equal(m.playerProstheticsForAnatomicalTraumaV1(null, event, context), null, "an unbound NPC never borrows the event");
  assert.equal(m.playerProstheticsForAnatomicalTraumaV1(departure, { ...event, version: 2 }, context), departure);
  for (const mode of ["assisted", "standard"]) {
    const serious = { ...event, mode, severity: "serious" };
    assert.equal(m.playerProstheticsForAnatomicalTraumaV1(departure, serious, { ...context, mode }), departure);
  }
  const fitted = m.playerProstheticsVisualV1(medicalArm("right-arm").repaired.state, owner);
  assert.equal(m.playerProstheticsForAnatomicalTraumaV1(fitted, event, context), fitted, "damage never erases a fitted arm");
});

test("lost anatomy persists across campaign reload while disabled tissue and fitted arms stay visible", () => {
  for (const mode of ["assisted", "standard", "severe"]) {
    const initial = command(null, { action: "set-mode", mode }).state;
    const damaged = m.recordPlayerSevereInjuryV1(initial, owner, { id: "mode-trauma", sessionId: "mode-run",
      missionId: "ruins-ancient-guardian", slot: "right-arm", source: "boss-finisher", severity: "severed", at },
    { confirmedSevere: true, protectedEncounter: false });
    assert.equal(damaged.ok, true);
    const save = { ...m.defaultSave(owner), prostheticsV1: damaged.state };
    const reloaded = m.normalizeSave(JSON.parse(JSON.stringify(save)));
    const visual = m.playerProstheticsVisualV1(reloaded.prostheticsV1, owner);
    assert.deepEqual(visual?.missingArms ?? [], mode === "severe" ? ["right-arm"] : []);
    assert.deepEqual(reloaded.loadout, m.normalizeSave(save).loadout, "appearance cannot remove weapon ownership or controls");
    assert.deepEqual(reloaded.appearance, m.normalizeSave(save).appearance);
  }
});

test("DOM and traversal omit each lost arm, its biological grip and attached artwork on both facings without infecting another actor", () => {
  const base = m.defaultSave(owner).appearance;
  for (const side of ["left-arm", "right-arm"]) {
    const visual = m.playerProstheticsVisualV1(medicalArm(side).injured, owner);
    const absentBones = m.PLAYER_PROSTHETIC_ARM_BONES_V1[side];
    const sideName = side === "left-arm" ? "front" : "back", opposite = sideName === "front" ? "back" : "front";
    for (const appearance of [base, m.selectUserHunterVariant(base, "series03-cyber-jawmask")])
      for (const facing of [-1, 1]) for (const pose of ["run", "mounted"]) {
        const frame = m.solveHunterRig({ pose, facing, phase: .37 });
        const props = { appearance, prostheticsVisualV1: visual, armorId: "hunter",
          weaponIds: ["wristblades", "combistick"], gearIds: ["medicomp"], facing, rigFrame: frame,
          mountedGripHands: pose === "mounted", mountedCarry: pose === "mounted" };
        const before = JSON.stringify(props);
        const layers = m.traversalAvatarLayersV246(props, frame, pose === "mounted");
        assert.ok(!layers.some(layer => absentBones.includes(layer.bone)), [side, facing, pose].join(":"));
        assert.ok(layers.some(layer => layer.bone === (opposite === "front" ? "armFrontUpper" : "armBackUpper")));
        assert.equal(layers.filter(layer => layer.prosthesisSide).length, 0);
        const html = renderToStaticMarkup(createElement(m.HunterRigPreview, props));
        for (const slot of ["upper-arm", "lower-arm", "hand"]) {
          assert.ok(!html.includes(`data-rig-slot="body-${slot}-${sideName}"`));
          assert.ok(!html.includes(`data-rig-slot="net-${slot}-${sideName}"`));
        }
        for (const slot of ["upper-arm", "forearm", "hand", "gauntlet", "upper-arm-net"])
          assert.ok(!html.includes(`data-rig-slot="user-variant-${slot}-${sideName}"`));
        assert.ok(!html.includes("data-prosthesis-arm="));
        assert.ok(html.includes(`data-prosthesis-missing-arms="${side}"`));
        assert.ok(!html.includes("data-prosthesis-visual-status="), "omission is not invented replacement art");
        if (side === "right-arm") assert.ok(!html.includes('data-rig-slot="blade-housing"') && !html.includes('data-rig-slot="wristblades"'));
        assert.equal(JSON.stringify(props), before);
        const neighbour = m.traversalAvatarLayersV246({ ...props, prostheticsVisualV1: null }, frame, pose === "mounted");
        assert.ok(neighbour.some(layer => absentBones.includes(layer.bone)), "the next actor keeps the same original anatomy");
      }
  }
});

// Exercise the real Canvas entry points, with recording leaves instead of a browser GPU.
// This also catches a hand/net re-draw bypassing the clinical decision after the first body pass.
const canvasSource = ts.createSourceFile("HuntCanvas.tsx", readFileSync(root + "app/game/HuntCanvas.tsx", "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function canvasFunction(name, dependencies) {
  const node = canvasSource.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === name);
  assert.ok(node, name);
  const body = ts.transpileModule(node.getText(canvasSource), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  return new Function(...Object.keys(dependencies), body + `; return ${name};`)(...Object.values(dependencies));
}

test("actual Canvas body and produced-weapon entry points draw no surface on a missing arm and still draw the opposite arm", () => {
  const calls = [];
  const body = canvasFunction("drawAtomicBodyPart", { ...m, bodyFilter: () => "none",
    drawRegisteredLayer: (...args) => { calls.push(["registered", args[3]]); return true; },
    drawSkinPatternV146: (...args) => calls.push(["pattern", args[3]]),
    drawPlayerProstheticArmV1: (...args) => calls.push(["prosthesis", args[3].bone]),
  });
  const produced = canvasFunction("drawProducedArsenalLayer", { ...m,
    registeredHunterVisionPartV269: () => "weapon", withHunterVisionPartV269: (_c, _p, draw) => draw(),
    drawProducedHunterArsenal: (...args) => { calls.push(["weapon", args[4]]); return true; },
  });
  for (const side of ["left-arm", "right-arm"]) {
    const { injured, repaired } = medicalArm(side);
    const bank = { hunterProstheticsVisualV1: m.playerProstheticsVisualV1(injured, owner), hunterBodyParts: {}, hunterNetParts: {} };
    const suffix = side === "left-arm" ? "front" : "back", other = suffix === "front" ? "back" : "front";
    for (const facing of [-1, 1]) {
      const frame = m.solveHunterRig({ pose: "run", facing, phase: .37 });
      calls.length = 0;
      for (const part of ["upper-arm", "lower-arm", "hand"]) body({}, bank, frame, m.defaultSave(owner).appearance, `${part}-${suffix}`);
      assert.deepEqual(calls, [], "no skin, skin pattern, net, or hand redraw survives");
      assert.equal(produced({}, bank, { registration: { anchor: "wrist-blades" } }, frame,
        side === "left-arm" ? "armFrontLower" : "armBackLower"), false);
      assert.deepEqual(calls, [], "no floating attached weapon");
      body({}, bank, frame, m.defaultSave(owner).appearance, `hand-${other}`);
      assert.ok(calls.some(([kind, bone]) => kind === "registered" && bone === (other === "front" ? "handFront" : "handBack")));
      bank.hunterProstheticsVisualV1 = m.playerProstheticsVisualV1(repaired.state, owner);
      calls.length = 0;
      body({}, bank, frame, m.defaultSave(owner).appearance, `hand-${suffix}`);
      assert.deepEqual(calls, [["prosthesis", suffix === "front" ? "handFront" : "handBack"]]);
      bank.hunterProstheticsVisualV1 = m.playerProstheticsVisualV1(injured, owner);
    }
  }
});


test("late modular grips select the same clinical hand and held trophies cannot float on a missing hand", () => {
  const drawUser = canvasSource.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === "drawUserHunterInHunt");
  const node = drawUser.body.statements.find(item => ts.isVariableStatement(item)
    && item.declarationList.declarations.some(declaration => declaration.name.getText(canvasSource) === "redrawHandV1"));
  assert.ok(node);
  const body = ts.transpileModule(node.getText(canvasSource), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const frame = m.solveHunterRig({ pose: "idle", facing: -1, phase: 0 });
  const calls = [];
  const drawTrophy = canvasFunction("drawClaimedTrophyLayers", { ...m,
    drawNamedTrophyAtAnchor: () => { calls.push("trophy"); return true; },
  });
  for (const side of ["left-arm", "right-arm"]) for (const stateKey of ["injured", "repaired"]) {
    const clinical = medicalArm(side), state = stateKey === "injured" ? clinical.injured : clinical.repaired.state;
    const visual = m.playerProstheticsVisualV1(state, owner);
    const frameLayers = m.userHunterVariantLayers(m.selectUserHunterVariant(m.defaultSave(owner).appearance, "series03-cyber-jawmask"), frame, true)
      .filter(layer => !m.playerProstheticReplacesSurfaceV1(visual, layer.part.slot, layer.part.bone));
    const assets = { hunterProstheticsVisualV1: visual };
    // This clinical fixture equips no Lasershot hand; its new captured branch is inactive.
    const deps = { ...m, assets, frame, context: {}, layers: frameLayers, replacesBackHand: false,
      drawLayer: layer => calls.push(layer.part.slot), drawPlayerProstheticArmV1: (_ctx, _assets, _frame, layer) => calls.push("prosthetic-" + layer.slot) };
    const redraw = new Function(...Object.keys(deps), body + "; return redrawHandV1;")(...Object.values(deps));
    calls.length = 0;
    redraw("hand-back"); redraw("hand-front");
    const absent = side === "left-arm" ? "hand-front" : "hand-back", present = side === "left-arm" ? "hand-back" : "hand-front";
    assert.deepEqual(calls.sort(), (stateKey === "injured" ? [present] : [present, "prosthetic-" + absent]).sort());
    calls.length = 0;
    drawTrophy({}, assets, frame, {}, { elapsed: 0 });
    assert.deepEqual(calls, side === "left-arm" && stateKey === "injured" ? [] : ["trophy"]);
  }
});
