import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PIT_BUILD_INPUTS_20261209, BADLANDS_BUILD_INPUTS_20261209, BADLANDS_PUBLIC_INPUTS_20261209, BADLANDS_SCREEN_PRODUCER_INPUTS_20261209, BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209, BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209, materializeDlcBuildInputs, planDlcBuildInputs, verifyDlcBuildInputs } from "../scripts/materialize-dlc-build-inputs.mjs";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + "\n");
const pitPackId = "pit-test-hunter";
const pitPackRoot = "public/game/dlc/the-pit/" + pitPackId + "/";
const pitRivalRoot = "public/game/the-pit/campaign-rivals/training-rival/";
const onePixelPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
const screenMasters = ["/game/badlands-screen-20261209/prime-scorpion.png", "/game/badlands-screen-20261209/kwei-cockpit-screen.png"];
const expansionMasters = ["/game/badlands-expansion-20261209/amber-stalactite.png", "/game/badlands-expansion-20261209/prime-coast-layered.png"];
const previousPose = "public/game/badlands-codex-20261209/prime-coast.png";
const continuationMaster = "public/game/badlands-continuation-20261209/wristblade-dart.png";
const expansionSource = () => ({assets: expansionMasters.map(path => ({path, referenceInputs: [{sourcePath: previousPose}]}))});

async function fixture(t, { withPitProducer = false } = {}) {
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
  const pitFiles = [
    { path: "assets/fighter.json", bytes: jsonBytes({ id: "test-hunter" }) },
    { path: "assets/sprite.png", bytes: onePixelPng },
  ];
  const pitManifest = { schemaVersion: 1, gameId: "yautja-the-pit", contentVersion: "pit-dlc-v1",
    id: pitPackId, fighterId: "test-hunter", stageIds: ["arena-dlc-test-hunter-1"],
    files: pitFiles.map(({ path, bytes }) => ({ path, size: bytes.length, sha256: sha256(bytes) })) };
  const pitCatalogue = { schemaVersion: 1, gameId: "yautja-the-pit", contentVersion: "pit-dlc-v1",
    packs: [{ id: pitPackId, fighterId: "test-hunter", stageIds: pitManifest.stageIds, manifestSha256: sha256(jsonBytes(pitManifest)) }] };
  for (const file of pitFiles) await write(pitPackRoot + file.path, file.bytes);
  await write(pitPackRoot + "manifest.json", jsonBytes(pitManifest));
  await write(pitPackRoot + "unreferenced.png", onePixelPng);
  await write(PIT_BUILD_INPUTS_20261209[0], jsonBytes(pitCatalogue));
  await write(PIT_BUILD_INPUTS_20261209[2], jsonBytes(pitCatalogue));
  await write(PIT_BUILD_INPUTS_20261209[3], jsonBytes({ schemaVersion: 1, packs: [{ id: pitPackId, status: "installed" }] }));
  const rival = { id: "training-rival", art: {} };
  for (const [field, hashField, file] of [["src", "sha256", "sprite.png"], ["portrait", "portraitSha256", "portrait.png"], ["motion", "motionSha256", "motion.png"]]) {
    await write(pitRivalRoot + file, onePixelPng);
    rival.art[field] = (pitRivalRoot + file).slice("public".length);
    rival.art[hashField] = sha256(onePixelPng);
  }
  await write(PIT_BUILD_INPUTS_20261209[1], jsonBytes([rival]));
  if (withPitProducer) for (const file of ["scripts/prepare-pit-dlc-web.mjs", "scripts/native-asset-origin-v1.mjs", "desktop/pit-dlc.mjs", "desktop/protocol.mjs"]) {
    // Execute the current production scanner and producer, never a test substitute.
    await write(file, execFileSync("git", ["show", "HEAD:" + file], { cwd: projectRoot }));
  }
  git("add", "."); git("commit", "-qm", "current producer fixture");
  return { root, git, write, catalogue, pitCatalogue, pitManifest };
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
  assert.ok(!paths.includes(pitPackRoot + "unreferenced.png"));
  for (const file of [...PIT_BUILD_INPUTS_20261209, pitPackRoot + "manifest.json", pitPackRoot + "assets/fighter.json",
    pitPackRoot + "assets/sprite.png", pitRivalRoot + "sprite.png", pitRivalRoot + "portrait.png", pitRivalRoot + "motion.png"]) assert.ok(paths.includes(file), file);
  assert.equal(new Set(paths).size, paths.length);
});

test("native PIT inputs restore a partial pack before the real producer, preserving installed status and clean Git", async t => {
  const { root, git, pitCatalogue } = await fixture(t, { withPitProducer: true });
  git("sparse-checkout", "init", "--no-cone");
  git("sparse-checkout", "set", "--no-cone", "/app/", "/scripts/", "/desktop/", "/public/**/manifest.json",
    "/public/game/the-pit/campaign-rivals/", "/public/game/dlc/the-pit/catalogue.json", "/public/game/dlc/the-pit/status.json");
  const { createPitDlcService } = await import(pathToFileURL(path.join(root, "desktop/pit-dlc.mjs")).href);
  const { preparePitDlcWeb } = await import(pathToFileURL(path.join(root, "scripts/prepare-pit-dlc-web.mjs")).href);
  const incomplete = await createPitDlcService({ dlcRoot: path.join(root, "public/game/dlc/the-pit"), catalogue: pitCatalogue }).scan();
  assert.equal(incomplete.packs[0].status, "invalid", "the manifest-only checkout must reproduce the incomplete installation");
  const receipt = await materializeDlcBuildInputs(root);
  assert.equal(receipt.pitCataloguePacks, 1);
  assert.equal(receipt.pitInstalledInputPacks, 1);
  assert.deepEqual(await preparePitDlcWeb(root), [{ id: pitPackId, status: "installed" }]);
  await verifyDlcBuildInputs(receipt, root);
  assert.equal(git("diff", "--name-only").toString(), "", "the unmodified production generator must retain exact tracked catalogue and status bytes");
  await assert.rejects(fs.stat(path.join(root, pitPackRoot + "unreferenced.png")), { code: "ENOENT" });
});

test("native PIT declarations reject escaping paths and linked files before materialization", async t => {
  const { root, git, write, pitCatalogue, pitManifest } = await fixture(t);
  const sprite = path.join(root, pitPackRoot + "assets/sprite.png");
  await fs.unlink(sprite); await fs.symlink("../../../other-pack/assets/sprite.png", sprite);
  git("add", "."); git("commit", "-qm", "linked native PIT input");
  assert.throws(() => planDlcBuildInputs(root), /regular tracked file/);
  await fs.unlink(sprite); await write(pitPackRoot + "assets/sprite.png", onePixelPng);
  pitManifest.files[0].path = "assets/../../../unrelated/image.png";
  pitCatalogue.packs[0].manifestSha256 = sha256(jsonBytes(pitManifest));
  await write(pitPackRoot + "manifest.json", jsonBytes(pitManifest));
  await write(PIT_BUILD_INPUTS_20261209[0], jsonBytes(pitCatalogue));
  git("add", "."); git("commit", "-qm", "escaping native PIT declaration");
  assert.throws(() => planDlcBuildInputs(root), /Invalid DLC input/);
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

const resetLine = "fatal: unable to access 'https://example.invalid/repo/': Recv failure: Connection reset by peer";
const promisorLine = "fatal: could not fetch " + "a".repeat(40) + " from promisor remote";
const reset = (fields = {}) => Object.assign(new Error("checkout"), {
  status: 128, signal: null, stderr: Buffer.from(resetLine + "\n" + promisorLine + "\n"), ...fields,
});

test("a promisor reset retries the identical sparse plan and still verifies the restored bytes", async t => {
  const { root, git } = await fixture(t);
  git("sparse-checkout", "init", "--no-cone");
  git("sparse-checkout", "set", "--no-cone", "/app/");
  const plan = planDlcBuildInputs(root), waits = [];
  let calls = 0;
  const receipt = await materializeDlcBuildInputs(root, {
    pause: ms => waits.push(ms),
    checkout(command, args, options) {
      assert.equal(command, "git");
      assert.deepEqual(args, ["sparse-checkout", "add", "--stdin"]);
      assert.equal(options.cwd, root);
      assert.equal(options.input, plan.entries.map(entry => "/" + entry.path + "\n").join(""));
      if (++calls === 1) throw reset();
      return execFileSync(command, args, options);
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(waits, [1000]);
  assert.deepEqual(receipt, await verifyDlcBuildInputs(plan, root));
  assert.equal(git("diff", "--name-only").toString(), "");
});

test("only an isolated promisor reset retries, at most twice, preserving the final error", async t => {
  const { root } = await fixture(t);
  for (const [failure, expected] of [
    [reset(), [1000, 3000]], [reset({ status: 1 }), []], [reset({ signal: "SIGTERM" }), []],
    [reset({ stderr: resetLine }), []], [reset({ stderr: promisorLine }), []],
    [reset({ stderr: "fatal: authentication failed\n" + promisorLine }), []],
    [reset({ stderr: resetLine + "\n" + promisorLine + "\nfatal: index.lock exists" }), []],
  ]) {
    const waits = [];
    let calls = 0;
    await assert.rejects(materializeDlcBuildInputs(root, {
      pause: ms => waits.push(ms), checkout() { calls++; throw failure; },
    }), error => error === failure);
    assert.deepEqual(waits, expected);
    assert.equal(calls, expected.length + 1);
  }
});

test("a changed HEAD during backoff cannot widen the retry plan", async t => {
  const { root, git } = await fixture(t);
  let calls = 0;
  await assert.rejects(materializeDlcBuildInputs(root, {
    checkout() { calls++; throw reset(); },
    pause() { git("commit", "--allow-empty", "-qm", "changed source"); },
  }), /exact source commit/);
  assert.equal(calls, 1);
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
