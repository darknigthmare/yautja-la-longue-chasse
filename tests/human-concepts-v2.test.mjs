import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path));
const digest = data => createHash("sha256").update(data).digest("hex");
const registry = json("app/game/preserveHumanConceptsV36.json");
const source = json("art-source/human-concepts/v2.0/metadata/profiles.json");
const receipt = json("production/archive-recovery-20261204/human-concepts.json");

test("the recovered V2 catalogue retains the hundred adult design identities and original biographies", () => {
  assert.equal(registry.status, "design-catalogue-only");
  assert.equal(registry.assetVersion, "2.0");
  assert.equal(source.version, "2.0");
  assert.equal(registry.entries.length, 100);
  assert.deepEqual(registry.entries.map(entry => entry.id), Array.from({ length: 100 }, (_, index) => "H" + String(index + 1).padStart(3, "0")));
  for (const entry of registry.entries) {
    const original = source.profiles.find(profile => profile.id === entry.id);
    assert.ok(original, entry.id);
    assert.ok(entry.age >= 18, entry.id);
    assert.ok(entry.profile.startsWith(original.name + " — "), entry.id);
    for (const field of ["name", "age", "origin", "era", "period", "story", "combat"]) assert.deepEqual(entry[field], original[field], entry.id + ":" + field);
  }
  assert.equal(receipt.runtime.readOnly, true);
  assert.equal(receipt.runtime.animatedBodiesProduced, false);
  assert.equal(receipt.runtime.newPlayableCharactersCreated, false);
});

test("all two hundred native PNGs retain their exact latest pixels, dimensions and identity mapping", () => {
  const hashes = new Set(), urls = new Set();
  for (const entry of registry.entries) {
    const original = source.profiles.find(profile => profile.id === entry.id);
    for (const [kind, field] of [["fullBody", "full_body"], ["portrait", "portrait"]]) {
      const picture = entry.images[kind], expected = original[field];
      assert.equal(picture.src, "/game/imports/human-concepts-v2/" + expected.path);
      const data = read("public" + picture.src);
      assert.deepEqual([...data.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
      assert.equal(data.readUInt32BE(16), expected.width);
      assert.equal(data.readUInt32BE(20), expected.height);
      assert.equal(data.length, expected.bytes);
      assert.equal(digest(data), expected.sha256, picture.src);
      assert.equal(picture.sha256, expected.sha256);
      hashes.add(picture.sha256); urls.add(picture.src);
    }
  }
  assert.equal(hashes.size, 200); assert.equal(urls.size, 200);
});

test("provenance distinguishes new pixels, reused blobs and the unactivated source gallery", () => {
  assert.equal(receipt.files.length, 452);
  const groups = Object.groupBy(receipt.files, entry => entry.decision);
  assert.equal(groups["new-pixels-public"].length, 180);
  assert.equal(groups["reused-existing-pixels-public"].length, 20);
  assert.equal(groups["source-metadata-preserved"].length, 251);
  assert.equal(groups["source-html-not-activated"].length, 1);
  for (const entry of groups["reused-existing-pixels-public"]) {
    assert.ok(entry.existingIdenticalGitPaths.length > 0);
    const data = read(entry.destination);
    assert.equal(createHash("sha1").update(Buffer.from(`blob ${data.length}\0`)).update(data).digest("hex"), entry.gitBlob);
  }
  for (const entry of groups["source-metadata-preserved"]) {
    assert.equal(digest(read(entry.destination)), entry.sha256, entry.destination);
  }
  assert.equal(groups["source-html-not-activated"][0].destination, null);
  assert.equal(existsSync(new URL("public/game/imports/human-concepts-v2/Galerie_100_Humains.html", root)), false);
});

test("the real catalogue renders one portrait and full body per identity with design-only labels", async () => {
  const result = await build({
    entryPoints: [new URL("app/game/HumanConceptCatalogue.tsx", root).pathname],
    bundle: true, platform: "node", format: "cjs", jsx: "automatic", write: false, outfile: "/tmp/yautja-human-concepts-test.cjs",
    external: ["react", "react/jsx-runtime"], loader: { ".css": "empty" }, logLevel: "silent",
  });
  const compiledModule = { exports: {} };
  new Function("require", "module", "exports", result.outputFiles.find(file => file.path.endsWith(".cjs")).text)(createRequire(import.meta.url), compiledModule, compiledModule.exports);
  const html = renderToStaticMarkup(React.createElement(compiledModule.exports.default));
  assert.equal((html.match(/data-human-concept="H\d{3}"/g) ?? []).length, 100);
  assert.equal((html.match(/<img /g) ?? []).length, 200);
  assert.equal((html.match(/loading="lazy"/g) ?? []).length, 200);
  assert.ok(html.includes('data-human-write-policy="read-only"'));
  assert.ok(html.includes("références statiques de conception"));
  assert.ok(!html.includes("image non importée"));
  assert.equal((html.match(/data-human-profile-details=/g) ?? []).length, 100);
});
