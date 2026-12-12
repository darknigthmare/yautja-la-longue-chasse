/** Exact current-head inputs for the bounded PR329 browser and domain checks. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { materializeExactGitInputs } from './lib/exact-runtime-materialization-20261209.mjs';
const root = process.cwd(), sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const output = process.env.YAUTJA_SKINNER_CLINICAL_QA_OUTPUT;
assert.ok(output, 'An explicit evidence output directory is required.');
const definitions = [
  ['app/game/data/spidermanSkinnerVariantsV1.json', 'parts'],
  ['app/game/data/spidermanSkinnerArsenalV1.json', 'assets'],
  ['app/game/data/comicsSkinnerSceneArtV1.json', 'assets'],
];
const files = [], immutable = new Map();
for (const [file, collection] of definitions) {
  const working = await readFile(file);
  const exact = execFileSync('git', ['show', `${sourceCommit}:${file}`], { maxBuffer: 8 * 1024 * 1024 });
  assert.ok(working.equals(exact), 'Asset declarations must equal the source HEAD: ' + file);
  files.push(file);
  for (const asset of JSON.parse(exact)[collection]) {
    assert.ok(typeof asset.src === 'string' && asset.src.startsWith('/assets/'));
    const entry = 'public' + asset.src; files.push(entry);
    if (asset.bytes && asset.sha256) {
      const previous = immutable.get(entry), pin = { bytes: asset.bytes, sha256: asset.sha256 };
      if (previous) assert.deepEqual(previous, pin, 'Conflicting exact artwork pins: ' + entry);
      immutable.set(entry, pin);
    }
  }
}
const report = await materializeExactGitInputs({ root, sourceCommit, files, immutable,
  scope: 'Exact declared PR329 atlas, arsenal and scene sources. This is not a runtime admission or a human art approval.' });
await mkdir(output, { recursive: true });
await writeFile(path.join(output, 'source-materialization.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ sourceCommit, files: report.files, bytes: report.bytes, immutablePins: immutable.size, admitted: false }));
