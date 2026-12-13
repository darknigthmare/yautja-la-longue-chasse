#!/usr/bin/env node
/** Decode the selected native head states without editing any image. This is a
 * source-readiness receipt, not a visual fitting or fidelity certificate. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const execute = promisify(execFile);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const gitBlob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const git = async args => (await execute('git', args, {
  cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }, encoding: 'buffer',
  timeout: 30000, maxBuffer: 64 * 1024 * 1024,
})).stdout;
const local = input => {
  const file = path.relative(root, path.resolve(root, input)).split(path.sep).join('/');
  assert.ok(file && !file.startsWith('../') && !path.isAbsolute(file), 'Path outside the repository: ' + input);
  return file;
};
const record = (file, bytes) => ({ path: file, bytes: bytes.length, sha256: sha(bytes), gitBlob: gitBlob(bytes) });
async function regularBytes(file) {
  const absolute = path.join(root, local(file));
  const stat = await fs.lstat(absolute);
  assert.ok(stat.isFile() && !stat.isSymbolicLink(), 'Expected a regular source: ' + file);
  assert.equal(await fs.realpath(absolute), absolute, 'Source path contains a symlink: ' + file);
  return fs.readFile(absolute);
}
async function sourceBytes(file, tree) {
  try { return await regularBytes(file); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    assert.ok(tree.has(file), 'Head source absent from both checkout and Git tree: ' + file);
    // Missing sparse files are read from their original blob. No network fetch,
    // temporary placeholder, or fallback anatomy is allowed by this audit.
    return git(['cat-file', 'blob', tree.get(file)]);
  }
}
async function measure(file, tree) {
  const bytes = await sourceBytes(file, tree);
  const metadata = await sharp(bytes).metadata();
  assert.ok(metadata.hasAlpha, 'Head has no alpha channel: ' + file);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  let visiblePixels = 0, substantialPixels = 0, borderAlphaMax = 0;
  let left = info.width, top = info.height, right = -1, bottom = -1;
  const silhouette = Buffer.alloc(info.width * info.height);
  const visibleRgba = Buffer.from(data);
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const index = y * info.width + x, alpha = data[index * 4 + 3];
    if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1)
      borderAlphaMax = Math.max(borderAlphaMax, alpha);
    if (alpha > 0) {
      visiblePixels++; left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    } else visibleRgba.fill(0, index * 4, index * 4 + 4);
    if (alpha > 16) { silhouette[index] = 1; substantialPixels++; }
  }
  assert.ok(visiblePixels && substantialPixels, 'Head source is empty: ' + file);
  assert.ok(visiblePixels < info.width * info.height, 'Head source is fully opaque: ' + file);
  return {
    ...record(file, bytes), width: info.width, height: info.height,
    visiblePixels, substantialPixels, transparentFraction: 1 - visiblePixels / (info.width * info.height),
    bounds: { left, top, right, bottom }, borderAlphaMax,
    alphaMargin: { left, top, right: info.width - 1 - right, bottom: info.height - 1 - bottom },
    // Fully transparent RGB is irrelevant to visible identity, so it is zeroed
    // only in this analytical hash buffer; original files remain untouched.
    visibleRgbaSha256: sha(visibleRgba), silhouetteAlpha16Sha256: sha(silhouette),
  };
}

function parseArgs(args) {
  if (args.length === 1 && args[0] === '--help') return { help: true };
  if (!args.length) return { mode: 'stdout' };
  assert.equal(args.length, 2, 'Use --write <new-directory> or --check <existing-directory>.');
  assert.ok(['--write', '--check'].includes(args[0]), 'Unknown option: ' + args[0]);
  const directory = local(args[1]);
  assert.match(directory, /^production\/biomask-fit-v1\/head-readiness-[a-zA-Z0-9._-]+$/);
  return { mode: args[0].slice(2), directory };
}

async function collect(sourceAnchor) {
  const tree = new Map((await git(['ls-tree', '-r', '-z', 'HEAD'])).toString().split('\0').filter(Boolean)
    .map(row => { const [meta, file] = row.split('\t'); return [file, meta.split(' ')[2]]; }));
  const bundled = await build({
    stdin: { resolveDir: root, loader: 'ts', contents: `
      export { HUNTER_HEAD_ART_V62, HUNTER_HEAD_FAMILY_V62 } from './app/game/hunterHeadArtV62.ts';
      export { hunterBodyPartPath, hunterBodyPartPlacement } from './app/game/hunterVisuals.ts';
      export { default as sockets } from './app/game/data/biomaskSocket.json';
    ` }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
    metafile: true, logLevel: 'silent',
  });
  const runtime = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
  const inputs = [...new Set(Object.keys(bundled.metafile.inputs).filter(file => file !== '<stdin>')
    .map(file => local(file.replace(/ with \{[^}]*\}$/, '')))
    .concat(['package-lock.json', 'scripts/audit-hunter-head-readiness-v1.mjs']))].sort();
  const sources = await Promise.all(inputs.map(async file => record(file, await regularBytes(file))));
  const cases = [], paths = new Set();
  for (const [morph, family] of Object.entries(runtime.HUNTER_HEAD_FAMILY_V62)) {
    for (const style of ['reference', 'legacy-clan']) {
      const bare = runtime.hunterBodyPartPath(morph, 'head', style, null);
      const closed = runtime.hunterBodyPartPath(morph, 'head', style, 'jungle');
      const open = runtime.hunterBodyPartPath(morph, 'head', style, 'feral');
      assert.equal(open, bare, 'The open visor must preserve the uncovered head: ' + morph + '/' + style);
      assert.notEqual(closed, bare, 'Closed and uncovered head require different states: ' + morph + '/' + style);
      for (const value of [bare, closed]) {
        assert.match(value, /^\/(?:game|assets)\/[a-zA-Z0-9_./-]+\.(?:png|webp)$/);
        paths.add(local('public' + value));
      }
      const [x, y, scaleX, scaleY = scaleX] = (style === 'reference' ? runtime.sockets.reference : runtime.sockets.clan)[morph];
      const placement = runtime.hunterBodyPartPlacement(morph, 'head', style) ?? { x: 0, y: 0, width: 256, height: 384 };
      assert.ok([x, y, scaleX, scaleY, ...Object.values(placement)].every(Number.isFinite));
      assert.ok(scaleX > 0 && scaleY > 0 && placement.width > 0 && placement.height > 0);
      cases.push({ morph, style, family: style === 'reference' ? family : morph,
        bare: 'public' + bare, closed: 'public' + closed, open: 'public' + open,
        placement, eyeSocket: { x, y, scaleX, scaleY } });
    }
  }
  const assets = [];
  // Decode sequentially to bound memory while other game work is running.
  for (const file of [...paths].sort()) assets.push(await measure(file, tree));
  const byPath = new Map(assets.map(row => [row.path, row]));
  for (const item of cases) {
    const bare = byPath.get(item.bare), closed = byPath.get(item.closed), p = item.placement;
    const projectedBounds = asset => ({
      left: p.x + asset.bounds.left / asset.width * p.width,
      top: p.y + asset.bounds.top / asset.height * p.height,
      right: p.x + (asset.bounds.right + 1) / asset.width * p.width,
      bottom: p.y + (asset.bounds.bottom + 1) / asset.height * p.height,
    });
    item.boundsInRig = { bare: projectedBounds(bare), closed: projectedBounds(closed) };
    item.distinctVisibleStates = bare.width !== closed.width || bare.height !== closed.height ||
      bare.visibleRgbaSha256 !== closed.visibleRgbaSha256;
    assert.ok(item.distinctVisibleStates, 'Closed head is only a renamed bare image: ' + item.morph + '/' + item.style);
    const bounds = item.boundsInRig.bare;
    item.eyeSocketInsideBareBounds = item.eyeSocket.x >= bounds.left && item.eyeSocket.x <= bounds.right &&
      item.eyeSocket.y >= bounds.top && item.eyeSocket.y <= bounds.bottom;
  }
  for (const source of sources) assert.equal(sha(await regularBytes(source.path)), source.sha256,
    'Source changed during audit: ' + source.path);
  const distinctBare = style => new Set(cases.filter(row => row.style === style).map(row => {
    const asset = byPath.get(row.bare);
    return asset.width + 'x' + asset.height + ':' + asset.visibleRgbaSha256;
  })).size;
  return {
    schemaVersion: 1, sourceAnchor, purpose: 'native-head-source-readiness',
    qualification: 'technical-source-checks-only; artistic-fidelity-and-animation-not-certified',
    sources, assets, cases,
    summary: {
      bodyMorphs: Object.keys(runtime.HUNTER_HEAD_FAMILY_V62).length, headStylePairs: cases.length,
      uniqueHeadFiles: assets.length,
      distinctVisibleBareHeads: { reference: distinctBare('reference'), legacyClan: distinctBare('legacy-clan') },
      sharedReferenceMorphs: cases.filter(row => row.style === 'reference' && row.morph !== row.family)
        .map(row => ({ morph: row.morph, family: row.family })),
      assetsTouchingSourceBorder: assets.filter(row => row.borderAlphaMax > 16).map(row => row.path),
      pairsWithEyeSocketOutsideBareBounds: cases.filter(row => !row.eyeSocketInsideBareBounds)
        .map(row => ({ morph: row.morph, style: row.style })),
      decodedNonemptyTransparentSources: assets.length,
    },
    limitations: [
      'Unique files, visible pixel hashes and silhouettes are different measurements; none proves a new canonical anatomy.',
      'Eye sockets are registration data. Being inside an alpha bounding box does not prove they coincide with the drawn eyes.',
      'This audit does not render animations, inspect armor contacts, or approve human artistic fidelity.',
      'A missing shared-head notice is not an approval of all other anatomy or hidden source surfaces.',
    ],
    passed: true,
  };
}

const options = parseArgs(process.argv.slice(2));
if (options.help) console.log('node scripts/audit-hunter-head-readiness-v1.mjs [--write|--check production/biomask-fit-v1/head-readiness-<run>]');
else {
  let previous;
  if (options.mode === 'check') previous = JSON.parse(await regularBytes(options.directory + '/report.json'));
  const sourceAnchor = previous?.sourceAnchor ?? (await git(['rev-parse', 'HEAD'])).toString().trim();
  assert.match(sourceAnchor, /^[a-f0-9]{40}$/);
  const report = await collect(sourceAnchor);
  if (options.mode === 'write') {
    await fs.mkdir(path.join(root, options.directory));
    await fs.writeFile(path.join(root, options.directory, 'report.json'), json(report), { flag: 'wx' });
  } else if (options.mode === 'check') assert.deepEqual(report, previous, 'Head sources or their integration changed since this receipt.');
  console.log(json({ mode: options.mode, ...(options.directory ? { directory: options.directory } : {}), ...report.summary, passed: true }));
}
