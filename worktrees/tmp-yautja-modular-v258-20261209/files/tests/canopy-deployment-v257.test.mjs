import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  entryPoints: [root + "app/game/canopyDeploymentV257.ts"], bundle: true, write: false,
  platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const manifest = JSON.parse(await readFile(root + "app/game/data/canopyDeploymentV257.json", "utf8"));

test("all five recovered Canopy originals match their exact PNG bytes and native dimensions", () => {
  assert.equal(manifest.poses.length, 5);
  assert.deepEqual(manifest.poses.map(pose => pose.id), ["folded", "opening", "half", "almost", "deployed"]);
  assert.equal(manifest.artStatus, "generated-unvalidated");
  assert.equal(manifest.riderReady, false);
  assert.equal(api.CANOPY_DEPLOYMENT_STEP_MS_V257, 360);
  for (const pose of manifest.poses) {
    const bytes = readPublicAssetV252(root, pose.src);
    assert.ok(bytes, pose.src);
    assert.equal(bytes.length, pose.bytes);
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(bytes.readUInt32BE(16), 1536);
    assert.equal(bytes.readUInt32BE(20), 1024);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), pose.sha256);
    assert.equal(api.canopyNativeDimensionsMatchV257(pose, 1536, 1024), true);
    for (const dimensions of [[0, 0], [1, 1], [1536, 1023], [1024, 1536]]) {
      assert.equal(api.canopyNativeDimensionsMatchV257(pose, ...dimensions), false);
    }
  }
});

test("retry URLs advance per exact source and survive a new reader without growing the source set", () => {
  const [pose, untouched] = api.CANOPY_DEPLOYMENT_POSES_V257;
  assert.equal(api.canopySourceAttemptV257(pose.src), 0);
  assert.equal(api.canopySourceUrlV257(pose.src, 0), pose.src);
  const first = api.retryCanopySourceV257(pose.src);
  assert.equal(first, 1);
  assert.equal(api.canopySourceAttemptV257(pose.src), first);
  assert.equal(api.canopySourceUrlV257(pose.src, first), pose.src + "?canopyRetryV257=1");
  const second = api.retryCanopySourceV257(pose.src);
  assert.equal(second, 2);
  assert.notEqual(api.canopySourceUrlV257(pose.src, first), api.canopySourceUrlV257(pose.src, second));
  assert.equal(api.canopySourceAttemptV257(untouched.src), 0);
  for (const src of ["/game/mobility/fake.png", pose.src + "?canopyRetryV257=999", "__proto__"]) {
    assert.equal(api.retryCanopySourceV257(src), undefined);
    assert.equal(api.canopySourceAttemptV257(src), undefined);
    assert.equal(api.canopySourceUrlV257(src, 0), null);
  }
  for (const attempt of [-1, 1.5, Infinity, NaN]) assert.equal(api.canopySourceUrlV257(pose.src, attempt), null);
});
