import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { materializeDlcBuildInputs, planDlcBuildInputs, verifyDlcBuildInputs } from "../scripts/materialize-dlc-build-inputs.mjs";

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-dlc-inputs-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  const write = async (file, bytes) => { await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true }); await fs.writeFile(path.join(root, file), bytes); };
  git("init", "-q"); git("config", "user.name", "DLC input fixture"); git("config", "user.email", "fixture@example.invalid");
  for (const file of [
    "dlc/prey-2022/tools/prepare-runtime.mjs", "dlc/prey-2022/tools/attach-sprites.mjs",
    "dlc/prey-2022/tools/attach-props.mjs", "dlc/prey-2022/tools/attach-scenery.mjs",
    "dlc/prey-2022/runtime/src/player.js", "dlc/prey-2022/v0.6.0/src/player.js",
    "dlc/prey-2022/v0.6.0/assets/icons/icon.svg", "dlc/prey-2022/v0.6.0/JOUER_PREY_DLC_V0_6.html",
    "dlc/example/current/index.html", "dlc/example/current/src/player.js",
    "dlc/example/current/runtime-assets/portrait.webp", "dlc/example/overlay/assets/old-prop.svg",
    "dlc/example/old-release/source.zip", "dlc/example/unrelated/art.png",
  ]) await write(file, "tracked fixture bytes for " + file);
  await write("dlc/example/current/ASSET_BUILD.json", JSON.stringify({ delivery: "relative-images" }));
  const catalogue = [{ id: "example", version: "1", sourceRoot: "dlc/example/current", entry: "index.html", include: ["src"],
    assetOverlays: [{ sourceRoot: "dlc/example/overlay", include: ["assets"] }] }];
  await write("app/game/data/archiveDlcCatalogue.json", JSON.stringify(catalogue));
  git("add", "."); git("commit", "-qm", "current producer fixture");
  return { root, git, write, catalogue };
}

test("the current catalogue restores PREY, nested player images and declared overlays without historical archives", async t => {
  const { root } = await fixture(t), plan = planDlcBuildInputs(root);
  const paths = plan.entries.map(entry => entry.path);
  for (const file of ["dlc/prey-2022/tools/prepare-runtime.mjs", "dlc/prey-2022/runtime/src/player.js",
    "dlc/example/current/index.html", "dlc/example/current/ASSET_BUILD.json", "dlc/example/current/runtime-assets/portrait.webp",
    "dlc/example/overlay/assets/old-prop.svg"]) assert.ok(paths.includes(file), file);
  assert.ok(!paths.includes("dlc/example/old-release/source.zip"));
  assert.ok(!paths.includes("dlc/example/unrelated/art.png"));
  assert.equal(new Set(paths).size, paths.length);
});

test("an actual sparse Git checkout restores exact blobs and refuses altered or truncated working bytes", async t => {
  const { root, git } = await fixture(t);
  git("sparse-checkout", "init", "--no-cone");
  git("sparse-checkout", "set", "--no-cone", "/app/");
  const selected = path.join(root, "dlc/example/current/runtime-assets/portrait.webp");
  await assert.rejects(fs.stat(selected), { code: "ENOENT" });
  const receipt = await materializeDlcBuildInputs(root);
  const original = await fs.readFile(selected);
  assert.ok(receipt.files > 0 && receipt.bytes > 0);
  assert.ok(receipt.entries.every(entry => /^[a-f0-9]{64}$/.test(entry.sha256)));
  assert.equal(git("diff", "--name-only").toString(), "");
  const corrupted = Buffer.from(original); corrupted[0] ^= 1;
  await fs.writeFile(selected, corrupted);
  await assert.rejects(verifyDlcBuildInputs(receipt, root), /differs from the current Git blob/);
  await fs.writeFile(selected, original.subarray(1));
  await assert.rejects(verifyDlcBuildInputs(receipt, root), /differs from the current Git blob/);
});

test("a selected symlink or escaping source is rejected before sparse materialization", async t => {
  const { root, git, write, catalogue } = await fixture(t);
  const target = path.join(root, "dlc/example/overlay/assets/old-prop.svg");
  await fs.unlink(target); await fs.symlink("../../../current/index.html", target);
  git("add", "."); git("commit", "-qm", "invalid link fixture");
  assert.throws(() => planDlcBuildInputs(root), /regular tracked file/);
  await fs.unlink(target); await write("dlc/example/overlay/assets/old-prop.svg", "restored regular source");
  catalogue[0].sourceRoot = "../outside";
  await write("app/game/data/archiveDlcCatalogue.json", JSON.stringify(catalogue));
  git("add", "."); git("commit", "-qm", "invalid path fixture");
  assert.throws(() => planDlcBuildInputs(root), /Invalid DLC input/);
});
