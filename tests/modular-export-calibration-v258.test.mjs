import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { calibrateModularExportV258 } from "../scripts/lib/modular-export-calibration-v258.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const historicalPath = "production/modular-weapons-20261207/compiled-arsenal.json";
const historicalGitBlob = "ed9ea381654b0db095009751608cbb79473b5827";
const historicalBytes = await readFile(resolve(root, historicalPath));
const calibrationBytes = await readFile(resolve(root, "app/game/data/hunterMuzzleFlashV258.json"));
const historical = JSON.parse(historicalBytes);
const calibration = JSON.parse(calibrationBytes);
const installed = JSON.parse(await readFile(resolve(root, "app/game/data/producedArsenal.json")));
const installedById = new Map(installed.assets.map(asset => [asset.id, asset]));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const blob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const copy = value => structuredClone(value);
const targetId = "jungle-plasmacaster-barrel";
const compile = (catalogue = historical, source = calibration) => calibrateModularExportV258(catalogue, source);
const packageDirectory = process.env.MODULAR_EXPORT_PACKAGE_DIR;
if (process.env.MODULAR_EXPORT_REQUIRE_PACKAGE === "1") assert.ok(packageDirectory, "CI must provide its actual portable package");

test("the dated extraction catalogue is retained with its exact original bytes", () => {
  assert.equal(blob(historicalBytes), historicalGitBlob);
  assert.equal(historical.assets.find(asset => asset.id === targetId).muzzle, undefined);
});

test("the explicit V258 calibration makes every exported asset equal its installed source without mutating history", () => {
  const before = JSON.stringify(historical), sourceBefore = JSON.stringify(calibration);
  const current = compile();
  assert.deepEqual(current.entries, historical.entries);
  assert.equal(current.assets.length, historical.assets.length);
  for (const asset of current.assets) assert.deepEqual(asset, installedById.get(asset.id), asset.id);
  const changed = current.assets.filter((asset, index) => JSON.stringify(asset) !== JSON.stringify(historical.assets[index]));
  assert.deepEqual(changed.map(asset => asset.id), [targetId]);
  const { muzzle, ...retained } = changed[0];
  assert.deepEqual(retained, historical.assets.find(asset => asset.id === targetId));
  assert.deepEqual(muzzle, { x: 170, y: 505 });
  assert.equal(JSON.stringify(historical), before);
  assert.equal(JSON.stringify(calibration), sourceBefore);
  assert.deepEqual(compile(current), current, "a repeated export does not duplicate or alter the calibration");
});

test("missing, foreign or changed V258 calibration cannot produce an approved export record", () => {
  for (const source of [undefined, null, {}, { ...copy(calibration), version: 259 },
    { ...copy(calibration), modelId: "other-edition" }, { ...copy(calibration), weaponId: "rifle" }])
    assert.throws(() => calibrateModularExportV258(historical, source));
  for (const change of [
    { assetId: "city-plasmacaster" }, { sha256: "0".repeat(64) }, { muzzle: undefined },
    { muzzle: { x: 171, y: 505 } }, { muzzle: { x: -1, y: 505 } },
    { muzzle: { x: 170, y: 887 } }, { muzzle: { x: Infinity, y: 505 } },
  ]) assert.throws(() => compile(historical, { ...copy(calibration), barrel: { ...copy(calibration.barrel), ...change } }));
});

test("a missing, duplicated, substituted or incompatible historical PNG fails closed", () => {
  for (const change of [
    { sha256: "0".repeat(64) }, { src: "/assets/produced-arsenal/another-source.png" },
    { width: 100 }, { height: 400 }, { muzzle: { x: 171, y: 505 } },
  ]) {
    const changed = copy(historical);
    Object.assign(changed.assets.find(asset => asset.id === targetId), change);
    assert.throws(() => compile(changed));
  }
  const missing = copy(historical); missing.assets = missing.assets.filter(asset => asset.id !== targetId);
  assert.throws(() => compile(missing));
  const duplicate = copy(historical); duplicate.assets.push(copy(duplicate.assets.find(asset => asset.id === targetId)));
  assert.throws(() => compile(duplicate));
});

test("calibration cannot be borrowed by a different model, weapon or default image", () => {
  for (const change of [{ binding: { kind: "weapon", id: "rifle" } }, { defaultAssetId: "another-image" },
    { visuals: [{ assetId: targetId, role: "effect", state: "default" }] }]) {
    const changed = copy(historical);
    Object.assign(changed.entries.find(entry => entry.id === "jungle-plasmacaster"), change);
    assert.throws(() => compile(changed));
  }
  const duplicate = copy(historical); duplicate.entries.push(copy(duplicate.entries.find(entry => entry.id === "jungle-plasmacaster")));
  assert.throws(() => compile(duplicate));
});

test("an unrelated asset mismatch remains visible to the unchanged complete catalogue comparison", () => {
  const changed = copy(historical), other = changed.assets.find(asset => asset.id !== targetId);
  other.bytes += 1;
  const current = compile(changed);
  assert.throws(() => {
    for (const asset of current.assets) assert.deepEqual(asset, installedById.get(asset.id), asset.id);
  });
});

test("the actual portable package retains every native byte and the original historical snapshot",
  { skip: !packageDirectory }, async () => {
    const out = resolve(packageDirectory);
    const readLocal = async relative => {
      const file = resolve(out, relative);
      assert.ok(file.startsWith(out + sep), "package paths remain inside the new export");
      return readFile(file);
    };
    const geometryBytes = await readLocal("native-geometry.json");
    const geometry = JSON.parse(geometryBytes);
    const receipt = JSON.parse(await readLocal("export-calibration-v258.json"));
    assert.deepEqual(await readLocal("historical-compiled-arsenal.json"), historicalBytes);
    assert.equal(receipt.historicalCatalogue.gitBlob, historicalGitBlob);
    assert.equal(receipt.sourceManifest.sha256, sha(calibrationBytes));
    assert.equal(receipt.producer, "scripts/build-produced-arsenal-manifest.py#include_muzzle_calibration_v258");
    assert.deepEqual(receipt.barrel, calibration.barrel);
    assert.equal(receipt.artStatus, "generated-unvalidated");
    assert.equal(receipt.canonicalFidelity, "not-certified-1-to-1");
    const expectedMasters = new Set(compile().entries.flatMap(entry => entry.visuals.map(view => view.assetId)));
    assert.deepEqual(new Set(geometry.masters.map(master => master.id)), expectedMasters);
    for (const master of geometry.masters) {
      const { projectSrc, ...record } = master;
      record.src = projectSrc;
      assert.deepEqual(record, installedById.get(master.id), master.id + ": exact current source metadata");
      const bytes = await readLocal(master.src);
      assert.equal(bytes.length, master.bytes, master.id);
      assert.equal(sha(bytes), master.sha256, master.id);
    }
    const originalKits = JSON.parse(await readFile(resolve(root, "app/game/data/modularWeaponKits.json")));
    assert.deepEqual(new Set(geometry.kits.map(kit => kit.id)), new Set(originalKits.kits.map(kit => kit.id)));
    let parts = 0;
    for (const kit of geometry.kits) {
      const { projectMasterSrc, ...restored } = copy(kit);
      restored.masterSrc = projectMasterSrc;
      restored.parts = restored.parts.map(({ projectSrc, ...part }) => ({ ...part, src: projectSrc }));
      assert.deepEqual(restored, originalKits.kits.find(original => original.id === kit.id), kit.id);
      for (const part of kit.parts) {
        const bytes = await readLocal(part.src);
        assert.equal(bytes.length, part.bytes, kit.id + ":" + part.id);
        assert.equal(sha(bytes), part.sha256, kit.id + ":" + part.id);
        parts++;
      }
    }
    assert.deepEqual(await readLocal("pixel-verification.json"),
      await readFile(resolve(root, "production/modular-weapons-20261207/verification.json")));
    const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    if (process.env.MODULAR_EXPORT_SOURCE_COMMIT) assert.equal(sourceCommit, process.env.MODULAR_EXPORT_SOURCE_COMMIT);
    if (process.env.MODULAR_EXPORT_RECEIPT_PATH) {
      const target = resolve(process.env.MODULAR_EXPORT_RECEIPT_PATH);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, JSON.stringify({ status: "PASS_NATIVE_PACKAGE_BYTES", sourceCommit,
        historicalGitBlob, calibrationSha256: sha(calibrationBytes), geometrySha256: sha(geometryBytes),
        masters: geometry.masters.length, kits: geometry.kits.length, parts,
        humanArtReview: false, campaignQualified: false }, null, 2) + "\n");
    }
  });
