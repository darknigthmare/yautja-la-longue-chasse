import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: [
    'export * from "./app/game/producedArsenal.ts";',
    'export * from "./app/game/modularWeapons.ts";',
    'export * from "./app/game/hunterRig.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const api = loaded.exports;
const ids = ["wolf-plasma-caster-avpr", "scar-plasma-caster-avp", "celtic-plasma-caster-avp", "chopper-plasma-caster-avp"];
const bind = api.solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
const point = (matrix, value) => api.transformPoint(matrix, value);
const vector = (matrix, value) => ({ x: matrix.a * value.x + matrix.c * value.y, y: matrix.b * value.x + matrix.d * value.y });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const closePoint = (actual, expected, label) => assert.ok(distance(actual, expected) < 1e-8,
  `${label}: ${JSON.stringify(actual)} / ${JSON.stringify(expected)}`);
const closeMatrix = (actual, expected, label) => {
  for (const key of ["a", "b", "c", "d", "e", "f"]) assert.ok(Math.abs(actual[key] - expected[key]) < 1e-8,
    `${label}.${key}: ${actual[key]} / ${expected[key]}`);
};
const origin = (frame, bone) => point(frame.bones[bone], { x: 0, y: 0 });
const norm = value => {
  const length = Math.hypot(value.x, value.y);
  assert.ok(length > 0);
  return { x: value.x / length, y: value.y / length };
};

function fixture(id, input = {}, pose = {}, side) {
  const visual = api.producedArsenalVisualFor({ producedArsenalSelections: { "plasma-caster": id } }, "plasma-caster");
  assert.ok(visual, id);
  const kit = api.modularWeaponKit(visual.id);
  const frame = api.solveHunterRig({ pose: "idle", phase: 0.21, facing: 1, aimAngle: 0,
    scale: 0.85, worldX: 34, worldY: 91, ...input });
  const cannon = api.relativeBoneMatrix(frame, bind, "casterCannon");
  const shoulderBone = api.producedArsenalCasterShoulderBone(visual, side);
  const shoulder = api.relativeBoneMatrix(frame, bind, shoulderBone);
  const torso = api.relativeBoneMatrix(frame, bind, "torso");
  const assembly = api.producedArsenalCasterAssemblyV1(visual, cannon, shoulder, torso, side, pose);
  const fit = api.producedArsenalRigPlacement(visual);
  const world = api.multiplyAffine(assembly.matrix, fit.sourceToRig);
  const parts = kit ? api.solveModularWeapon(kit, assembly.pose).map(part => ({ ...part,
    drawn: api.multiplyAffine(world, part.matrix),
    worldMaster: api.multiplyAffine(world, part.masterMatrix),
  })) : [];
  return { visual, kit, frame, cannon, shoulderBone, shoulder, torso, assembly, fit, world, parts };
}

test("the four source-specific shoulder kits have one movable cannon and an authored mounting pivot", () => {
  for (const id of ids) {
    const f = fixture(id);
    assert.ok(f.kit.includesMount, id);
    assert.ok(f.visual.muzzle, `${id}: inspected native launch point`);
    assert.equal(f.kit.parts.filter(part => part.role === "barrel").length, 1);
    const base = f.kit.parts.find(part => part.parentId === null);
    assert.equal(base.role, "mount");
    closePoint(base.pivot, f.visual.pivot, `${id}: base owns the source mounting point`);
    assert.equal(f.kit.artStatus, "generated-unvalidated");
    assert.equal(f.kit.canonicalFidelity, "not-certified-1-to-1");
  }
});

test("a complete caster base follows the torso and anatomical shoulder without rotating with aim or the hunter's arm", () => {
  for (const id of ids) for (const facing of [-1, 1]) for (const side of [undefined, "left", "right"]) {
    const input = { pose: "run", phase: 0.37, speed: 240, facing, rootRotation: 0.19,
      jointRotations: { torso: -0.22, pelvis: 0.08 }, aimAngle: facing > 0 ? 0 : Math.PI };
    const baseline = fixture(id, input, { deployment: 1 }, side);
    const base = baseline.parts.find(part => part.part.parentId === null);
    closePoint(point(base.worldMaster, base.part.pivot), origin(baseline.frame, baseline.shoulderBone), `${id}: anatomical mount`);
    for (const localAim of [-1.1, -0.4, 0.65]) for (const armTurn of [-0.8, 0.6]) {
      const current = fixture(id, { ...input, aimAngle: facing > 0 ? localAim : Math.PI - localAim,
        jointRotations: { ...input.jointRotations, armFrontUpper: armTurn, armBackUpper: -armTurn } }, { deployment: 1 }, side);
      const currentBase = current.parts.find(part => part.part.parentId === null);
      closeMatrix(currentBase.drawn, base.drawn, `${id}/${facing}/${side}: fixed base across aim and arm swing`);
      for (const support of current.parts.filter(part => part.part.role === "mount")) {
        closeMatrix(support.drawn, baseline.parts.find(part => part.part.id === support.part.id).drawn,
          `${id}:${support.part.id} support does not inherit aiming`);
      }
    }
    const tilted = fixture(id, { ...input, jointRotations: { ...input.jointRotations, torso: 0.31 } }, { deployment: 1 }, side);
    const tiltedBase = tilted.parts.find(part => part.part.parentId === null);
    assert.ok(distance(point(tiltedBase.worldMaster, tiltedBase.part.pivot), point(base.worldMaster, base.part.pivot)) > 1,
      `${id}: torso movement must carry the mount`);
    closePoint(norm(vector(tilted.assembly.matrix, { x: 1, y: 0 })), norm(vector(tilted.torso, { x: 1, y: 0 })), `${id}: torso orientation`);
  }
});

test("the deployed barrel points along the actual world firing direction for both facings and inclined torsos", () => {
  for (const id of ids) for (const facing of [-1, 1]) for (const side of ["left", "right"]) {
    for (const torso of [-0.55, 0, 0.41]) for (const localAim of [-1.25, -0.3, 0, 0.85]) {
      const aimAngle = facing > 0 ? localAim : Math.PI - localAim;
      const f = fixture(id, { facing, aimAngle, rootRotation: 0.15,
        jointRotations: { torso, pelvis: -0.07 } }, { deployment: 1, recoil: 0.4 }, side);
      const barrel = f.parts.find(part => part.part.role === "barrel");
      // The registry registers the source's forward axis onto rig +X. Resolve
      // that source vector independently of the assembly's requested aim field.
      const sourceForward = vector(api.invertAffine(f.fit.sourceToRig), { x: 1, y: 0 });
      closePoint(norm(vector(barrel.worldMaster, sourceForward)), { x: Math.cos(aimAngle), y: Math.sin(aimAngle) },
        `${id}/${facing}/${side}/${torso}/${localAim}: firing direction`);
      const support = f.parts.find(part => part.part.id === barrel.part.parentId);
      closePoint(point(barrel.worldMaster, barrel.part.pivot), point(support.worldMaster, barrel.part.pivot),
        `${id}: cannon pivots at the support rather than orbiting its shoulder`);
    }
  }
});

test("the projectile mouth equals the transformed visible barrel crop during deployment and aiming", () => {
  for (const id of ids) for (const facing of [-1, 1]) for (const deployment of [0, 0.2, 0.55, 1]) {
    const poses = [-0.7, 0.6].map(localAim => fixture(id, { facing, aimAngle: facing > 0 ? localAim : Math.PI - localAim,
      rootRotation: -0.17, jointRotations: { torso: 0.25 } }, { deployment, recoil: 0.6 }, "left"));
    for (const f of poses) {
      const barrel = f.parts.find(part => part.part.role === "barrel");
      const cropPoint = { x: f.visual.muzzle.x - barrel.part.sourceRect.x, y: f.visual.muzzle.y - barrel.part.sourceRect.y };
      const visibleMouth = point(barrel.drawn, cropPoint);
      const projectileMouth = api.producedArsenalMuzzlePoint(f.visual, f.assembly.matrix, f.assembly.pose);
      closePoint(projectileMouth, visibleMouth, `${id}/${facing}/${deployment}: actual rendered mouth`);
      assert.ok(distance(projectileMouth, point(f.world, f.visual.pivot)) > 10, `${id}: projectile cannot originate at the mount`);
    }
    const [first, second] = poses;
    const firstBase = first.parts.find(part => part.part.parentId === null), secondBase = second.parts.find(part => part.part.parentId === null);
    closeMatrix(firstBase.drawn, secondBase.drawn, `${id}: changing aim keeps the base fixed`);
    const firstMouth = api.producedArsenalMuzzlePoint(first.visual, first.assembly.matrix, first.assembly.pose);
    const secondMouth = api.producedArsenalMuzzlePoint(second.visual, second.assembly.matrix, second.assembly.pose);
    if (deployment === 0) closePoint(firstMouth, secondMouth, `${id}: stowed barrel does not track aim`);
    else assert.ok(distance(firstMouth, secondMouth) > 1, `${id}: barrel mouth follows its articulation`);
  }
});

test("omitted or invalid barrel aiming preserves the existing modular poses exactly", () => {
  for (const id of ids) {
    const { kit } = fixture(id);
    for (const deployment of [0, 0.4, 1]) {
      const original = api.solveModularWeapon(kit, { deployment, recoil: 0.5 });
      for (const barrelAimRadians of [undefined, NaN, Infinity, -Infinity, "0"]) {
        assert.deepEqual(api.solveModularWeapon(kit, { deployment, recoil: 0.5, barrelAimRadians }), original);
      }
    }
    for (const part of api.solveModularWeapon(kit)) {
      closeMatrix(part.masterMatrix, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, `${id}:${part.part.id}: native open pose`);
      closeMatrix(part.matrix, { a: 1, b: 0, c: 0, d: 1, e: part.part.sourceRect.x, f: part.part.sourceRect.y },
        `${id}:${part.part.id}: native crop placement`);
    }
  }
});

test("models without a separated shoulder mount retain their previous registration and pose", () => {
  const monobloc = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "plasma-caster" &&
    !api.modularWeaponKit(api.producedArsenalEntryVisual(entry).id));
  assert.ok(monobloc, "the existing whole-image catalogue remains covered");
  for (const id of ["city-plasma-caster", "jungle-plasmacaster", monobloc.id]) for (const facing of [-1, 1]) {
    const pose = { deployment: 0.45, recoil: 0.2, phase: 0.3 };
    const f = fixture(id, { facing, aimAngle: facing > 0 ? -0.5 : Math.PI + 0.5 }, pose);
    const historical = api.multiplyAffine(f.cannon,
      api.producedArsenalCasterRegistration(f.visual, f.cannon, f.shoulder));
    closeMatrix(f.assembly.matrix, historical, `${id}: existing registration`);
    assert.strictEqual(f.assembly.pose, pose, `${id}: no invented mechanical aiming channel`);
    assert.equal(f.assembly.pose.barrelAimRadians, undefined);
  }
});
