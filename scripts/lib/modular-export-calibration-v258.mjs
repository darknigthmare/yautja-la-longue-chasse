import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

const SOURCE = Object.freeze({
  version: 258,
  modelId: "jungle-plasmacaster",
  weaponId: "plasma-caster",
  assetId: "jungle-plasmacaster-barrel",
  sha256: "6880df69857f3b7c663c19160cf2cf464150a2e3c1246295c9dc8b36420577d3",
  muzzle: Object.freeze({ x: 170, y: 505 }),
});

/** Match include_muzzle_calibration_v258 after historical catalogue merging.
 * The dated extraction catalogue stays untouched. This only supplies the
 * already installed, source-pinned V258 mouth to the current portable export. */
export function calibrateModularExportV258(catalogue, calibration) {
  assert.ok(catalogue?.schemaVersion === 1 && Array.isArray(catalogue.assets) && Array.isArray(catalogue.entries),
    "Invalid historical modular catalogue");
  assert.ok(calibration && calibration.version === SOURCE.version &&
    calibration.modelId === SOURCE.modelId && calibration.weaponId === SOURCE.weaponId,
    "Missing or incompatible export muzzle calibration V258");
  assert.ok(calibration.barrel?.assetId === SOURCE.assetId && calibration.barrel.sha256 === SOURCE.sha256,
    "Missing or substituted export muzzle source V258");
  assert.ok(isDeepStrictEqual(calibration.barrel.muzzle, SOURCE.muzzle),
    "Conflicting export muzzle point V258");
  const records = catalogue.assets.filter(asset => asset.id === SOURCE.assetId);
  assert.equal(records.length, 1, "The exact Jungle barrel must occur once");
  const asset = records[0];
  assert.ok(asset.src === "/assets/produced-arsenal/" + SOURCE.assetId + ".png" && asset.sha256 === SOURCE.sha256,
    "Missing or substituted historical Jungle PNG V258");
  const owners = catalogue.entries.filter(entry => entry.id === SOURCE.modelId);
  assert.ok(owners.length === 1 && owners[0].binding?.kind === "weapon" && owners[0].binding.id === SOURCE.weaponId &&
    owners[0].defaultAssetId === SOURCE.assetId && owners[0].visuals?.some(view =>
      view.assetId === SOURCE.assetId && view.role === "main"),
    "The export muzzle belongs to its exact Jungle model and weapon");
  const muzzle = calibration.barrel.muzzle;
  assert.ok(["x", "y"].every((key, index) => Number.isFinite(muzzle[key]) &&
    Number.isFinite(asset[index === 0 ? "width" : "height"]) && muzzle[key] >= 0 &&
    muzzle[key] < asset[index === 0 ? "width" : "height"]), "Invalid export muzzle bounds V258");
  assert.ok(asset.muzzle == null || isDeepStrictEqual(asset.muzzle, muzzle), "Conflicting historical export muzzle V258");
  return { ...catalogue, assets: catalogue.assets.map(record => record === asset
    ? { ...record, muzzle: { ...muzzle } } : record) };
}
