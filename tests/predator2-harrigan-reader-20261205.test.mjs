import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { FILM_READER_PORTRAITS, FILM_STATIC_PORTRAITS_20261204 } from "../scripts/lib/archive-film-visuals-20261204.mjs";
import { PREDATOR2_HARRIGAN_READER_PORTRAIT_20261205 as portrait } from "../scripts/lib/predator2-harrigan-portrait-20261205.mjs";
import { buildArchiveDlcFiles } from "../scripts/prepare-archive-dlc-runtime.mjs";

const root = new URL("../", import.meta.url), digest = value => createHash("sha256").update(value).digest("hex");
const read = file => readFile(new URL(file, root));
const json = async file => JSON.parse(await read(file));

test("Harrigan Codex descriptor matches the native candidate and its single film reference without inventing a Git revision", async () => {
  const manifest = await json("app/game/data/predator2HarriganPortraitRecovery20261205.json"), source = manifest.assets[0];
  for (const key of ["src", "width", "height", "sha256", "sourceStatus", "provenancePath"]) assert.equal(portrait[key], source[key], key);
  assert.equal(portrait.provenanceCommit, null);
  assert.equal(digest(await read("public" + portrait.src)), portrait.sha256); assert.equal(digest(await read(source.sourcePath)), portrait.sha256);
  assert.equal(portrait.sourceReferences.length, 1);
  assert.equal(portrait.sourceReferences[0].src, source.sourceReferences[0].src);
  assert.equal(digest(await read("public" + portrait.sourceReferences[0].src)), portrait.sourceReferences[0].sha256);
  assert.equal(portrait.referenceUrl, source.sourceReferences[0].publicationUrl);
  for (const key of ["fullBody", "humanArtValidated", "canonCertified", "animationReady", "gameplayIntegrated"]) assert.equal(source[key], false, key);
  assert.match(portrait.label, /candidat/); assert.match(portrait.description, /tête et épaules/);
});

test("the prepared P2 reader adds Harrigan only as a Codex source while all native and recovered art remains unchanged", async () => {
  const catalogue = await json("app/game/data/archiveDlcCatalogue.json"), pack = catalogue.find(item => item.id === "predator-2-1990");
  const original = await read(pack.sourceRoot + "/" + pack.entry), files = await buildArchiveDlcFiles(pack);
  const scripts = [...files].filter(([name]) => name.endsWith(".js")).map(([, content]) => String(content)).join("\n");
  assert.ok(scripts.includes(portrait.src)); assert.ok(!scripts.includes("ursa-portrait-three-quarter-candidate.png"));
  assert.equal([...files.keys()].some(path => path.includes("harrigan-portrait-three-quarter-candidate")), false);
  const sourceRoots = [pack.sourceRoot, ...pack.assetOverlays.map(item => item.sourceRoot)];
  let images = 0;
  for (const [name, content] of files) {
    if (!/\.(svg|png|jpe?g)$/.test(name)) continue;
    let source;
    for (const dir of sourceRoots) { try { source = await read(dir + "/" + name); break; } catch (error) { if (error.code !== "ENOENT") throw error; } }
    assert.ok(source, name); assert.equal(digest(content), digest(source), name); images++;
  }
  assert.ok(images >= 46); assert.equal(digest(await read(pack.sourceRoot + "/" + pack.entry)), digest(original));
  assert.deepEqual(FILM_READER_PORTRAITS.filter(item => item.packId === pack.id).map(item => item.id), ["city-hunter", "harrigan"]);
  assert.deepEqual(FILM_STATIC_PORTRAITS_20261204.map(item => item.id), ["city-hunter", "oni", "warlord"]);
});
