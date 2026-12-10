import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

if (process.argv.length !== 2) throw new Error('Usage: node scripts/audit-clan-war-console-art-20261202.mjs');
const root = process.cwd();
const readJson = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const source = await readJson('app/game/data/clanWarConsoleArt.json');
assert.equal(source.schema, 'yautja.clan-war-console-art.v1');
assert.equal(source.policy.newBinaryFiles, 0);
const expectedIds = ['council-room', 'council-table', 'archive-terminal', 'berth-console', 'armory-rack', 'medical-bed'];
assert.deepEqual(source.entries.map(entry => entry.id), expectedIds);
const manifests = new Map();
const entries = [];
for (const entry of source.entries) {
  assert.equal(entry.path, 'public' + entry.src, entry.id);
  assert.match(entry.path, /^public\/game\/clan-ship\/(?:props|interiors)\/[a-z-]+-v1\.webp$/);
  assert.equal(entry.humanArtValidation, false);
  assert.match(entry.gitBlob, /^[a-f0-9]{40}$/);
  assert.match(entry.sha256, /^[a-f0-9]{64}$/);
  if (!manifests.has(entry.sourceManifest)) manifests.set(entry.sourceManifest, await readJson(entry.sourceManifest));
  const manifest = manifests.get(entry.sourceManifest);
  const origin = Array.isArray(manifest.assets)
    ? manifest.assets.find(asset => asset.id === entry.sourceId) : manifest.assets[entry.sourceId];
  assert.ok(origin, entry.id + ': missing native source identity');
  assert.equal(entry.src, origin.src ?? origin.url);
  assert.equal(entry.originalSource, origin.originalFile ?? origin.sourceFile);
  assert.equal(entry.width, origin.width ?? origin.sourceWidth);
  assert.equal(entry.height, origin.height ?? origin.sourceHeight);
  assert.equal(entry.bytes, origin.bytes);
  assert.equal(entry.sha256, origin.sha256);
  assert.equal(entry.alpha, origin.alpha);
  const bounds = origin.alphaBounds;
  assert.deepEqual(entry.visibleBounds, bounds
    ? [bounds.x, bounds.y, bounds.width, bounds.height] : [0, 0, entry.width, entry.height]);
  assert.deepEqual(entry.pivot, [origin.pivot.x, origin.pivot.y]);
  const bytes = await fs.readFile(path.join(root, entry.path));
  assert.equal(bytes.length, entry.bytes, entry.id + ': changed native byte count');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const gitBlob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(sha256, entry.sha256, entry.id + ': changed native SHA256');
  assert.equal(gitBlob, entry.gitBlob, entry.id + ': changed native Git blob');
  const metadata = await sharp(bytes).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.width, entry.width);
  assert.equal(metadata.height, entry.height);
  assert.equal(metadata.hasAlpha, entry.alpha);
  let alpha = null;
  if (entry.alpha) {
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 4);
    let left = info.width, top = info.height, right = -1, bottom = -1, visible = 0, transparent = 0, edgeVisible = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const opacity = data[(y * info.width + x) * info.channels + 3];
      if (opacity === 0) transparent++;
      if (opacity > entry.alphaThreshold) {
        visible++;
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
        if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) edgeVisible++;
      }
    }
    assert.ok(visible > 0 && transparent > 0, entry.id + ': empty or opaque silhouette');
    assert.equal(edgeVisible, 0, entry.id + ': silhouette touches the image edge');
    const measuredBounds = [left, top, right - left + 1, bottom - top + 1];
    assert.deepEqual(measuredBounds, entry.visibleBounds, entry.id + ': native alpha bounds differ');
    alpha = { threshold: entry.alphaThreshold, visiblePixels: visible, transparentPixels: transparent, edgeVisiblePixels: edgeVisible, bounds: measuredBounds };
  }
  entries.push({ id: entry.id, path: entry.path, bytes: bytes.length, gitBlob, sha256, width: metadata.width, height: metadata.height, alpha });
}
console.log(JSON.stringify({
  schema: 'yautja.clan-war-console-art-check.v1',
  status: 'PASS',
  sourceBaseCommit: source.baseCommit,
  assetCount: entries.length,
  totalNativeBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
  newBinaryFiles: 0,
  nativeBytesUnchanged: true,
  humanArtApprovalRecorded: false,
  canonicalOneToOneCertified: false,
  scope: 'Native binary identity, source role, dimensions, alpha and source-manifest consistency only. In-menu layout and interaction require separate browser evidence.',
  entries,
}, null, 2));
