import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

/** Crops are runtime frames; the separately registered source library exposes
 * the original sheets for inspection without inventing additional animation. */
export async function assertClanWarPublishedInventory20261208(version, runtimePaths, auditSources) {
  const root = `public/game/clan-war/v${version}`;
  const manifest = JSON.parse(await fs.readFile('app/game/data/rtsV239V241SourceRecovery20261205.json', 'utf8'));
  const originals = manifest.assets.filter(asset => asset.installedSourcePath?.startsWith(root + '/sources/'));
  assert.equal(originals.length, auditSources.length);
  assert.deepEqual(new Set(originals.map(asset => asset.sourcePath)), new Set(auditSources.map(source => source.file)));
  const expected = new Set(runtimePaths);
  for (const source of originals) {
    const audit = auditSources.find(record => record.file === source.sourcePath);
    assert.equal(source.kind, 'reference'); assert.equal(source.runtimeUse, 'source-library-review');
    assert.equal(source.humanArtValidated, false); assert.equal(source.canonCertified, false);
    assert.equal(source.src, '/' + source.installedSourcePath.slice('public/'.length));
    assert.equal(source.sha256, audit.sha256);
    const bytes = await fs.readFile(source.installedSourcePath);
    assert.equal(bytes.length, source.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), audit.sha256);
    assert.deepEqual(bytes, await fs.readFile(source.sourcePath));
    assert.equal(expected.has(source.installedSourcePath), false, 'A source sheet is not an independent runtime frame');
    expected.add(source.installedSourcePath);
  }
  const actual = (await fs.readdir(root, {recursive: true})).filter(file => file.endsWith('.png'));
  assert.deepEqual(new Set(actual.map(file => path.join(root, file))), expected, 'Every PNG must be a registered crop or an exact published source');
}
