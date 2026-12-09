import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { BADLANDS_BUILD_INPUTS_20261209, BADLANDS_PUBLIC_INPUTS_20261209, BADLANDS_SCREEN_PRODUCER_INPUTS_20261209, BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209, BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209, materializeDlcBuildInputs, planDlcBuildInputs, verifyDlcBuildInputs } from "../scripts/materialize-dlc-build-inputs.mjs";

const screenMasters = ["/game/badlands-screen-20261209/prime-scorpion.png", "/game/badlands-screen-20261209/kwei-cockpit-screen.png"];
const expansionMasters = ["/game/badlands-expansion-20261209/amber-stalactite.png", "/game/badlands-expansion-20261209/prime-coast-layered.png"];
const previousPose = "public/game/badlands-codex-20261209/prime-coast.png";
const continuationMaster = "public/game/badlands-continuation-20261209/wristblade-dart.png";
const expansionSource = () => ({assets: expansionMasters.map(path => ({path, referenceInputs: [{sourcePath: previousPose}]}))});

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
  for (const input of BADLANDS_BUILD_INPUTS_20261209) {
    const file = input.endsWith("/backdrops") ? input + "/amber-cave.webp"
      : input.endsWith("/sprite-sheets") ? input + "/dek_unarmed.webp" : input;
    await write(file, "tracked Badlands producer bytes for " + file);
  }
  for (const file of BADLANDS_PUBLIC_INPUTS_20261209) await write(file, "tracked Badlands delivery bytes for " + file);
  for (const file of BADLANDS_SCREEN_PRODUCER_INPUTS_20261209) await write(file, "tracked Badlands screen producer for " + file);
  await write(BADLANDS_SCREEN_PRODUCER_INPUTS_20261209[1], JSON.stringify({assets: screenMasters.map(path => ({path}))}));
  for (const file of screenMasters) await write("public" + file, "tracked screen master " + file);
  for (const file of BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209) await write(file, "tracked Badlands expansion producer for " + file);
  for (const file of BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209) await write(file, "tracked Badlands continuation producer for " + file);
  await write(BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209[1], JSON.stringify({assets:[{master:continuationMaster}]}));
  await write(continuationMaster, "tracked isolated blade master");
  await write(BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209[1], JSON.stringify(expansionSource()));
  for (const file of expansionMasters) await write("public" + file, "tracked expansion master " + file);
  await write(previousPose, "previous generated pose reference");
  await write("public/game/badlands-expansion-20261209/unreferenced.png", "unused expansion master");
  await write("public/game/badlands-screen-20261209/unreferenced.png", "unused source outside the declared export");
  await write("dlc/predator-badlands/runtime/originals/unrelated.png", "source art outside the producer plan");
  await write("public/game/unrelated/image.png", "unrelated public image");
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
  for (const file of ["public/game/dlc/predator-badlands/index.html", "public/game/badlands-codex-20261209/amber-cave.png",
    "dlc/predator-badlands/v0.1.0/src/badlands-data.js", "dlc/predator-badlands/v0.2.0/src/core.js",
    "dlc/predator-badlands/runtime/build.py", "dlc/predator-badlands/runtime/backdrops/amber-cave.webp",
    "dlc/predator-badlands/runtime/sprite-sheets/dek_unarmed.webp",
    "dlc/predator-badlands/runtime/screen-sprites-20261209.json", "dlc/predator-badlands/runtime/screen-backdrops-20261209.json",
    ...BADLANDS_SCREEN_PRODUCER_INPUTS_20261209, ...screenMasters.map(file => "public" + file),
    ...BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209, ...expansionMasters.map(file => "public" + file), previousPose,
    ...BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209, continuationMaster]) assert.ok(paths.includes(file), file);
  assert.ok(!paths.includes("dlc/predator-badlands/runtime/originals/unrelated.png"));
  assert.ok(!paths.includes("public/game/unrelated/image.png"));
  assert.ok(!paths.includes("public/game/badlands-screen-20261209/unreferenced.png"));
  assert.ok(!paths.includes("public/game/badlands-expansion-20261209/unreferenced.png"));
  assert.equal(new Set(paths).size, paths.length);
});

test("the screen and expansion declarations restore exact PNG masters and previous poses from sparse Git", async t => {
  const { root, git } = await fixture(t);
  git("sparse-checkout", "init", "--no-cone"); git("sparse-checkout", "set", "--no-cone", "/app/");
  const sources = [...BADLANDS_SCREEN_PRODUCER_INPUTS_20261209, ...screenMasters.map(file => "public" + file),
    ...BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209, ...expansionMasters.map(file => "public" + file), previousPose,
    ...BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209, continuationMaster];
  for (const file of sources) await assert.rejects(fs.stat(path.join(root, file)), {code: "ENOENT"});
  const receipt = await materializeDlcBuildInputs(root);
  for (const file of sources) {
    const absolute = path.join(root, file), original = await fs.readFile(absolute);
    await fs.writeFile(absolute, original.subarray(1));
    await assert.rejects(verifyDlcBuildInputs(receipt, root), /differs from the current Git blob/);
    await fs.writeFile(absolute, original);
  }
  await verifyDlcBuildInputs(receipt, root);
  assert.equal(git("diff", "--name-only").toString(), "");
});

test("expansion declarations cannot restore unrelated or escaping masters or previous poses", async t => {
  const {root, git, write} = await fixture(t), declaration = BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209[1];
  for (const bad of [
    {assets: [{path: "/game/unrelated/image.png"}]},
    {assets: [{path: "/game/badlands-expansion-20261209/../image.png"}]},
    {assets: [{path: expansionMasters[0], referenceInputs: [{sourcePath: "public/game/unrelated/image.png"}]}]},
    {assets: [{path: expansionMasters[0], referenceInputs: [{sourcePath: "public/game/badlands-codex-20261209/../image.png"}]}]},
  ]) {
    await write(declaration, JSON.stringify(bad)); git("add", "."); git("commit", "-qm", "invalid expansion declaration");
    assert.throws(() => planDlcBuildInputs(root), /versioned PNG folder/);
  }
  await write(declaration, JSON.stringify(expansionSource()));
  const master = path.join(root, "public" + expansionMasters[0]);
  await fs.unlink(master); await fs.symlink("../unrelated/image.png", master);
  git("add", "."); git("commit", "-qm", "linked expansion master");
  assert.throws(() => planDlcBuildInputs(root), /regular tracked file/);
});

test("a source declaration cannot import unrelated public files, traversal paths or linked PNG masters", async t => {
  const { root, git, write } = await fixture(t);
  const source = BADLANDS_SCREEN_PRODUCER_INPUTS_20261209[1];
  for (const file of ["/game/unrelated/image.png", "/game/badlands-screen-20261209/../unrelated/image.png", "/game/badlands-screen-20261209/unreferenced.webp"]) {
    await write(source, JSON.stringify({assets: [{path: file}]}));
    git("add", "."); git("commit", "-qm", "invalid source path fixture");
    assert.throws(() => planDlcBuildInputs(root), /versioned PNG folder/);
  }
  await write(source, JSON.stringify({assets: screenMasters.map(path => ({path}))}));
  const master = path.join(root, "public" + screenMasters[0]);
  await fs.unlink(master); await fs.symlink("../unrelated/image.png", master);
  git("add", "."); git("commit", "-qm", "linked screen master fixture");
  assert.throws(() => planDlcBuildInputs(root), /regular tracked file/);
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

test("the exact native Badlands HTML and panorama restore from sparse Git and reject changed, truncated or linked delivery", async t => {
  const { root, git } = await fixture(t);
  git("sparse-checkout", "init", "--no-cone"); git("sparse-checkout", "set", "--no-cone", "/app/");
  for (const file of BADLANDS_PUBLIC_INPUTS_20261209) await assert.rejects(fs.stat(path.join(root, file)), { code: "ENOENT" });
  const receipt = await materializeDlcBuildInputs(root);
  for (const file of BADLANDS_PUBLIC_INPUTS_20261209) {
    const absolute = path.join(root, file), original = await fs.readFile(absolute);
    const changed = Buffer.from(original); changed[0] ^= 1;
    await fs.writeFile(absolute, changed);
    await assert.rejects(verifyDlcBuildInputs(receipt, root), /differs from the current Git blob/);
    await fs.writeFile(absolute, original.subarray(1));
    await assert.rejects(verifyDlcBuildInputs(receipt, root), /differs from the current Git blob/);
    await fs.writeFile(absolute, original);
  }
  await verifyDlcBuildInputs(receipt, root);
  const panorama = path.join(root, "public/game/badlands-codex-20261209/amber-cave.png");
  await fs.unlink(panorama); await fs.symlink("../dlc/predator-badlands/index.html", panorama);
  git("add", panorama); git("commit", "-qm", "linked public delivery fixture");
  assert.throws(() => planDlcBuildInputs(root), /regular tracked file/);
});
