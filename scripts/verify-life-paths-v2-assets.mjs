import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';

// Read the actual runtime catalogues. No parallel list of expected filenames can
// pass while the game points at a missing or different portrait/background.
const root = fileURLToPath(new URL('../', import.meta.url));
const publicRoot = path.join(root, 'public');
const reportFile = path.resolve(root, process.env.LIFE_PATHS_V2_ASSET_REPORT ?? 'work/life-paths-v2/asset-verification/report.json');
const sourceFiles = ['app/game/systems/apprenticeRosterV2.ts', 'app/game/systems/birthClansV2.ts'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const within = (base, file) => {
  const relative = path.relative(base, file);
  return relative !== '' && !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`);
};
const report = { schemaVersion: 1, status: 'FAIL', checkedAt: new Date().toISOString(),
  scope: 'Runtime catalogue paths, file containment, full image decoding, dimensions and distinct source/pixel hashes. Visual fidelity is reviewed separately.',
  expected: { portraits: 20, backgrounds: 6 }, sources: [], assets: [], errors: [] };

try {
  const compiled = await build({
    stdin: { contents: `export { APPRENTICE_ROSTER_V2 } from './${sourceFiles[0]}';
      export { BIRTH_CLANS_V2 } from './${sourceFiles[1]}';`, resolveDir: root, loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'node24', logLevel: 'silent',
  });
  const { APPRENTICE_ROSTER_V2: apprentices, BIRTH_CLANS_V2: clans } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
  assert.equal(apprentices.length, 20, 'The runtime roster must reference exactly twenty portraits');
  assert.equal(clans.length, 6, 'The runtime birth clans must reference exactly six backgrounds');
  assert.equal(new Set(apprentices.map(entry => entry.id)).size, 20, 'Apprentice identities must be unique');
  assert.equal(new Set(clans.map(entry => entry.id)).size, 6, 'Birth clan identities must be unique');
  for (const file of sourceFiles) report.sources.push({ path: file, sha256: sha256(await fs.readFile(path.join(root, file))) });
  const publicReal = await fs.realpath(publicRoot);
  assert.ok(within(root, publicReal), 'The public directory must remain inside this repository');
  const references = [
    ...apprentices.map(entry => ({ kind: 'portrait', id: entry.id, src: entry.portrait })),
    ...clans.map(entry => ({ kind: 'background', id: entry.id, src: entry.imageSrc })),
  ];
  const paths = new Set(), hashes = new Map(), pixelHashes = new Map();
  for (const reference of references) {
    const record = { ...reference, status: 'FAIL' };
    report.assets.push(record);
    try {
      assert.equal(typeof reference.src, 'string', 'Asset path must be a string');
      assert.match(reference.src, /^\/game\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g)$/, 'Only local public raster asset URLs are allowed');
      assert.equal(path.posix.normalize(reference.src), reference.src, 'Asset URL cannot contain traversal or redundant segments');
      assert.ok(!reference.src.split('/').some(part => part === '.' || part === '..'), 'Asset URL cannot escape public');
      assert.ok(!paths.has(reference.src), `The same asset URL is assigned twice: ${reference.src}`);
      paths.add(reference.src);
      const file = path.resolve(publicRoot, `.${reference.src}`);
      assert.ok(within(publicRoot, file), 'Resolved asset path must stay in public');
      const realFile = await fs.realpath(file);
      assert.ok(within(publicReal, realFile), 'Asset symlinks must stay in public');
      const stat = await fs.stat(realFile);
      assert.ok(stat.isFile() && stat.size > 0 && stat.size <= 10 * 1024 * 1024, 'Asset must be a nonempty image of at most 10 MiB');
      const bytes = await fs.readFile(realFile);
      const metadata = await sharp(bytes, { failOn: 'error', limitInputPixels: 16_777_216 }).metadata();
      const { width, height } = metadata;
      assert.ok(['webp', 'png', 'jpeg'].includes(metadata.format), 'Asset must decode as a supported raster format');
      assert.equal(metadata.pages ?? 1, 1, 'Portraits and scenery are single-frame images');
      assert.ok(Number.isInteger(width) && Number.isInteger(height) && width <= 4096 && height <= 4096, 'Dimensions must be positive integers within 4096 px');
      if (reference.kind === 'portrait') {
        assert.ok(width >= 256 && height >= 256 && width / height >= 0.6 && width / height <= 1.6, 'Portraits must be at least 256 × 256 with a readable portrait/square ratio');
      } else {
        assert.ok(width >= 640 && height >= 360 && width / height >= 1.2 && width / height <= 3.2, 'Scenery must be at least 640 × 360 with a landscape ratio');
      }
      // metadata() alone accepts some truncated payloads. Decode every pixel,
      // then also reject a duplicated picture saved with different compression.
      const decoded = await sharp(bytes, { failOn: 'error', limitInputPixels: 16_777_216 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      assert.equal(decoded.info.width, width); assert.equal(decoded.info.height, height);
      const hash = sha256(bytes);
      const pixelHash = sha256(Buffer.concat([Buffer.from(`${width}x${height}:${decoded.info.channels}:`), decoded.data]));
      assert.ok(!hashes.has(hash), `Duplicate asset bytes: ${hashes.get(hash)}`);
      assert.ok(!pixelHashes.has(pixelHash), `Duplicate decoded artwork: ${pixelHashes.get(pixelHash)}`);
      hashes.set(hash, reference.src); pixelHashes.set(pixelHash, reference.src);
      Object.assign(record, { status: 'PASS', width, height, format: metadata.format, bytes: bytes.length, sha256: hash, pixelSha256: pixelHash });
    } catch (error) {
      record.error = error instanceof Error ? error.message : String(error);
      report.errors.push(`${reference.kind} ${reference.id}: ${record.error}`);
    }
  }
  report.verified = { portraits: report.assets.filter(entry => entry.kind === 'portrait' && entry.status === 'PASS').length,
    backgrounds: report.assets.filter(entry => entry.kind === 'background' && entry.status === 'PASS').length };
  if (report.errors.length === 0) report.status = 'PASS';
} catch (error) {
  report.errors.push(error instanceof Error ? error.message : String(error));
}
await fs.mkdir(path.dirname(reportFile), { recursive: true });
await fs.writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ status: report.status, expected: report.expected, verified: report.verified ?? null,
  report: path.relative(root, reportFile), errors: report.errors }, null, 2));
if (report.status !== 'PASS') process.exitCode = 1;
