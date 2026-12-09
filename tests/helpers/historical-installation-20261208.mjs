import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const gitBlob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');

/** Verify the public replay contract against the actual npm-ci installation.
 * The replay links to a private, content-verified cache; current modules are
 * never accepted, including when the current lock happens to be identical. */
export async function assertHistoricalInstallation20261208(context, result) {
  const installation = result.historicalDependencyInstallation;
  assert(installation, 'Historical replay must expose its real installation evidence');
  assert.equal(installation.currentModulesReused, false);
  const [pkg, lock] = await Promise.all(['package.json', 'package-lock.json'].map(file => fs.readFile(path.join(context.root, file))));
  assert.equal(installation.packageBlob, gitBlob(pkg));
  assert.equal(installation.lockBlob, gitBlob(lock));
  assert.equal(installation.key, sha256(Buffer.from([
    installation.packageBlob, installation.lockBlob, process.version, process.platform, process.arch,
  ].join('\0'))));

  const link = path.join(context.root, 'node_modules');
  assert.equal((await fs.lstat(link)).isSymbolicLink(), true);
  const modules = await fs.realpath(link), root = path.dirname(modules);
  assert.equal((await fs.lstat(modules)).isDirectory(), true);
  assert.equal((await fs.lstat(modules)).isSymbolicLink(), false);
  assert.notEqual(modules, await fs.realpath('node_modules'), 'Current dependencies cannot certify historical sources');
  assert.notEqual(root, await fs.realpath(context.root));
  assert.deepEqual(await fs.readFile(path.join(root, 'package.json')), pkg);
  assert.deepEqual(await fs.readFile(path.join(root, 'package-lock.json')), lock);

  const receiptBytes = await fs.readFile(path.join(installation.evidence, 'receipt.json'));
  assert.deepEqual(await fs.readFile(path.join(root, 'installation.json')), receiptBytes);
  const receipt = JSON.parse(receiptBytes);
  assert.equal(receipt.schema, 'yautja.historical-locked-dependencies.v1');
  assert.equal(receipt.status, 'PASS'); assert.equal(receipt.exitCode, 0); assert.equal(receipt.signal, null);
  assert.equal(receipt.key, installation.key);
  assert.equal(receipt.packageBlob, installation.packageBlob); assert.equal(receipt.lockBlob, installation.lockBlob);
  assert.equal(receipt.sourcePackageSha256, sha256(pkg)); assert.equal(receipt.sourceLockSha256, sha256(lock));
  assert.equal(receipt.nodeVersion, process.version); assert.equal(receipt.platform, process.platform); assert.equal(receipt.arch, process.arch);
  assert.deepEqual(receipt.command, [process.platform === 'win32' ? 'npm.cmd' : 'npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev']);
  for (const stream of ['stdout', 'stderr']) {
    assert.equal(receipt[stream], 'npm-ci.' + stream + '.log');
    assert.equal(sha256(await fs.readFile(path.join(installation.evidence, receipt[stream]))), receipt[stream + 'Sha256']);
  }
  const manifest = JSON.parse(pkg), frozen = JSON.parse(lock);
  const direct = new Set([...Object.keys(manifest.dependencies ?? {}), ...Object.keys(manifest.devDependencies ?? {})]);
  for (const name of direct) {
    const installed = JSON.parse(await fs.readFile(path.join(modules, name, 'package.json')));
    assert.equal(installed.version, frozen.packages['node_modules/' + name].version, name + ' must match the frozen lock');
  }
  assert(receipt.installedPackageManifests >= direct.size);
}
