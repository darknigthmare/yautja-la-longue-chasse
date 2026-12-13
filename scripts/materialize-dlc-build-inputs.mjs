/** Restore only the current local DLC producer inputs in sparse CI checkouts. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const cataloguePath = "app/game/data/archiveDlcCatalogue.json";
export const PIT_BUILD_INPUTS_20261209 = Object.freeze([
  "app/game/systems/pitDlcCatalogue.generated.json", "app/game/data/pitCampaignRivals.json",
  "public/game/dlc/the-pit/catalogue.json", "public/game/dlc/the-pit/status.json",
]);
const preyInputs = [
  "dlc/prey-2022/tools/prepare-runtime.mjs", "dlc/prey-2022/tools/attach-sprites.mjs",
  "dlc/prey-2022/tools/attach-props.mjs", "dlc/prey-2022/tools/attach-scenery.mjs",
  "dlc/prey-2022/runtime", "dlc/prey-2022/v0.6.0/src",
  "dlc/prey-2022/v0.6.0/assets/icons", "dlc/prey-2022/v0.6.0/JOUER_PREY_DLC_V0_6.html",
];
// Badlands is installed by the Mausoleum adapter, outside archiveDlcCatalogue.
// Keep only the preserved engine and the inputs read by its current HTML builder.
export const BADLANDS_BUILD_INPUTS_20261209 = Object.freeze([
  "dlc/predator-badlands/v0.1.0/src/badlands-data.js",
  "dlc/predator-badlands/v0.2.0/src/data.js", "dlc/predator-badlands/v0.2.0/src/core.js",
  "dlc/predator-badlands/v0.2.0/styles/badlands.css",
  ...["build.py", "index.template.html", "sprites.css", "codex.css", "sprites.json", "sprites.webp",
    "supplement.json", "supplement.webp", "new-sprites.json", "new-backdrops.json",
    "screen-sprites-20261209.json", "screen-backdrops-20261209.json",
    "expansion-sprites-20261209.json", "expansion-backdrops-20261209.json", "continuation-sprites-20261209.json",
    "expedition-data.js", "hunt-kit.js", "expedition.js", "codex-data.js", "field-renderer.js",
    "roles.js", "browser.js", "backdrops", "sprite-sheets"].map(file => "dlc/predator-badlands/runtime/" + file),
]);
export const BADLANDS_PUBLIC_INPUTS_20261209 = Object.freeze([
  "public/game/dlc/predator-badlands/index.html",
  "public/game/badlands-codex-20261209/amber-cave.png",
]);
export const BADLANDS_SCREEN_PRODUCER_INPUTS_20261209 = Object.freeze([
  "scripts/build-badlands-screen-assets.mjs",
  "art-source/predator-badlands/screen-20261209/generation.json",
]);
export const BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209 = Object.freeze([
  "scripts/build-badlands-expansion-assets.mjs",
  "art-source/predator-badlands/expansion-20261209/generation.json",
]);
export const BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209 = Object.freeze([
  "scripts/build-badlands-continuation-assets.mjs",
  "art-source/predator-badlands/continuation-20261209/generation.json",
]);
const git = (root, args) => execFileSync("git", args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
const hash = (algorithm, bytes) => createHash(algorithm).update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
function local(file) {
  assert.ok(typeof file === "string" && /^[A-Za-z0-9._/-]+$/.test(file) &&
    file.split("/").every(part => part && part !== "." && part !== ".."), "Invalid DLC input: " + file);
  return file;
}

export function planDlcBuildInputs(root = projectRoot) {
  const sourceCommit = git(root, ["rev-parse", "HEAD"]).toString().trim();
  const tree = new Map(git(root, ["ls-tree", "-r", "-z", sourceCommit]).toString().split("\0").filter(Boolean).map(line => {
    const [header, file] = line.split("\t"), [mode, type, blob] = header.split(" ");
    return [file, { mode, type, blob }];
  }));
  const catalogueBytes = git(root, ["show", sourceCommit + ":" + cataloguePath]);
  const catalogue = JSON.parse(catalogueBytes);
  assert.ok(Array.isArray(catalogue) && catalogue.length > 0, "The active archive catalogue is required");
  const files = new Set([cataloguePath]);
  function addTrackedFile(file) {
    local(file);
    const entry = tree.get(file);
    assert.ok(entry && entry.type === "blob" && ["100644", "100755"].includes(entry.mode), "DLC input must be a regular tracked file: " + file);
    assert.doesNotMatch(file, /\.(?:zip|7z|rar)$/i, "Historical distribution archives are not build inputs");
    files.add(file);
  }
  function add(target) {
    local(target);
    assert.ok(target.startsWith("dlc/"), "A local DLC input must stay within dlc/: " + target);
    const matches = [...tree.keys()].filter(file => file === target || file.startsWith(target + "/"));
    assert.ok(matches.length > 0, "Missing current DLC input: " + target);
    for (const file of matches) addTrackedFile(file);
  }
  // The hosted and local producers both scan native optional packs. A sparse
  // manifest without its assets is a partial installation and would rewrite
  // installed packs as invalid. Restore only active, committed declarations.
  for (const file of PIT_BUILD_INPUTS_20261209) addTrackedFile(file);
  const pit = JSON.parse(git(root, ["show", sourceCommit + ":" + PIT_BUILD_INPUTS_20261209[0]]));
  const rivals = JSON.parse(git(root, ["show", sourceCommit + ":" + PIT_BUILD_INPUTS_20261209[1]]));
  assert.ok(pit.schemaVersion === 1 && pit.gameId === "yautja-the-pit" && pit.contentVersion === "pit-dlc-v1" &&
    Array.isArray(pit.packs) && pit.packs.length > 0 && pit.packs.length <= 256, "The active PIT catalogue is required");
  const pitIds = new Set();
  let pitInstalledInputPacks = 0;
  for (const pack of pit.packs) {
    assert.ok(typeof pack.fighterId === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pack.fighterId) &&
      pack.id === "pit-" + pack.fighterId && !pitIds.has(pack.id), "Invalid or repeated PIT pack identity");
    pitIds.add(pack.id);
    const prefix = "public/game/dlc/the-pit/" + pack.id + "/", manifestPath = prefix + "manifest.json";
    // Optional packs not present in the source commit remain absent.
    if (!tree.has(manifestPath)) continue;
    addTrackedFile(manifestPath);
    const bytes = git(root, ["show", sourceCommit + ":" + manifestPath]);
    assert.equal(hash("sha256", bytes), pack.manifestSha256, "PIT manifest differs from the active catalogue: " + pack.id);
    const manifest = JSON.parse(bytes);
    assert.ok(manifest.schemaVersion === 1 && manifest.gameId === pit.gameId && manifest.contentVersion === pit.contentVersion &&
      manifest.id === pack.id && manifest.fighterId === pack.fighterId && Array.isArray(manifest.files) &&
      manifest.files.length > 0 && manifest.files.length <= 4096, "Invalid PIT native manifest: " + pack.id);
    for (const entry of manifest.files) {
      const relative = local(entry.path);
      assert.ok(relative.startsWith("assets/"), "PIT native input must stay inside its pack assets: " + relative);
      addTrackedFile(prefix + relative);
    }
    pitInstalledInputPacks++;
  }
  assert.ok(Array.isArray(rivals) && rivals.length > 0, "The native PIT campaign rivals are required");
  for (const rival of rivals) {
    assert.ok(typeof rival.id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rival.id), "Invalid PIT campaign rival identity");
    const prefix = "/game/the-pit/campaign-rivals/" + rival.id + "/";
    for (const file of [rival.art?.src, rival.art?.portrait, rival.art?.motion]) {
      assert.ok(typeof file === "string" && file.startsWith(prefix) && /^[a-z0-9_-]+\.(png|webp)$/.test(file.slice(prefix.length)),
        "PIT campaign input must stay inside its native rival folder");
      addTrackedFile("public" + file);
    }
  }
  for (const input of preyInputs) add(input);
  for (const input of BADLANDS_BUILD_INPUTS_20261209) add(input);
  // The catalogue still cannot select arbitrary public paths. These native
  // delivery files are explicit, regular Git blobs verified like every DLC input.
  for (const file of BADLANDS_PUBLIC_INPUTS_20261209) addTrackedFile(file);
  for (const file of BADLANDS_SCREEN_PRODUCER_INPUTS_20261209) addTrackedFile(file);
  // The screen exporter reads this source declaration, not its derived runtime
  // manifests. Restore only its named PNG masters in the versioned art folder.
  // Reading from HEAD keeps an edited local declaration from widening the plan.
  const screenSource = JSON.parse(git(root, ["show", sourceCommit + ":" + BADLANDS_SCREEN_PRODUCER_INPUTS_20261209[1]]));
  assert.ok(Array.isArray(screenSource.assets), "Badlands screen asset declaration is required");
  for (const asset of screenSource.assets) {
    assert.ok(typeof asset?.path === "string" && /^\/game\/badlands-screen-20261209\/[a-z0-9]+(?:-[a-z0-9]+)*\.png$/.test(asset.path),
      "Badlands screen master must stay in its versioned PNG folder: " + asset?.path);
    addTrackedFile("public" + asset.path);
  }
  for (const file of BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209) addTrackedFile(file);
  for (const file of BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209) addTrackedFile(file);
  const continuationSource = JSON.parse(git(root, ["show", sourceCommit + ":" + BADLANDS_CONTINUATION_PRODUCER_INPUTS_20261209[1]]));
  assert.ok(Array.isArray(continuationSource.assets), "Badlands continuation declaration is required");
  for (const asset of continuationSource.assets) {
    assert.ok(typeof asset?.master === "string" && /^public\/game\/badlands-continuation-20261209\/[a-z0-9]+(?:-[a-z0-9]+)*\.png$/.test(asset.master), "Badlands continuation master must stay in its versioned folder");
    addTrackedFile(asset.master);
  }
  const expansionSource = JSON.parse(git(root, ["show", sourceCommit + ":" + BADLANDS_EXPANSION_PRODUCER_INPUTS_20261209[1]]));
  assert.ok(Array.isArray(expansionSource.assets), "Badlands expansion asset declaration is required");
  for (const asset of expansionSource.assets) {
    assert.ok(typeof asset?.path === "string" && /^\/game\/badlands-expansion-20261209\/[a-z0-9]+(?:-[a-z0-9]+)*\.png$/.test(asset.path),
      "Badlands expansion master must stay in its versioned PNG folder: " + asset?.path);
    addTrackedFile("public" + asset.path);
    // The exporter also verifies previous generated source poses by their hashes.
    // Remote production photographs remain reference metadata, never build inputs.
    for (const input of asset.referenceInputs ?? []) if (input.sourcePath) {
      assert.ok(/^public\/game\/badlands-(?:codex|screen)-20261209\/[a-z0-9]+(?:-[a-z0-9]+)*\.png$/.test(input.sourcePath),
        "Badlands previous source must stay in a versioned PNG folder: " + input.sourcePath);
      addTrackedFile(input.sourcePath);
    }
  }
  for (const pack of catalogue) {
    const rootPath = local(pack.sourceRoot);
    add(rootPath + "/" + local(pack.entry));
    assert.ok(Array.isArray(pack.include), "Archive input declaration is required: " + pack.id);
    for (const input of pack.include) add(rootPath + "/" + local(input));
    for (const overlay of pack.assetOverlays ?? []) {
      assert.ok(Array.isArray(overlay.include), "Overlay input declaration is required: " + pack.id);
      for (const input of overlay.include) add(local(overlay.sourceRoot) + "/" + local(input));
    }
    // The current folder player verifies these exact native bytes against its
    // ASSET_BUILD receipt. Earlier releases and unrelated source art stay out.
    if (tree.has(rootPath + "/ASSET_BUILD.json")) {
      add(rootPath + "/ASSET_BUILD.json");
      add(rootPath + "/runtime-assets");
    }
  }
  return { sourceCommit, catalogueGitBlob: gitBlob(catalogueBytes), pitCataloguePacks: pit.packs.length, pitInstalledInputPacks,
    entries: [...files].sort().map(file => ({ path: file, gitBlob: tree.get(file).blob })) };
}

export async function verifyDlcBuildInputs(plan, root = projectRoot) {
  assert.equal(git(root, ["rev-parse", "HEAD"]).toString().trim(), plan.sourceCommit, "DLC preparation must keep the exact source commit");
  const entries = [];
  for (const entry of plan.entries) {
    const absolute = path.join(root, entry.path), stat = await fs.lstat(absolute);
    assert.ok(stat.isFile() && !stat.isSymbolicLink(), "DLC input must be a regular file: " + entry.path);
    assert.equal(await fs.realpath(absolute), absolute, "DLC input traverses a symlink: " + entry.path);
    const bytes = await fs.readFile(absolute);
    assert.equal(gitBlob(bytes), entry.gitBlob, "DLC input differs from the current Git blob: " + entry.path);
    entries.push({ ...entry, bytes: bytes.length, sha256: hash("sha256", bytes) });
  }
  return { ...plan, entries, files: entries.length, bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0) };
}

function promisorConnectionReset(error) {
  if (error?.status !== 128 || error.signal || error.code) return false;
  const lines = String(error.stderr ?? "").trim().split(/\r?\n/);
  return lines.length === 2 &&
    /^fatal: unable to access 'https?:\/\/[^'\r\n]+': Recv failure: Connection reset by peer$/.test(lines[0]) &&
    /^fatal: could not fetch [0-9a-f]{40}(?:[0-9a-f]{24})? from promisor remote$/.test(lines[1]);
}

export async function materializeDlcBuildInputs(root = projectRoot, { checkout = execFileSync, pause = delay } = {}) {
  const plan = planDlcBuildInputs(root);
  const input = plan.entries.map(entry => "/" + entry.path).join("\n") + "\n";
  const delays = [1000, 3000];
  for (let attempt = 0; ; attempt++) {
    try {
      // Default execFileSync pipes keep stderr on the error and forward it to the caller.
      const output = checkout("git", ["sparse-checkout", "add", "--stdin"], { cwd: root, input, maxBuffer: 32 * 1024 * 1024 });
      if (output?.length) process.stdout.write(output);
      break;
    } catch (error) {
      if (attempt >= delays.length || !promisorConnectionReset(error)) throw error;
      console.warn("DLC sparse checkout lost its promisor connection. Retrying in %d ms.", delays[attempt]);
      await pause(delays[attempt]);
      assert.equal(git(root, ["rev-parse", "HEAD"]).toString().trim(), plan.sourceCommit, "DLC retry must keep the exact source commit");
    }
  }
  return verifyDlcBuildInputs(plan, root);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--plan")) {
    const plan = planDlcBuildInputs();
    console.log(JSON.stringify({ sourceCommit: plan.sourceCommit, files: plan.entries.length, catalogueGitBlob: plan.catalogueGitBlob,
      pitCataloguePacks: plan.pitCataloguePacks, pitInstalledInputPacks: plan.pitInstalledInputPacks }));
  } else {
    const receipt = await materializeDlcBuildInputs();
    const output = path.join(projectRoot, "outputs/qa-production-dlc-inputs/receipt.json");
    await fs.mkdir(path.dirname(output), { recursive: true });
    await fs.writeFile(output, JSON.stringify(receipt, null, 2) + "\n");
    console.log(JSON.stringify({ sourceCommit: receipt.sourceCommit, files: receipt.files, bytes: receipt.bytes,
      pitCataloguePacks: receipt.pitCataloguePacks, pitInstalledInputPacks: receipt.pitInstalledInputPacks }));
  }
}
