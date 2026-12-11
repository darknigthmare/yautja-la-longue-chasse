import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterPlasmacasterWorkshopV1.ts";',
    'export * from "./app/game/hunterAssembliesV188.ts";',
    'export * from "./app/game/hunterRig.ts";',
    'export * from "./app/game/userHunterVariants.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const api = loaded.exports;
const freeze = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return value;
};
const closePoint = (actual, expected, label) => assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-8,
  `${label}: ${JSON.stringify(actual)} / ${JSON.stringify(expected)}`);
const closeMatrix = (actual, expected, label) => {
  for (const key of ["a", "b", "c", "d", "e", "f"]) assert.ok(Math.abs(actual[key] - expected[key]) < 1e-8,
    `${label}.${key}: ${actual[key]} / ${expected[key]}`);
};
const origin = (frame, bone) => api.transformPoint(frame.bones[bone], { x: 0, y: 0 });

test("known caster choices only replace that family's model; invalid choices and other selections stay intact", () => {
  const existing = freeze({ "plasma-caster": "jungle-plasmacaster", wristblades: "jungle-wrist-blades",
    "energy-rifle": "wolf-plasma-pistol-avpr", "articulated-arm": "wolf-articulated-arm" });
  const before = structuredClone(existing);
  assert.ok(api.CASTER_WORKSHOP_MODELS_V1.some(model => model.id === "wolf-plasma-caster-avpr"));
  for (const model of api.CASTER_WORKSHOP_MODELS_V1) {
    assert.equal(model.binding.id, "plasma-caster");
    const changed = api.casterWorkshopSelectionV1(existing, model.id);
    assert.deepEqual(changed, { ...existing, "plasma-caster": model.id });
    assert.notStrictEqual(changed, existing);
  }
  for (const unknown of ["not-a-caster", "wolf-plasma-pistol-avpr", "__proto__"]) {
    assert.strictEqual(api.casterWorkshopSelectionV1(existing, unknown), existing);
    assert.equal(api.casterWorkshopSelectionV1(undefined, unknown), undefined);
  }
  const removed = api.casterWorkshopSelectionV1(existing, "");
  assert.deepEqual(removed, { wristblades: existing.wristblades, "energy-rifle": existing["energy-rifle"],
    "articulated-arm": existing["articulated-arm"] });
  assert.equal(api.casterWorkshopSelectionV1({ "plasma-caster": "jungle-plasmacaster" }, ""), undefined);
  assert.deepEqual(existing, before, "changing a draft cannot mutate the existing loadout selections");
});

test("caster palettes preserve authored part identities, mount side, energy and all other assemblies", () => {
  const existing = freeze({
    caster: { baseId: "authored-caster-base", articulationIds: ["authored-link-a", "authored-link-b"],
      cannonSegmentIds: ["authored-receiver", "authored-barrel", "authored-mouth"], mountSide: "right",
      colors: { base: "#112233", energy: "#aabbcc" } },
    triLaser: { ...api.TRI_LASER_DEFAULT_V188, color: "#f12345" },
    backpack: { modelId: "field-pack", state: "closed", contents: {} },
  });
  const before = structuredClone(existing);
  for (const palette of api.CASTER_WORKSHOP_PALETTES_V1) {
    const painted = api.setCasterPigmentsV1(existing, palette.colors);
    assert.deepEqual(painted.caster, { ...existing.caster, colors: { ...existing.caster.colors, ...palette.colors } });
    assert.strictEqual(painted.caster.articulationIds, existing.caster.articulationIds);
    assert.strictEqual(painted.caster.cannonSegmentIds, existing.caster.cannonSegmentIds);
    assert.strictEqual(painted.triLaser, existing.triLaser);
    assert.strictEqual(painted.backpack, existing.backpack);
    assert.equal(painted.caster.colors.energy, "#aabbcc", "a metal palette must not recolour plasma");
  }
  const mixed = api.setCasterPigmentsV1(existing, { base: "#123456", articulation: "red", cannon: "#fff",
    energy: "#010203", foreign: "#aabbcc" });
  assert.deepEqual(mixed.caster.colors, { base: "#123456", energy: "#010203" });
  assert.strictEqual(api.setCasterPigmentsV1(existing, { base: "invalid", cannon: null }), existing);
  assert.deepEqual(existing, before);
});

test("creating a pigment uses the model's reference attachment without inventing a left or right mount", () => {
  const prior = freeze({ triLaser: { ...api.TRI_LASER_DEFAULT_V188, color: "#a01020" } });
  const result = api.setCasterPigmentsV1(prior, { cannon: "#456789", energy: "#78bcde" });
  assert.equal(result.caster.mountSide, "reference");
  assert.equal(api.casterMountSideV1(result), undefined, "reference mode cannot translate the historical/model mount");
  assert.strictEqual(result.triLaser, prior.triLaser);
  assert.deepEqual(result.caster.colors, { cannon: "#456789", energy: "#78bcde" });
  assert.deepEqual(api.normalizeAssembliesV188(JSON.parse(JSON.stringify(result))), result,
    "the reference-side colour choice survives the actual save normalizer");
  assert.equal(api.setCasterPigmentsV1(undefined, { base: "#123456" }).caster.mountSide, "reference");
  for (const value of ["#123456", "#ABCDEF"]) assert.equal(api.casterPigmentInputV1(value), value);
  for (const value of ["#fff", "123456", "red", "#zzzzzz", ""]) assert.equal(api.casterPigmentInputV1(value), undefined);
});

test("restoring caster colours retains the exact parts, side and independent tri-laser configuration", () => {
  const existing = freeze({ caster: { baseId: "source-base", articulationIds: ["source-link"],
    cannonSegmentIds: ["source-cannon"], mountSide: "left", colors: { cannon: "#112233", energy: "#456789" } },
    triLaser: { ...api.TRI_LASER_DEFAULT_V188, color: "#ff2200" },
  });
  const cleared = api.clearCasterPigmentsV1(existing);
  assert.equal(cleared.caster.colors, undefined);
  assert.deepEqual(cleared.caster, { baseId: "source-base", articulationIds: ["source-link"],
    cannonSegmentIds: ["source-cannon"], mountSide: "left" });
  assert.strictEqual(cleared.triLaser, existing.triLaser);
  assert.strictEqual(api.clearCasterPigmentsV1(cleared), cleared);
  assert.equal(api.clearCasterPigmentsV1(undefined), undefined);
  assert.equal(existing.caster.colors.energy, "#456789");
});

test("the preview covers every action with bounded values, one recoil pulse and a fully folded ending", () => {
  const phases = new Set();
  for (let step = 0; step <= 800; step++) {
    const sample = api.sampleCasterPreviewV1(step / 200);
    phases.add(sample.phase);
    for (const key of ["deployment", "charge", "recoil"]) {
      assert.ok(Number.isFinite(sample[key]) && sample[key] >= 0 && sample[key] <= 1, `${sample.phase}: ${key}`);
    }
    if (sample.charge > 0 || sample.recoil > 0) assert.equal(sample.deployment, 1, "charge and recoil require a deployed barrel");
    if (sample.recoil > 0) assert.equal(sample.phase, "Tir", "one firing interval owns recoil");
  }
  assert.deepEqual([...phases], ["Replié", "Déploiement", "Visée", "Charge", "Tir", "Retour en visée", "Repli"]);
  const start = api.sampleCasterPreviewV1(0), end = api.sampleCasterPreviewV1(api.CASTER_PREVIEW_DURATION_V1);
  assert.deepEqual(start, { phase: "Replié", deployment: 0, charge: 0, recoil: 0 });
  assert.deepEqual(end, { phase: "Repli", deployment: 0, charge: 0, recoil: 0 });
  assert.deepEqual(api.sampleCasterPreviewV1(100), end);
  assert.deepEqual(api.sampleCasterPreviewV1(-100), start);
  for (const invalid of [NaN, Infinity, -Infinity]) assert.deepEqual(api.sampleCasterPreviewV1(invalid), start);
  assert.equal(api.sampleCasterPreviewV1(2.4).recoil, 1);
  assert.ok(api.sampleCasterPreviewV1(2.5).recoil < api.sampleCasterPreviewV1(2.4).recoil);
  assert.equal(api.sampleCasterPreviewV1(2.65).recoil, 0);
  assert.ok(api.sampleCasterPreviewV1(2.2).charge > api.sampleCasterPreviewV1(1.7).charge);
});

test("explicit caster sides retarget to each anatomy's actual shoulder without moving the body or applying the offset twice", () => {
  const variants = ["ref01-comic-blue-dreads", "ref02-heavy-twin-cannon"].map(id => {
    const variant = api.USER_HUNTER_VARIANTS.find(entry => entry.id === id);
    assert.ok(variant?.bindPoints, `${id}: inspected custom bind points`);
    assert.notDeepEqual(variant.bindPoints.armFrontUpper, api.HUNTER_RIG_BIND_POINTS.armFrontUpper);
    return variant;
  });
  assert.notDeepEqual(variants[0].bindPoints.armFrontUpper, variants[1].bindPoints.armFrontUpper,
    "the test must cover two different source anatomies");
  for (const variant of variants) for (const facing of [-1, 1]) for (const side of ["left", "right"]) {
    for (const deployment of [0, 0.6, 1]) for (const pose of ["idle", "run", "climb"]) {
      const appearance = { userVariant: { variantId: variant.id, partOverrides: {} } };
      const input = { pose, phase: 0.38, speed: 240, facing, aimAngle: facing > 0 ? -0.5 : Math.PI + 0.5,
        rootRotation: 0.17, jointRotations: { torso: -0.2, pelvis: 0.08, armFrontUpper: 0.4, armBackUpper: -0.35 },
        casterDeployment: deployment, scale: 0.8, worldX: 45, worldY: -17 };
      const neutral = api.retargetUserHunterRigFrame(appearance, api.solveHunterRig(input));
      const source = api.solveHunterRig({ ...input, casterMountSide: side });
      const sourceBefore = structuredClone(source);
      const current = api.retargetUserHunterRigFrame(appearance, source);
      const shoulder = side === "left" ? "armFrontUpper" : "armBackUpper";
      closePoint(origin(current, "casterShoulderMount"), origin(current, shoulder), `${variant.id}/${side}/${facing}: exact socket`);
      for (const bone of api.HUNTER_RIG_BONE_ORDER.filter(id => !id.startsWith("caster"))) {
        closeMatrix(current.bones[bone], neutral.bones[bone], `${variant.id}:${bone}: unchanged body`);
      }
      for (const bone of api.HUNTER_RIG_BONE_ORDER.filter(id => id.startsWith("caster") && id !== "casterShoulderMount")) {
        closeMatrix(current.localMatrices[bone], neutral.localMatrices[bone], `${variant.id}:${bone}: no repeated mount translation`);
      }
      assert.equal(current.casterMountSide, side);
      assert.equal(current.casterDeployment, deployment);
      assert.strictEqual(api.retargetUserHunterRigFrame(appearance, current), current, "the already-retargeted frame is not displaced again");
      assert.deepEqual(source, sourceBefore, "retargeting cannot mutate the caller's native frame");
    }
  }
});
