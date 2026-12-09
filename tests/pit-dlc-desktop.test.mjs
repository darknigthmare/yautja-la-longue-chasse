import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import { createPitDlcService, pitDlcDirectory, PIT_DLC_STATUS_URL } from "../desktop/pit-dlc.mjs";

const digest = (value) => createHash("sha256").update(value).digest("hex");
const url = (name) => "yautja://game/game/dlc/the-pit/" + name;
const bytes = Buffer.from("\x89PNG\r\n\x1a\nunique fixture image", "binary");
const sourceFiles = { "assets/stages/panorama.png": bytes, "assets/fighters/Jungle Hunter.webp": Buffer.from("another unique asset"), "assets/content.json": Buffer.from('{"title":"The PIT"}') };

async function fixture(t) {
  const temporary = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), "yautja-pit-dlc-"));
  const dlcRoot = path.join(temporary, "DLC", "ThePIT");
  t.after(() => fs.rm(temporary, { recursive: true, force: true }));
  const catalogue = { schemaVersion: 1, gameId: "yautja-the-pit", contentVersion: "pit-dlc-v1", packs: [] };
  const manifests = new Map();
  for (const fighterId of ["jungle-hunter", "city-hunter"]) {
    const id = "pit-" + fighterId;
    const stageIds = ["arena-dlc-" + fighterId + "-01", "arena-dlc-" + fighterId + "-02"];
    const manifest = {
      schemaVersion: 1, gameId: catalogue.gameId, contentVersion: catalogue.contentVersion, id, fighterId,
      title: fighterId, stageIds,
      files: Object.entries(sourceFiles).map(([name, content]) => ({ path: name, size: content.length, sha256: digest(content) })),
      content: { title: fighterId },
    };
    const content = Buffer.from(JSON.stringify(manifest));
    manifests.set(id, content);
    catalogue.packs.push({ id, fighterId, title: fighterId, stageIds, manifestSha256: digest(content) });
  }
  async function install(id = "pit-jungle-hunter") {
    const pack = path.join(dlcRoot, id);
    await fs.mkdir(pack, { recursive: true });
    await fs.writeFile(path.join(pack, "manifest.json"), manifests.get(id));
    for (const [name, content] of Object.entries(sourceFiles)) {
      await fs.mkdir(path.dirname(path.join(pack, name)), { recursive: true });
      await fs.writeFile(path.join(pack, name), content);
    }
    return pack;
  }
  async function replaceManifest(transform, id = "pit-jungle-hunter") {
    const original = JSON.parse(manifests.get(id));
    const replacement = transform(original);
    const content = Buffer.from(typeof replacement === "string" ? replacement : JSON.stringify(replacement));
    manifests.set(id, content);
    catalogue.packs.find((pack) => pack.id === id).manifestSha256 = digest(content);
    await fs.writeFile(path.join(dlcRoot, id, "manifest.json"), content);
  }
  const service = () => createPitDlcService({ dlcRoot, catalogue, now: () => new Date("2026-09-20T12:00:00Z") });
  return { temporary, dlcRoot, catalogue, manifests, install, replaceManifest, service };
}

test("DLC directory sits beside the executable in a release and in the project during development", () => {
  assert.equal(pitDlcDirectory({ isPackaged: true, executablePath: path.resolve("release/game.exe"), appPath: path.resolve("release/resources/app.asar") }), path.resolve("release/DLC/ThePIT"));
  assert.equal(pitDlcDirectory({ isPackaged: false, executablePath: path.resolve("node_modules/electron/game"), appPath: path.resolve("project") }), path.resolve("project/DLC/ThePIT"));
});

test("missing DLC folders stay unavailable without creating folders or exposing absolute paths", async (t) => {
  const f = await fixture(t);
  const state = await f.service().scan();
  assert.equal(state.checkedAt, "2026-09-20T12:00:00.000Z");
  assert.deepEqual(state.packs.map((pack) => pack.status), ["missing", "missing"]);
  assert.equal(JSON.stringify(state).includes(f.temporary), false);
  await assert.rejects(fs.access(f.dlcRoot), { code: "ENOENT" });
});

test("one valid pack unlocks only its known ID and ignores unrelated directories and ZIP files", async (t) => {
  const f = await fixture(t);
  await f.install();
  await fs.mkdir(path.join(f.dlcRoot, "pit-unknown", "assets"), { recursive: true });
  await fs.writeFile(path.join(f.dlcRoot, "pit-city-hunter.zip"), "not installed");
  const service = f.service();
  assert.deepEqual((await service.scan()).packs.map((pack) => [pack.id, pack.status]), [
    ["pit-jungle-hunter", "installed"], ["pit-city-hunter", "missing"],
  ]);
  assert.equal((await service.handle({ url: url("pit-unknown/assets/fake.png") })).status, 404);
  assert.equal((await service.handle({ url: url("pit-city-hunter/assets/stages/panorama.png") })).status, 404);
});

test("status and approved assets support GET and HEAD with no-store, type and content lengths", async (t) => {
  const f = await fixture(t);
  await f.install();
  const service = f.service();
  const get = await service.handle(new Request(PIT_DLC_STATUS_URL));
  assert.equal(get.status, 200);
  assert.match(get.headers.get("content-type"), /application\/json/);
  assert.equal(get.headers.get("cache-control"), "no-store");
  assert.equal(get.headers.get("x-content-type-options"), "nosniff");
  assert.match(get.headers.get("content-security-policy"), /script-src 'self'/);
  const text = await get.text();
  assert.equal(Number(get.headers.get("content-length")), Buffer.byteLength(text));
  assert.equal(JSON.parse(text).packs[0].status, "installed");
  const head = await service.handle(new Request(PIT_DLC_STATUS_URL + "?refresh=1", { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-length"), get.headers.get("content-length"));
  assert.equal(await head.text(), "");
  const assetGet = await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png"), method: "GET" });
  assert.equal(assetGet.status, 200);
  assert.equal(assetGet.headers.get("content-type"), "image/png");
  assert.equal(assetGet.headers.get("cache-control"), "no-store");
  assert.deepEqual(Buffer.from(await assetGet.arrayBuffer()), bytes);
  const assetHead = await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png"), method: "HEAD" });
  assert.equal(assetHead.status, 200);
  assert.equal(Number(assetHead.headers.get("content-length")), bytes.length);
  assert.equal(await assetHead.text(), "");
  const encoded = await service.handle({ url: url("pit-jungle-hunter/assets/fighters/Jungle%20Hunter.webp") });
  assert.equal(encoded.status, 200);
  const json = await service.handle({ url: url("pit-jungle-hunter/assets/content.json") });
  assert.deepEqual(await json.json(), { title: "The PIT" });
});

test("DLC requests are handled before renderer fallback and only allow registered asset names", async (t) => {
  const f = await fixture(t);
  const pack = await f.install();
  await fs.writeFile(path.join(pack, "assets/unlisted.png"), bytes);
  await fs.writeFile(path.join(pack, "assets/plugin.js"), "globalThis.injected = true");
  const service = f.service();
  for (const name of ["pit-jungle-hunter/manifest.json", "catalogue.json", "pit-jungle-hunter/assets/unlisted.png", "pit-jungle-hunter/assets/plugin.js", "pit-jungle-hunter/assets/active.svg", ""]) {
    const response = await service.handle({ url: url(name) });
    assert.ok(response instanceof Response, name + " must not fall through");
    assert.ok([403, 404].includes(response.status), name);
  }
  assert.equal(await service.handle({ url: "yautja://game/assets/main.js" }), null);
  assert.equal(await service.handle({ url: "yautja://game/game/assets/base.png" }), null);
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
    const response = await service.handle({ url: PIT_DLC_STATUS_URL, method });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "GET, HEAD");
  }
});

test("encoded traversal, double decoding, malformed escapes, Windows paths and foreign origins cannot reach DLC bytes", async (t) => {
  const f = await fixture(t);
  await f.install();
  const service = f.service();
  for (const name of [
    "pit-jungle-hunter/assets/../manifest.json", "pit-jungle-hunter/assets/%2e%2e/manifest.json",
    "pit-jungle-hunter/assets/%2e%2e%2fmanifest.json", "pit-jungle-hunter/assets/%252e%252e%252fmanifest.json",
    "pit-jungle-hunter/assets/%5c..%5cmanifest.json", "pit-jungle-hunter/assets/%00.png", "pit-jungle-hunter/assets/%zz.png",
    "pit-jungle-hunter/assets/C%3a/private.png", "pit-jungle-hunter//assets/stages/panorama.png",
  ]) {
    const response = await service.handle({ url: url(name) });
    assert.equal(response?.status, 403, name);
  }
  for (const prefix of ["https://game", "file://game", "yautja://evil", "yautja://game:80", "yautja://name@game"]) {
    assert.equal((await service.handle({ url: prefix + "/game/dlc/the-pit/status.json" }))?.status, 403);
  }
});

test("one broken manifest cannot stop validation of another installed pack", async (t) => {
  const f = await fixture(t);
  const broken = await f.install();
  await f.install("pit-city-hunter");
  await fs.writeFile(path.join(broken, "manifest.json"), "{broken}");
  const state = await f.service().scan();
  assert.deepEqual(state.packs.map((pack) => pack.status), ["invalid", "installed"]);
  assert.equal(JSON.stringify(state).includes(f.temporary), false);
});

test("a trusted manifest still requires valid JSON, identity, stage IDs, unique safe files and matching version", async (t) => {
  const transforms = [
    () => "{broken}", (m) => ({ ...m, id: "pit-other" }), (m) => ({ ...m, fighterId: "other" }),
    (m) => ({ ...m, contentVersion: "future-version" }), (m) => ({ ...m, stageIds: ["arena-other"] }),
    (m) => ({ ...m, files: [] }), (m) => ({ ...m, files: [m.files[0], m.files[0]] }),
    (m) => ({ ...m, files: [{ ...m.files[0], path: "assets/../../private.png" }] }),
    (m) => ({ ...m, files: [{ ...m.files[0], path: "assets/plugin.js" }] }),
    (m) => ({ ...m, files: [{ ...m.files[0], path: "assets/active.svg" }] }),
    (m) => ({ ...m, files: [{ ...m.files[0], path: "assets/NUL.png" }] }),
    (m) => ({ ...m, files: [{ ...m.files[0], path: "assets/%252e%252e/private.png" }] }),
    (m) => ({ ...m, files: [{ ...m.files[0], size: -1 }] }),
  ];
  for (let i = 0; i < transforms.length; i += 1) await t.test("invalid manifest " + i, async (sub) => {
    const f = await fixture(sub);
    await f.install();
    await f.replaceManifest(transforms[i]);
    assert.equal((await f.service().scan()).packs[0].status, "invalid");
  });
});

test("every required asset is hashed; same-size corruption is detected even with original mtime", async (t) => {
  const f = await fixture(t);
  const pack = await f.install();
  const service = f.service();
  assert.equal((await service.scan()).packs[0].status, "installed");
  const asset = path.join(pack, "assets/content.json");
  const stat = await fs.stat(asset);
  await fs.writeFile(asset, Buffer.alloc(stat.size, 88));
  await fs.utimes(asset, stat.atime, stat.mtime);
  assert.equal((await service.scan()).packs[0].status, "invalid");
  // Even an untouched image must remain blocked when the pack's other required content is corrupt.
  const response = await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png") });
  assert.equal(response.status, 404);
});

test("missing assets, missing manifest, pack removal and exact reinstallation are reevaluated without restarting", async (t) => {
  const f = await fixture(t);
  const pack = await f.install();
  const service = f.service();
  assert.equal((await service.scan()).packs[0].status, "installed");
  await fs.rm(path.join(pack, "assets/content.json"));
  assert.equal((await service.scan()).packs[0].status, "invalid");
  await f.install();
  assert.equal((await service.scan()).packs[0].status, "installed");
  await fs.rm(path.join(pack, "manifest.json"));
  assert.equal((await service.scan()).packs[0].status, "invalid");
  await fs.rm(pack, { recursive: true });
  assert.equal((await service.scan()).packs[0].status, "missing");
  assert.equal((await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png"), method: "HEAD" })).status, 404);
  await f.install();
  assert.equal((await service.scan()).packs[0].status, "installed");
  assert.equal((await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png") })).status, 200);
});

test("replacing an asset after status refresh cannot serve unverified response bytes", async (t) => {
  const f = await fixture(t);
  const pack = await f.install();
  const service = f.service();
  assert.equal((await service.scan()).packs[0].status, "installed");
  const asset = path.join(pack, "assets/stages/panorama.png");
  await fs.rename(asset, asset + ".previous");
  await fs.writeFile(asset, Buffer.alloc(bytes.length, 65));
  assert.equal((await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png") })).status, 404);
  await fs.rm(asset);
  await fs.rename(asset + ".previous", asset);
  assert.equal((await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png") })).status, 200);
});

test("symlinks at asset, parent folder, pack, root and root ancestor levels are rejected", async (t) => {
  for (const location of ["asset", "assets", "pack", "root", "ancestor"]) await t.test(location, async (sub) => {
    const f = await fixture(sub);
    const pack = await f.install();
    const link = location === "asset" ? path.join(pack, "assets/stages/panorama.png") :
      location === "assets" ? path.join(pack, "assets") : location === "pack" ? pack :
      location === "root" ? f.dlcRoot : path.dirname(f.dlcRoot);
    const target = link + "-actual";
    await fs.rename(link, target);
    try { await fs.symlink(target, link, location === "asset" ? "file" : process.platform === "win32" ? "junction" : "dir"); }
    catch (error) { if (["EPERM", "EACCES"].includes(error.code)) { sub.skip("This OS account cannot create test symlinks"); return; } throw error; }
    const service = f.service();
    assert.equal((await service.scan()).packs[0].status, "invalid");
    assert.equal((await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png") })).status, 404);
  });
});

test("hard-linked assets are rejected even when their bytes match the catalogue", async (t) => {
  const f = await fixture(t);
  const pack = await f.install();
  await fs.link(path.join(pack, "assets/stages/panorama.png"), path.join(f.temporary, "external.png"));
  assert.equal((await f.service().scan()).packs[0].status, "invalid");
});

test("a missing, malformed or ambiguous core catalogue fails closed", async (t) => {
  const f = await fixture(t);
  await f.install();
  for (const catalogue of [null, {}, { ...f.catalogue, packs: [] }, { ...f.catalogue, packs: [f.catalogue.packs[0], f.catalogue.packs[0]] }, { ...f.catalogue, packs: [{ ...f.catalogue.packs[0], manifestSha256: "bad" }] }]) {
    const service = createPitDlcService({ dlcRoot: f.dlcRoot, catalogue });
    assert.equal((await service.handle({ url: PIT_DLC_STATUS_URL })).status, 503);
    assert.equal((await service.handle({ url: url("pit-jungle-hunter/assets/stages/panorama.png") })).status, 503);
  }
});

const nativeId = "campaign-apprentice";
const nativeArt = "/game/the-pit/campaign-rivals/" + nativeId + "/";

async function writeDistribution(root, catalogue) {
  const file = path.join(root, "app/game/systems/pitDlcCatalogue.generated.json");
  const baseFile = path.join(root, "app/game/data/pitCampaignRivals.json");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.mkdir(path.dirname(baseFile), { recursive: true });
  await fs.writeFile(file, JSON.stringify(catalogue));
  await fs.writeFile(baseFile, JSON.stringify([{ id: nativeId, art: {src: nativeArt + "stance.webp", portrait: nativeArt + "portrait.webp", motion: nativeArt + "motion.webp", sha256: digest(bytes), portraitSha256: digest(bytes), motionSha256: digest(bytes)} }]));
  return file;
}

async function writeNativeArt(renderer) {
  const dir = path.join(renderer, nativeArt);
  await fs.mkdir(dir, { recursive: true });
  for (const name of ["stance.webp", "portrait.webp", "motion.webp"]) await fs.writeFile(path.join(dir, name), bytes);
}

test("desktop staging produces an ASAR with the trusted catalogue even when web packs are absent or stale", async t => {
  const { stageDesktopRenderer } = await import("../desktop/build-paths.mjs");
  const { createPackage, listPackage, extractFile } = await import("@electron/asar");
  const f = await fixture(t);
  const renderer = path.join(f.temporary, "renderer");
  await writeDistribution(f.temporary, f.catalogue);
  await fs.mkdir(renderer);
  await fs.writeFile(path.join(renderer, "index.html"), "game");
  const publicDlc = path.join(renderer, "game/dlc/the-pit");
  await writeNativeArt(renderer);
  for (const scenario of ["clean", "installed"]) {
    if (scenario === "installed") {
      await f.install();
      await fs.cp(f.dlcRoot, publicDlc, { recursive: true });
      await fs.writeFile(path.join(publicDlc, "catalogue.json"), "stale web catalogue");
    }
    const stage = path.join(f.temporary, "stage-" + scenario);
    await stageDesktopRenderer(renderer, stage, f.temporary);
    const asar = path.join(f.temporary, scenario + ".asar");
    await createPackage(stage, asar);
    assert.deepEqual(listPackage(asar).map(name => name.replaceAll("\\", "/")).filter(name => name.startsWith("/game/dlc/the-pit/")),
      ["/game/dlc/the-pit/catalogue.json"]);
    assert.deepEqual(JSON.parse(extractFile(asar, "game/dlc/the-pit/catalogue.json")), f.catalogue);
    assert.deepEqual(extractFile(asar, (nativeArt + "stance.webp").slice(1)), bytes);
  }
});

test("full and source-light web delivery keep a partial installation and its pinned artwork in agreement", async t => {
  const { execFileSync } = await import("node:child_process");
  const { preparePitDlcWeb } = await import("../scripts/prepare-pit-dlc-web.mjs");
  const { createNativeAssetManifestV1, NATIVE_ASSET_MANIFEST_V1 } = await import("../scripts/native-asset-origin-v1.mjs");
  const f = await fixture(t);
  await f.install();
  const root = path.join(f.temporary, "web");
  const publicDlc = path.join(root, "public/game/dlc/the-pit");
  const source = await writeDistribution(root, f.catalogue);
  await fs.cp(f.dlcRoot, publicDlc, { recursive: true });
  await assert.rejects(preparePitDlcWeb(root), /ENOENT/);
  await writeNativeArt(path.join(root, "public"));
  const motionFile = path.join(root, "public", nativeArt, "motion.webp");
  await fs.writeFile(motionFile, "damaged motion sheet");
  await assert.rejects(preparePitDlcWeb(root), /empreinte de campagne invalide/);
  await fs.writeFile(motionFile, bytes);
  const initial = await preparePitDlcWeb(root);
  assert.deepEqual(initial.map(entry => [entry.id, entry.status]), [["pit-jungle-hunter", "installed"], ["pit-city-hunter", "missing"]]);
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  git("init", "-q");
  git("add", "public");
  git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "source fixture");
  const origin = createNativeAssetManifestV1({ repositoryRoot: root, sourceCommit: git("rev-parse", "HEAD").trim() });
  const proof = path.join(root, NATIVE_ASSET_MANIFEST_V1);
  await fs.mkdir(path.dirname(proof), { recursive: true });
  await fs.writeFile(proof, JSON.stringify(origin));
  for (const name of Object.keys(sourceFiles).filter(name => /\.(png|webp)$/.test(name))) {
    await fs.unlink(path.join(publicDlc, "pit-jungle-hunter", name));
  }
  await fs.unlink(path.join(root, "public", nativeArt, "stance.webp"));
  assert.deepEqual(await preparePitDlcWeb(root), initial);
  await fs.writeFile(source, JSON.stringify({ ...f.catalogue, packs: f.catalogue.packs.slice(1) }));
  await assert.rejects(preparePitDlcWeb(root), /catalogue/);
});
