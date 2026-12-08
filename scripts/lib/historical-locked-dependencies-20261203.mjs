/** Real private npm-ci installations for immutable historical package/lock pairs.
 * The cache is process-local and never trusts a pre-existing directory or receipt. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assertNoExternalGitPathOverrides, historicalGitEnvironment, historicalGitFailure} from './historical-git.mjs';

const hash = (algorithm, bytes) => createHash(algorithm).update(bytes).digest('hex');
const blob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const token = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const INSTALLATIONS = new Map();
const NPM_ARGS = Object.freeze(['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev']);
const DEFAULT_EVIDENCE = fileURLToPath(new URL('../../outputs/qa-historical-locked-dependencies-20261203/', import.meta.url));

async function regular(file) {
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink(), 'Historical dependency input must be a regular file: ' + file);
  assert.equal(await fs.realpath(file), path.resolve(file), 'Historical dependency input traverses a symlink');
  return fs.readFile(file);
}
async function directory(file) {
  const stat = await fs.lstat(file);
  assert(stat.isDirectory() && !stat.isSymbolicLink(), 'Historical dependency directory must be private and regular');
  assert.equal(await fs.realpath(file), path.resolve(file), 'Historical dependency directory traverses a symlink');
}
async function safeMkdir(file) {
  const absolute = path.resolve(file), missing = [];
  let current = absolute;
  for (;;) {
    const stat = await fs.lstat(current).catch(error => error.code === 'ENOENT' ? null : Promise.reject(error));
    if (stat) {await directory(current); break;}
    missing.push(current); const parent = path.dirname(current); assert.notEqual(parent, current); current = parent;
  }
  for (const item of missing.reverse()) {
    await fs.mkdir(item).catch(error => {if (error.code !== 'EEXIST') throw error;});
    await directory(item);
  }
}
function redact(text) {
  for (const name of ['GH_TOKEN', 'GITHUB_TOKEN', 'NPM_TOKEN', 'NODE_AUTH_TOKEN']) {
    const value = process.env[name];
    if (value) text = text.split(value).join('[REDACTED]');
  }
  return text.replace(/(https?:\/\/)[^\s/@]+(?::[^\s/@]*)?@/gi, '$1[REDACTED]@')
    .replace(/(authorization:\s*(?:basic|bearer)\s+)\S+/gi, '$1[REDACTED]');
}
async function fingerprint(file) {
  const raw = await regular(file);
  return {bytes: raw.length, sha256: hash('sha256', raw)};
}

/** A separate factory permits real, dependency-free npm-ci fixtures.
 * Its handles are not accepted by the fixed historical instance below. */
export function createHistoricalLockedDependencyInstaller20261203({
  packageBlob, lockBlob, sourceCommits, evidenceDirectory = DEFAULT_EVIDENCE, timeout = 300000,
}) {
  assert(token(packageBlob) && token(lockBlob));
  assert(Array.isArray(sourceCommits) && sourceCommits.length > 0 && sourceCommits.every(token));
  assert(Number.isSafeInteger(timeout) && timeout > 0 && timeout <= 600000);
  const allowed = new Set(sourceCommits), handles = new WeakMap();
  const installations = INSTALLATIONS;
  const key = hash('sha256', Buffer.from([packageBlob, lockBlob, process.version, process.platform, process.arch].join('\0')));
  async function source(sourceRoot, sourceCommit) {
    assertNoExternalGitPathOverrides();
    assert(allowed.has(sourceCommit), 'Unreviewed historical dependency source commit');
    sourceRoot = await fs.realpath(sourceRoot); await directory(sourceRoot);
    const files = await Promise.all(['package.json', 'package-lock.json'].map(name => regular(path.join(sourceRoot, name))));
    assert.equal(blob(files[0]), packageBlob, 'Historical dependency package bytes changed');
    assert.equal(blob(files[1]), lockBlob, 'Historical dependency lock bytes changed');
    let encoded;
    try {
      encoded = execFileSync('git', ['-C', sourceRoot, 'ls-tree', '-z', sourceCommit, '--', 'package.json', 'package-lock.json'],
        {env: historicalGitEnvironment(), encoding: 'utf8', timeout: 45000, maxBuffer: 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe']});
    } catch (error) {throw historicalGitFailure(error, {operation: 'ls-tree', label: 'Historical dependency source'});}
    const tree = new Map(encoded.split('\0').filter(Boolean).map(line => {
      const match = /^100644 blob ([a-f0-9]{40})\t(package(?:-lock)?\.json)$/.exec(line);
      assert(match, 'Historical dependencies require regular source Git objects');
      return [match[2], match[1]];
    }));
    assert.equal(tree.size, 2);
    assert.equal(tree.get('package.json'), packageBlob, 'Historical package differs from the source commit');
    assert.equal(tree.get('package-lock.json'), lockBlob, 'Historical lock differs from the source commit');
    return {root: sourceRoot, commit: sourceCommit, files};
  }
  async function installedFiles(state) {
    await directory(state.root); await directory(state.nodeModules);
    assert.equal(await fs.realpath(state.nodeModules), path.join(state.root, 'node_modules'));
    assert.equal(blob(await regular(path.join(state.root, 'package.json'))), packageBlob);
    assert.equal(blob(await regular(path.join(state.root, 'package-lock.json'))), lockBlob, 'Installed historical package lock changed');
    const lock = JSON.parse(await regular(path.join(state.root, 'package-lock.json')));
    const pkg = JSON.parse(await regular(path.join(state.root, 'package.json')));
    assert(lock.lockfileVersion >= 2 && lock.packages && typeof lock.packages === 'object', 'Historical npm-ci requires a package inventory');
    const result = {};
    for (const name of [...new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])].sort()) {
      assert(/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/i.test(name), 'Unsafe historical package name');
      const relative = 'node_modules/' + name + '/package.json';
      const raw = await regular(path.join(state.root, relative)), actual = JSON.parse(raw);
      const expected = lock.packages['node_modules/' + name];
      assert(expected && typeof expected.version === 'string', 'Direct dependency missing from historical lock: ' + name);
      assert.equal(actual.version, expected.version, 'Installed dependency differs from historical lock: ' + name);
      result[relative] = {bytes: raw.length, sha256: hash('sha256', raw)};
    }
    const hidden = path.join(state.nodeModules, '.package-lock.json');
    const hasHidden = await fs.lstat(hidden).catch(error => error.code === 'ENOENT' ? null : Promise.reject(error));
    if (hasHidden) result['node_modules/.package-lock.json'] = await fingerprint(hidden);
    else assert.equal(Object.keys(lock.packages).filter(name => name.startsWith('node_modules/')).length, 0,
      'Installed historical dependency lock is absent');
    return result;
  }
  async function verifyInstallation(state) {
    assertNoExternalGitPathOverrides();
    assert.equal(process.version, state.receipt.nodeVersion); assert.equal(process.platform, state.receipt.platform); assert.equal(process.arch, state.receipt.arch);
    assert((await regular(state.receiptPath)).equals(state.receiptBytes), 'Historical installation receipt changed');
    assert((await regular(path.join(state.evidence, 'receipt.json'))).equals(state.receiptBytes), 'Historical installation evidence changed');
    assert.equal(hash('sha256', await regular(path.join(state.evidence, 'npm-ci.stdout.log'))), state.receipt.stdoutSha256);
    assert.equal(hash('sha256', await regular(path.join(state.evidence, 'npm-ci.stderr.log'))), state.receipt.stderrSha256);
    assert.deepEqual(await installedFiles(state), state.installed, 'Installed historical dependency inventory changed');
    return {root: state.root, nodeModules: state.nodeModules, key, receipt: structuredClone(state.receipt), evidence: state.evidence};
  }
  async function install(origin) {
    assertNoExternalGitPathOverrides();
    const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-historical-dependencies-')));
    const output = path.join(path.resolve(evidenceDirectory), key, path.basename(root));
    const stdoutPath = path.join(root, 'npm-ci.stdout.log'), stderrPath = path.join(root, 'npm-ci.stderr.log');
    let stdout, stderr;
    try {
      await safeMkdir(output);
      await fs.writeFile(path.join(root, 'package.json'), origin.files[0], {mode: 0o444, flag: 'wx'});
      await fs.writeFile(path.join(root, 'package-lock.json'), origin.files[1], {mode: 0o444, flag: 'wx'});
      stdout = await fs.open(stdoutPath, 'wx', 0o600); stderr = await fs.open(stderrPath, 'wx', 0o600);
      const startedAt = new Date().toISOString();
      const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
      const env = {...historicalGitEnvironment(), ELECTRON_SKIP_BINARY_DOWNLOAD: '1'};
      delete env.NODE_TEST_CONTEXT;
      const run = spawnSync(command, NPM_ARGS, {cwd: root, env, timeout, stdio: ['ignore', stdout.fd, stderr.fd]});
      await stdout.close(); stdout = null; await stderr.close(); stderr = null;
      const outputText = redact(await fs.readFile(stdoutPath, 'utf8')), errorText = redact(await fs.readFile(stderrPath, 'utf8'));
      await fs.writeFile(path.join(output, 'npm-ci.stdout.log'), outputText);
      await fs.writeFile(path.join(output, 'npm-ci.stderr.log'), errorText);
      const receipt = {schema: 'yautja.historical-locked-dependencies.v1', status: run.status === 0 && !run.error && !run.signal ? 'PASS' : 'FAIL',
        sourceCommit: origin.commit, packageBlob, lockBlob, nodeVersion: process.version, platform: process.platform, arch: process.arch,
        key, command: [command, ...NPM_ARGS], startedAt, finishedAt: new Date().toISOString(), exitCode: run.status, signal: run.signal ?? null,
        sourcePackageSha256: hash('sha256', origin.files[0]), sourceLockSha256: hash('sha256', origin.files[1]),
        stdout: 'npm-ci.stdout.log', stderr: 'npm-ci.stderr.log',
        stdoutSha256: hash('sha256', Buffer.from(outputText)), stderrSha256: hash('sha256', Buffer.from(errorText)),
        scope: 'Actual private npm-ci installation only. No current gameplay, browser, artwork or certificate is qualified.'};
      const state = {root, nodeModules: path.join(root, 'node_modules'), evidence: output, receipt};
      let validationError;
      if (receipt.status === 'PASS') {
        try {
        // npm may omit the directory for an empty lock; only that exact empty fixture may create it here.
        const lock = JSON.parse(origin.files[1]);
        if (Object.keys(lock.packages ?? {}).filter(name => name.startsWith('node_modules/')).length === 0)
          await fs.mkdir(state.nodeModules, {recursive: true});
        state.installed = await installedFiles(state);
        receipt.installedPackageManifests = Object.keys(state.installed).length;
        } catch (error) { validationError = error; receipt.status = 'FAIL'; receipt.validationFailure = String(error.message); }
      }
      const receiptBytes = Buffer.from(JSON.stringify(receipt, null, 2) + '\n');
      await fs.writeFile(path.join(output, 'receipt.json'), receiptBytes);
      if (receipt.status !== 'PASS') {
        const failure = Error('Historical npm-ci failed (exit ' + (run.status ?? run.signal ?? run.error?.code ?? 'unavailable') + '); complete logs: ' + output);
        failure.stdout = outputText; failure.stderr = errorText; failure.receiptPath = path.join(output, 'receipt.json');
        if (validationError || run.error) failure.cause = validationError ?? run.error;
        throw failure;
      }
      state.receiptPath = path.join(root, 'installation.json'); state.receiptBytes = receiptBytes;
      await fs.writeFile(state.receiptPath, receiptBytes, {mode: 0o444, flag: 'wx'});
      await verifyInstallation(state);
      process.once('exit', () => rmSync(root, {recursive: true, force: true}));
      return state;
    } catch (error) {
      await stdout?.close(); await stderr?.close(); await fs.rm(root, {recursive: true, force: true}); throw error;
    }
  }
  async function prepare({sourceRoot, sourceCommit}) {
    const origin = await source(sourceRoot, sourceCommit);
    let pending = installations.get(key);
    if (!pending) {
      pending = install(origin); installations.set(key, pending);
      pending.catch(() => {if (installations.get(key) === pending) installations.delete(key);});
    }
    const state = await pending; await verifyInstallation(state);
    const handle = Object.freeze({root: state.root, nodeModules: state.nodeModules, key, sourceCommit});
    handles.set(handle, {state, origin});
    return handle;
  }
  async function verify(handle) {
    assertNoExternalGitPathOverrides();
    const value = handles.get(handle); assert(value, 'Unrecognized historical dependency installation');
    assert.equal(handle.root, value.state.root); assert.equal(handle.nodeModules, value.state.nodeModules); assert.equal(handle.key, key);
    assert.equal(handle.sourceCommit, value.origin.commit);
    await source(value.origin.root, value.origin.commit);
    return verifyInstallation(value.state);
  }
  async function recordCommand(handle, {args, stdout = '', stderr = '', exitCode, signal = null}) {
    assertNoExternalGitPathOverrides();
    const value = handles.get(handle); assert(value, 'Unrecognized historical dependency installation');
    assert(Array.isArray(args) && args.every(item => typeof item === 'string'));
    const state = value.state; await directory(state.evidence);
    state.commandCount = (state.commandCount ?? 0) + 1;
    const prefix = 'command-' + String(state.commandCount).padStart(3, '0');
    await fs.writeFile(path.join(state.evidence, prefix + '.stdout.log'), redact(String(stdout)), {flag: 'wx'});
    await fs.writeFile(path.join(state.evidence, prefix + '.stderr.log'), redact(String(stderr)), {flag: 'wx'});
    const receipt = {schema: 'yautja.historical-command-result.v1', sourceCommit: value.origin.commit,
      packageBlob, lockBlob, command: [process.execPath, ...args], exitCode, signal,
      stdout: prefix + '.stdout.log', stderr: prefix + '.stderr.log',
      scope: 'Captured command output only; the original assertions determine its historical outcome.'};
    await fs.writeFile(path.join(state.evidence, prefix + '.json'), JSON.stringify(receipt, null, 2) + '\n', {flag: 'wx'});
    return path.join(state.evidence, prefix + '.json');
  }
  return Object.freeze({prepare, verify, recordCommand});
}

const historical = createHistoricalLockedDependencyInstaller20261203({
  packageBlob: '9c43d7ff6dad8a8efa7fb06267a20cc9f766a90e', lockBlob: '6ea57ae12faa8b338ed3ada44ed32e0cd962f6d8',
  sourceCommits: ['bda14a95aa8c9e6cf37039e2d67ea1544a8e8de1', '719fe0d77e65be5349b76f507938309f56a67619'],
});
export const prepareHistoricalLockedDependencies20261203 = historical.prepare;
export const verifyHistoricalLockedDependencies20261203 = historical.verify;

export const recordHistoricalLockedDependencyCommand20261203 = historical.recordCommand;
