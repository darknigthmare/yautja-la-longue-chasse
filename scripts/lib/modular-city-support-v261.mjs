import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const CITY_SUPPORT_V261 = Object.freeze({
  id: "city-neca-short-mount-study-v261",
  recordsPath: "production/freeroam-continuation-v261/city-support/integration-records.json",
  recordsSha256: "b5ada53e4f6c3e913601353d3274e1bd1fb3f2ef25889a03ab655ef4a907e614",
  extractionPath: "production/freeroam-continuation-v261/city-support/native-extraction.json",
  extractionSha256: "dbf0220c1f31b137ea429e0c4c21bb879b2fcb25ff6ba20978b8718632ae5baa",
  boundsAlphaMinimum: 24,
});

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

/** This later study is composed beside the dated 63-kit extraction. Neither
 * receipt is rewritten and no missing surfaces or new mechanics are inferred. */
export function composeCitySupportV261(recordsBytes, extractionBytes) {
  assert.equal(sha256(recordsBytes), CITY_SUPPORT_V261.recordsSha256, "Changed City integration receipt V261");
  assert.equal(sha256(extractionBytes), CITY_SUPPORT_V261.extractionSha256, "Changed City native extraction receipt V261");
  const { asset, entry, kit } = JSON.parse(recordsBytes);
  const extraction = JSON.parse(extractionBytes);
  assert.deepEqual(extraction.master, asset, "City receipts identify the same native master");
  assert.deepEqual(extraction.kit, kit, "City receipts identify the same three native pieces");
  assert.equal(extraction.version, 261);
  assert.equal(extraction.operation, "native-rectangle-extraction-no-resampling-no-alpha-change");
  assert.equal(asset.id, CITY_SUPPORT_V261.id);
  assert.equal(entry.id, asset.id);
  assert.equal(kit.id, asset.id);
  assert.equal(kit.modelId, entry.id);
  assert.equal(kit.visualId, asset.id);
  assert.deepEqual(entry.binding, { kind: "weapon", id: "plasma-caster" });
  assert.equal(kit.sourceScale, 1);
  assert.equal(kit.parts.length, 3);
  assert.ok(kit.parts.every(part => part.joint.type === "fixed"));
  return { asset: { ...asset, boundsAlphaMinimum: CITY_SUPPORT_V261.boundsAlphaMinimum }, entry, kit,
    alphaHistogram: extraction.alphaHistogram };
}

export function includeCitySupportCatalogueV261(historical, city) {
  assert.equal(historical.schemaVersion, 1);
  for (const [kind, records] of [["asset", historical.assets], ["entry", historical.entries]]) {
    assert.ok(Array.isArray(records), "Missing historical " + kind + " records");
    assert.equal(new Set(records.map(record => record.id)).size, records.length, "Duplicate historical " + kind);
    assert.ok(!records.some(record => record.id === CITY_SUPPORT_V261.id), "City must remain outside the historical " + kind + " snapshot");
  }
  return { ...historical, assets: [...historical.assets, city.asset], entries: [...historical.entries, city.entry] };
}

export function includeCitySupportKitsV261(historical, city) {
  assert.ok(Array.isArray(historical), "Missing historical modular kits");
  assert.equal(new Set(historical.map(kit => kit.id)).size, historical.length, "Duplicate historical modular kit");
  assert.ok(!historical.some(kit => kit.id === CITY_SUPPORT_V261.id), "City must remain outside the historical kit snapshot");
  return [...historical, city.kit];
}

/** Read the real source PNGs. Every byte, dimension, RGBA rectangle and authored
 * alpha threshold is checked before either generator or exporter accepts City. */
export async function readCitySupportV261(root, sharp) {
  const city = composeCitySupportV261(await readFile(resolve(root, CITY_SUPPORT_V261.recordsPath)),
    await readFile(resolve(root, CITY_SUPPORT_V261.extractionPath)));
  const native = async record => {
    const bytes = await readFile(resolve(root, "public" + record.src));
    assert.equal(bytes.length, record.bytes, "City native byte count: " + record.id);
    assert.equal(sha256(bytes), record.sha256, "City native SHA256: " + record.id);
    const decoded = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(decoded.info.channels, 4);
    return decoded;
  };
  const master = await native(city.asset), { width, height } = master.info;
  assert.equal(width, city.asset.width);
  assert.equal(height, city.asset.height);
  const histogram = Array(256).fill(0);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const alpha = master.data[(y * width + x) * 4 + 3];
    histogram[alpha]++;
    if (alpha >= CITY_SUPPORT_V261.boundsAlphaMinimum) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  assert.deepEqual(histogram, city.alphaHistogram, "City alpha distribution remains native");
  assert.deepEqual(city.asset.bounds, { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 },
    "City bounds use the authored alpha >= 24 silhouette");
  const rows = new Uint8Array(height);
  for (const part of city.kit.parts) {
    const decoded = await native(part), rect = part.sourceRect;
    assert.equal(rect.x, 0);
    assert.equal(rect.width, width);
    assert.equal(decoded.info.width, rect.width);
    assert.equal(decoded.info.height, rect.height);
    let visiblePixels = 0;
    for (let y = 0; y < rect.height; y++) {
      const sourceY = rect.y + y;
      assert.ok(sourceY >= 0 && sourceY < height && rows[sourceY] === 0, "City pieces cover each native row once");
      rows[sourceY]++;
      assert.equal(Buffer.compare(decoded.data.subarray(y * width * 4, (y + 1) * width * 4),
        master.data.subarray(sourceY * width * 4, (sourceY + 1) * width * 4)), 0,
      "City piece retains every native RGBA pixel: " + part.id);
      for (let x = 0; x < width; x++) if (decoded.data[(y * width + x) * 4 + 3]) visiblePixels++;
    }
    assert.equal(visiblePixels, part.visiblePixels, "City piece visible pixel count: " + part.id);
  }
  assert.ok(rows.every(count => count === 1), "City pieces reconstruct the complete master without gaps");
  return { ...city, nativeVerification: { status: "PASS_EXACT_NATIVE_REASSEMBLY", masterSha256: city.asset.sha256,
    parts: city.kit.parts.map(({ id, sha256, bytes }) => ({ id, sha256, bytes })),
    boundsAlphaMinimum: CITY_SUPPORT_V261.boundsAlphaMinimum, maxAlphaError: 0, maxVisibleChannelError: 0 } };
}
