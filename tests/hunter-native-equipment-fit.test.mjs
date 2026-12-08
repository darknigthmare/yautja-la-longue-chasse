import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import sharp from "sharp";
import { hunterNativeEquipmentMatrix } from "../app/game/hunterNativeEquipmentFit.ts";
import { solveHunterRig, relativeBoneMatrix, multiplyAffine, transformPoint, invertAffine } from "../app/game/hunterRig.ts";

const MORPHS = ["classic", "elder", "super", "feral", "huntress", "young"];
const bind = solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-8, `${message}: ${actual} != ${expected}`);
const fixtures = {
  chest: { bone: "torso", anchor: { x: 127.5, y: 145 } },
  belt: { bone: "pelvis", anchor: { x: 131, y: 195 } },
  thigh: { bone: "legFrontUpper", anchor: { x: 166, y: 236 } },
  knee: { bone: "legFrontLower", anchor: { x: 174, y: 262 } },
  bracer: { bone: "armFrontLower", anchor: { x: 198, y: 190 } },
};

test("six patella registrations land inside the original visible knee and correct the detached source plate", async () => {
  for (const morph of MORPHS) {
    const { data, info } = await sharp(`public/game/assets/v3/actors/yautja/hunter/body/${morph}/full.webp`)
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const fit = hunterNativeEquipmentMatrix(morph, "knee");
    const anchor = transformPoint(fit, fixtures.knee.anchor);
    const alpha = data[(Math.round(anchor.y) * info.width + Math.round(anchor.x)) * info.channels + 3];
    assert.ok(alpha >= 96, `${morph}: kneecap anchor must be on the existing body`);
    assert.ok(anchor.x - fixtures.knee.anchor.x >= 12, `${morph}: old inner-thigh placement must move to patella`);
    assert.ok(anchor.y >= 250 && anchor.y <= 263, `${morph}: plate must not slip onto the lower shin`);
  }
});

test("cuffs adapt to limb thickness without changing length, longitudinal alignment or handedness", () => {
  for (const morph of MORPHS) for (const [slot, origin, vector] of [
    ["bracer", { x: 185, y: 161 }, { x: 27, y: 55 }],
    ["thigh", { x: 153, y: 221 }, { x: 16, y: 62 }],
  ]) {
    const fit = hunterNativeEquipmentMatrix(morph, slot);
    const first = transformPoint(fit, origin);
    const last = transformPoint(fit, { x: origin.x + vector.x, y: origin.y + vector.y });
    close(last.x - first.x, vector.x, `${morph}/${slot}: longitudinal x`);
    close(last.y - first.y, vector.y, `${morph}/${slot}: longitudinal y`);
    assert.ok(fit.a * fit.d - fit.b * fit.c > 0, `${morph}/${slot}: no reflected cuff`);
  }
  assert.ok(hunterNativeEquipmentMatrix("super", "bracer").a > hunterNativeEquipmentMatrix("classic", "bracer").a);
  assert.deepEqual(hunterNativeEquipmentMatrix("classic", "chest-classic"), { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
});

test("fitted armour remains fixed to its owning bone in six poses, two directions and 17 permitted build comparisons", async () => {
  const result = await build({ stdin: { contents: 'export * from "./app/game/hunterRigBodyBuildV186.ts"; export * from "./app/game/hunterCustomizationV180.ts";',
    resolveDir: process.cwd(), loader: "ts" }, bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent" });
  const { HUNTER_ALLOWED_BUILDS_V180, hunterBuildPreviewAxesV186 } = await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64"));
  let combinations = 0;
  for (const morph of MORPHS) for (const buildId of HUNTER_ALLOWED_BUILDS_V180[morph]) {
    combinations++;
    const axes = hunterBuildPreviewAxesV186({ bodyMorphId: morph, bodyBuildIdV180: buildId }, true);
    const buildMatrix = { a: axes.x, b: 0, c: 0, d: axes.y, e: 128 * (1 - axes.x), f: 384 * .95 * (1 - axes.y) };
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
      const frame = solveHunterRig({ pose, facing, phase: .34, speed: 240, verticalVelocity: pose === "fall" ? 400 : 0, extractionProgress: .5 });
      const before = JSON.stringify(frame);
      for (const [slot, fixture] of Object.entries(fixtures)) {
        const fit = hunterNativeEquipmentMatrix(morph, slot);
        const bone = relativeBoneMatrix(frame, bind, fixture.bone);
        const render = multiplyAffine(buildMatrix, multiplyAffine(bone, fit));
        const transformed = transformPoint(render, fixture.anchor);
        const local = transformPoint(invertAffine(multiplyAffine(buildMatrix, bone)), transformed);
        const expected = transformPoint(fit, fixture.anchor);
        close(local.x, expected.x, `${morph}/${buildId}/${pose}/${facing}/${slot}: attachment x`);
        close(local.y, expected.y, `${morph}/${buildId}/${pose}/${facing}/${slot}: attachment y`);
      }
      assert.equal(JSON.stringify(frame), before, "fitting armour must not modify skeleton, anchors or weapon aim");
    }
  }
  assert.equal(combinations, 17);
});

test("all chest styles share the same body fit and established shoulder, shin, mask and weapon fits remain independent", () => {
  for (const morph of MORPHS) {
    for (const style of ["classic", "city", "avp", "super"]) assert.deepEqual(
      hunterNativeEquipmentMatrix(morph, `chest-${style}`), hunterNativeEquipmentMatrix(morph, "chest"));
    for (const existing of ["shoulder-classic", "shin", "thigh-lower", "mask", "cannon", "blades"]) {
      assert.equal(hunterNativeEquipmentMatrix(morph, existing), undefined, existing);
    }
  }
});
