import assert from "node:assert/strict";
import test from "node:test";
import { validateCatalogueCoverage } from "../scripts/audit-yautja-color-coverage.mjs";

function fixture() {
  const sourceRect = { x: 16, y: 0, width: 16, height: 32, imageWidth: 32, imageHeight: 32 };
  const variant = { id: "new-owner" }, part = { id: "new-piece", variantId: variant.id, src: "/new.png", sourceRect };
  const asset = { id: "new-blade", src: "/blade.png", sha256: "b".repeat(64), width: 32, height: 32, sourceRect };
  const entry = { id: "new-weapon" };
  const api = { USER_HUNTER_VARIANTS: [variant], USER_HUNTER_ACCESSORY_COLLECTIONS: [], USER_HUNTER_PARTS: [part],
    PRODUCED_ARSENAL: [entry], PRODUCED_ARSENAL_ASSETS: [asset],
    HUNTER_COLOR_PALETTES: [{ id: "user-new-owner" }, { id: "arsenal-new-weapon" }] };
  const inputs = {
    userSources: [{ schemaVersion: 1, variants: [], parts: [], accessoryCollections: [] },
      { schemaVersion: 1, variants: [variant], parts: [part], accessoryCollections: [] }],
    arsenalSources: [{ schemaVersion: 1, entries: [], assets: [] },
      { schemaVersion: 1, entries: [entry], assets: [asset] }],
    sourceManifest: { assets: [{ src: part.src, sha256: "a".repeat(64), width: 32, height: 32 }] },
    ownerProofs: [{ paletteId: "user-new-owner", path: part.src, sourceRect, sha256: "a".repeat(64) }],
    arsenalProofs: [{ assetId: asset.id, path: asset.src, sourceRect, sha256: asset.sha256 }],
  };
  return { api, inputs };
}

test("the sidecar is included as an active owner and arsenal authority with exact windows", () => {
  const { api, inputs } = fixture();
  const before = structuredClone({ api, inputs });
  validateCatalogueCoverage(api, inputs);
  assert.deepEqual({ api, inputs }, before);
});

test("counts cannot hide omitted runtime identities, duplicate authorities or missing palettes", () => {
  for (const edit of [
    ({ api }) => { api.USER_HUNTER_VARIANTS = []; },
    ({ inputs }) => { inputs.userSources[0].variants.push({ id: "new-owner" }); },
    ({ inputs }) => { inputs.arsenalSources[0].assets.push({ id: "new-blade" }); },
    ({ api }) => { api.HUNTER_COLOR_PALETTES = [{ id: "user-new-owner" }]; },
    ({ api }) => { api.USER_HUNTER_PARTS = [{ ...api.USER_HUNTER_PARTS[0], sourceRect: undefined }]; },
    ({ api }) => { api.PRODUCED_ARSENAL_ASSETS = [{ ...api.PRODUCED_ARSENAL_ASSETS[0], src: "/other.png" }]; },
  ]) {
    const f = fixture();
    edit(f);
    assert.throws(() => validateCatalogueCoverage(f.api, f.inputs));
  }
});

test("whole-image or neighbouring-window receipts cannot attest a cropped modular part", () => {
  for (const edit of [
    proof => { delete proof.sourceRect; },
    proof => { proof.sourceRect = { ...proof.sourceRect, x: 0 }; },
    proof => { proof.sha256 = "c".repeat(64); },
  ]) {
    const f = fixture();
    edit(f.inputs.ownerProofs[0]);
    assert.throws(() => validateCatalogueCoverage(f.api, f.inputs));
  }
});

test("a contradictory second owner receipt or an uncropped arsenal receipt is rejected", () => {
  const f = fixture();
  f.inputs.ownerProofs.push({ ...f.inputs.ownerProofs[0], sha256: "d".repeat(64) });
  assert.throws(() => validateCatalogueCoverage(f.api, f.inputs), /Conflicting owner/);
  const g = fixture();
  delete g.inputs.arsenalProofs[0].sourceRect;
  assert.throws(() => validateCatalogueCoverage(g.api, g.inputs), /Wrong arsenal window/);
});

test("matching but invalid or out-of-image crop receipts are still rejected", () => {
  for (const field of ["parts", "assets"]) for (const edit of [
    rect => { rect.x = -1; },
    rect => { rect.width = 17; },
    rect => { rect.x = .5; },
    rect => { rect.height = true; },
    rect => { rect.imageHeight = 31; },
  ]) {
    const f = fixture();
    const source = field === "parts" ? f.inputs.userSources[1].parts[0] : f.inputs.arsenalSources[1].assets[0];
    edit(source.sourceRect);
    assert.throws(() => validateCatalogueCoverage(f.api, f.inputs), /sourceRect/);
  }
});
