import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterLasershotClawV254';
  export * from './app/game/hunterFeralShieldV254';
  export * from './app/game/hunterMountedPose';
  export * from './app/game/userHunterMountAnimations';
  export * from './app/game/hunterRig';
  export { USER_HUNTER_VARIANTS, selectUserHunterVariant, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { traversalAvatarLayersV246 } from './app/game/homeworldTraversalAvatarV246';
  export { defaultSave } from './app/game/save';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", write: false, logLevel: "silent" });
const loaded = { exports: {} }; new Function("require", "module", "exports", built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports, original = m.defaultSave("2026-12-09T00:00:00.000Z");
const appearance = m.selectLasershotClawV254(m.selectFeralShieldV254(original.appearance, m.FERAL_SHIELD_V254.referenceIds.deployed), m.LASERSHOT_CLAW_V254.referenceId);
const actors = [...["classic", "elder", "super", "feral", "huntress", "young"].map(bodyMorphId => ({ ...appearance, bodyMorphId })),
  ...m.USER_HUNTER_VARIANTS.map(variant => m.selectUserHunterVariant(appearance, variant.id))];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("the actual mounted solver seats the mechanical opening on the same left rein and preserves every segment length", t => {
  let cases = 0, maximumSourceContactError = 0, maximumTargetError = 0, worst = null;
  for (const actor of actors) for (const mount of m.USER_HUNTER_MOUNT_ANIMATIONS)
    for (const action of ["idle", "run", "attack"]) for (const facing of [-1, 1]) {
      const sample = m.sampleUserMountAnimation(mount, m.mountedActionClipId(mount, action), 137);
      const pose = m.solveMountedHunterPose({ appearance: actor, anchors: sample.anchors, riderScale: mount.riderScale,
        canvasWidth: mount.frameWidth, facing, action, phase: sample.phase, seatAmount: 1 });
      const neutral = m.retargetUserHunterRigFrame(actor, m.solveHunterRig({ pose: "idle", facing: 1 }));
      const claw = m.lasershotClawV254(actor, pose.frame, { mountedGrip: true });
      assert.equal(claw.state, "grip");
      const socketError = distance(claw.contact, pose.contacts.handFront), targetError = distance(claw.contact, pose.targets.handFront);
      maximumSourceContactError = Math.max(maximumSourceContactError, socketError);
      if (targetError > maximumTargetError) { maximumTargetError = targetError; worst = { body: actor.userVariant?.variantId ?? actor.bodyMorphId, mount: mount.id, action, facing, targetError }; }
      assert.ok(socketError < 1e-8, "the rendered source opening equals the solver's actual left-hand contact");
      assert.ok(targetError < 1e-8, JSON.stringify(worst));
      for (const bone of ["armBackLower", "handBack", "armFrontLower", "handFront", "legBackLower", "footBack", "legFrontLower", "footFront"])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(neutral.localMatrices[bone].e, neutral.localMatrices[bone].f)) < 1e-10);
      cases++;
    }
  t.diagnostic(`${cases} actual mounted configurations; source/socket error ${maximumSourceContactError} px; greatest explicit target gap ${maximumTargetError} px; ${JSON.stringify(worst)}`);
});

test("production traversal layers show one mechanical hand, no hidden organic hand/glove/net and one folded shield in the proper pass", () => {
  const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0], sample = m.sampleUserMountAnimation(mount, "idle", 0);
  for (const actor of actors) {
    const pose = m.solveMountedHunterPose({ appearance: actor, anchors: sample.anchors, riderScale: mount.riderScale,
      canvasWidth: mount.frameWidth, seatAmount: 1 });
    const visual = { appearance: actor, armorId: "hunter", weaponIds: ["wristblades"], gearIds: [] };
    const before = JSON.stringify(pose.frame), layers = m.traversalAvatarLayersV246(visual, pose.frame, true);
    const hands = layers.filter(layer => layer.equipmentV254?.kind === "hand-replacement");
    const shields = layers.filter(layer => layer.equipmentV254?.kind === "shield");
    assert.equal(hands.length, 1); assert.equal(hands[0].equipmentV254.layer.state, "grip");
    assert.equal(shields.length, 1); assert.equal(shields[0].equipmentV254.layer.state, "folded");
    assert.equal(layers.some(layer => layer.userPartSlot === "hand-back" || layer.userPartSlot === "glove-back"
      || layer.id === "body-hand-back" || layer.id === "net-hand-back"), false);
    for (const layer of [...hands, ...shields]) assert.deepEqual(["far", "near", "grip"].filter(pass => m.hunterMountedBoneVisible(layer.bone, pass)), ["grip"]);
    assert.equal(JSON.stringify(pose.frame), before, "drawing all mounted passes never solves the left hand a second time");
  }
});
