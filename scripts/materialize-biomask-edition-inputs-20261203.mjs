#!/usr/bin/env node
/** Exact sparse inputs for the existing biomask edition views; no art admission. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BIOMASK_EDITION_REGISTRIES_V216 = Object.freeze([
  'app/game/data/biomaskEditions.json',
  'app/game/data/biomaskEditionsArchives.json',
  'public/game/customisation/biomasks/archives.json',
]);
const proofFiles = Object.freeze([
  'production/biomasks-editions/calques-portes.json',
  'production/biomasks-editions/calques-archives.json',
  'production/biomasks-editions/archives-115.json',
]);
const maxImages = 2_000, maxBytes = 2 * 1024 * 1024 * 1024;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function imageFile(value) {
  assert.equal(typeof value, 'string', 'A declared biomask image must be a URL path.');
  assert.match(value, /^\/game\/(?:customisation\/biomasks|biomasks-[a-z0-9-]+)\/[A-Za-z0-9._/-]+\.(?:png|webp|jpg)$/);
  assert.ok(value.split('/').slice(1).every(part => part && part !== '.' && part !== '..'), value);
  return 'public' + value;
}

/** Collect the exact named files, preserving aliases without expanding directories. */
export function collectBiomaskEditionImageFilesV216(editions, archivedEditions, archives) {
  for (const list of [editions, archivedEditions, archives]) assert.ok(Array.isArray(list) && list.length > 0);
  const files = new Set();
  for (const item of [...editions, ...archivedEditions]) {
    assert.ok(record(item) && Array.isArray(item.views) && item.views.length > 0, 'Edition views are required.');
    for (const view of item.views) {
      assert.ok(record(view), 'A named view must be a record.');
      files.add(imageFile(view.file));
    }
    if (item.rig !== undefined) files.add(imageFile(item.rig));
  }
  for (const model of archives) {
    assert.ok(record(model) && Array.isArray(model.editions) && model.editions.length > 0, 'Archive editions are required.');
    for (const edition of model.editions) {
      assert.ok(record(edition), 'An archive edition must be a record.');
      files.add(imageFile(edition.file));
    }
  }
  assert.ok(files.size > 0 && files.size <= maxImages, 'Biomask image selection exceeds its explicit file budget.');
  return [...files].sort();
}

export async function materializeBiomaskEditionInputsV216(repositoryRoot, expectedCommit) {
  const root = await fs.realpath(repositoryRoot);
  const git = (args, options = {}) => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, ...options,
  });
  const commit = git(['rev-parse', 'HEAD']).trim();
  assert.match(commit, /^[a-f0-9]{40}$/);
  if (expectedCommit !== undefined) assert.equal(commit, expectedCommit, 'Input recipe must identify the actual HEAD.');
  assert.equal(git(['config', '--bool', '--default', 'false', '--get', 'core.sparseCheckoutCone']).trim(), 'false');

  const sourceLists = [];
  for (const file of BIOMASK_EDITION_REGISTRIES_V216) sourceLists.push(JSON.parse(await fs.readFile(path.join(root, file), 'utf8')));
  const images = collectBiomaskEditionImageFilesV216(...sourceLists);
  const selected = [...BIOMASK_EDITION_REGISTRIES_V216, ...proofFiles, ...images].sort();
  const rawTree = git(['--literal-pathspecs', 'ls-tree', '-r', '-z', commit, '--', ...selected]);
  const tree = new Map(rawTree.split('\0').filter(Boolean).map(line => {
    const at = line.indexOf('\t');
    const [mode, type, gitBlob] = line.slice(0, at).split(' ');
    return [line.slice(at + 1), { mode, type, gitBlob }];
  }));
  assert.equal(tree.size, selected.length, 'Every declared view and registry must exist as an exact HEAD file.');
  for (const file of selected) {
    const entry = tree.get(file);
    assert.ok(entry && entry.type === 'blob' && ['100644', '100755'].includes(entry.mode), 'Missing regular HEAD input: ' + file);
    assert.match(entry.gitBlob, /^[a-f0-9]{40}$/);
  }
  const sizes = git(['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], {
    input: selected.map(file => tree.get(file).gitBlob).join('\n') + '\n',
  }).trim().split('\n');
  assert.equal(sizes.length, selected.length);
  let total = 0;
  for (const [index, row] of sizes.entries()) {
    const match = /^([a-f0-9]{40}) blob ([0-9]+)$/.exec(row);
    assert.ok(match, 'Every selected input must have a readable Git blob.');
    const entry = tree.get(selected[index]);
    assert.equal(match[1], entry.gitBlob);
    entry.bytes = Number(match[2]);
    assert.ok(Number.isSafeInteger(entry.bytes) && entry.bytes > 0);
    total += entry.bytes;
  }
  assert.ok(total <= maxBytes, 'Selected biomask edition inputs exceed 2 GiB.');

  git(['sparse-checkout', 'add', '--stdin'], { input: selected.map(file => '/' + file).join('\n') + '\n' });
  const entries = [];
  for (const file of selected) {
    const absolute = path.join(root, file), info = await fs.lstat(absolute);
    assert.ok(info.isFile() && !info.isSymbolicLink(), file);
    assert.equal(await fs.realpath(absolute), absolute, 'A selected input must not traverse symlinks: ' + file);
    const bytes = await fs.readFile(absolute), expected = tree.get(file);
    const gitBlob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(bytes.length, expected.bytes, file + ' native byte count');
    assert.equal(gitBlob, expected.gitBlob, file + ' exact HEAD blob');
    entries.push({ path: file, mode: expected.mode, bytes: bytes.length, gitBlob,
      sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  git(['diff', '--exit-code', 'HEAD', '--', ...selected]);
  const receipt = {
    schema: 'yautja.biomask-edition-inputs.v1', sourceCommit: commit,
    sourceAppTree: git(['rev-parse', 'HEAD:app']).trim(),
    sourceRegistries: [...BIOMASK_EDITION_REGISTRIES_V216], proofFiles: [...proofFiles], files: entries.length,
    imageFiles: images.length, historicalImageFiles: images.filter(file => !file.startsWith('public/game/customisation/')).length,
    bytes: total, entries, substituteAssets: false, pixelsModified: false,
    humanArtValidated: false, canonCertified: false,
    scope: 'Exact declared edition views, rigs and archive images from current HEAD. Literal sparse file selection with Git mode, size and digest checks; no complete asset subtree, image generation, pixel/identity admission or historical repinning.',
  };
  const output = path.join(root, 'outputs/qa-biomask-edition-inputs-20261203');
  await fs.mkdir(output, { recursive: true });
  await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify(receipt, null, 2) + '\n');
  return receipt;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 2, 'This input recipe accepts no path or generation options.');
  const result = await materializeBiomaskEditionInputsV216(
    fileURLToPath(new URL('../', import.meta.url)), process.env.ASSET_RACCORDS_SOURCE_COMMIT,
  );
  console.log(JSON.stringify({ sourceCommit: result.sourceCommit, imageFiles: result.imageFiles,
    historicalImageFiles: result.historicalImageFiles, files: result.files, bytes: result.bytes,
    exactGitInputs: true, artApproval: false }));
}
