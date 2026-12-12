/** V266 full maintenance through the actual Garage and native save APIs.
 * Run after the production sources are frozen; each attempt is retained. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, readFileSync } from 'node:fs';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { dirname, extname, resolve, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const out = resolve(root, 'production/freeroam-continuation-v266/utility');
const attempt = resolve(out, 'attempts', new Date().toISOString().replaceAll(':', '-') + '-browser');
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-utility-maintenance-v266-')), script = resolve(temporary, 'ui.js');
const sources = {}, assets = new Map(), errors = [], checks = [], captures = [], observations = [];
const sourcePlugin = { name: 'source-fingerprints', setup(builder) {
  builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|mjs|json|css)$/ }, args => {
    const bytes = readFileSync(args.path), extension = extname(args.path).slice(1), path = relative(root, args.path), digest = hash(bytes);
    assert.ok(sources[path] === undefined || sources[path] === digest, 'source changed between seed and UI builds: ' + path);
    sources[path] = digest;
    return { contents: bytes.toString(), loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension === 'mjs' ? 'js' : extension };
  });
} };
let browser, server, page, context;
const delay = ms => new Promise(done => setTimeout(done, ms));
async function advance(milliseconds) {
  for (let left = milliseconds; left > 0; left -= 64) {
    await page.clock.runFor(Math.min(64, left));
    await page.evaluate(() => { const canvas = document.querySelector('canvas');
      return canvas?.getContext('2d')?.getImageData(0, 0, 1, 1).data[3] ?? null; });
  }
}
async function until(predicate, description) {
  for (let i = 0; i < 120; i++) {
    await advance(64); if (await predicate()) return; await delay(35);
  }
  throw new Error('Timed out: ' + description);
}
const inspect = () => page.evaluate(() => window.utilityMaintenanceUiV266.read());
const raw = () => page.evaluate(() => window.utilityMaintenanceUiV266.raw());
const setFault = value => page.evaluate(value => window.utilityMaintenanceUiV266.fault(value), value);
async function chooseForge() {
  await page.locator('[data-mobility-model="mobile_forge"]').click({ force: true }); await advance(32);
  await until(async () => await page.locator('[data-utility-availability-v265="mobile_forge"]').count() === 1, 'Forge card');
}
async function open() {
  await chooseForge();
  await page.locator('[data-open-utility-availability-v265="mobile_forge"]').click({ force: true }); await advance(32);
  await until(async () => await page.locator('[data-utility-crew-ready-v263="true"]').count() === 1, 'real Forge and both workers');
}
async function selectComplete(chassis = 'clan_hoverbike:primary') {
  await page.getByLabel('Véhicule à entretenir').selectOption(chassis);
  await page.getByLabel('Opération de forge').selectOption('maintenance-v266'); await advance(32);
}
async function confirm(double = false) {
  await page.evaluate(double => { const button = document.querySelector('[data-utility-confirm-v263]');
    button.click(); if (double) button.click(); }, double); await advance(128);
}
async function close() { await page.getByRole('button', { name: 'Revenir au comptoir', exact: true }).click({ force: true }); await advance(32); }
async function capture(name) {
  const path = resolve(attempt, name + '.jpg');
  await page.locator('[data-utility-workshop-v263]').screenshot({ path, type: 'jpeg', quality: 83 });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
}
function assertComplete(before, after, serial, cost) {
  const row = serial ? after.save.mobilityV1.chassisV21.entries.find(row => row.chassisIdV21 === serial) : after.save.mobilityV1.owned[0];
  const prior = serial ? before.save.mobilityV1.chassisV21.entries.find(row => row.chassisIdV21 === serial) : before.save.mobilityV1.owned[0];
  assert.deepEqual(row, { ...prior, condition: 100, energy: 100 });
  assert.equal(after.save.profile.clanMarks, before.save.profile.clanMarks - cost);
  assert.equal(after.save.mobilityV1.spentMarks, before.save.mobilityV1.spentMarks + cost);
  assert.equal(after.save.mobilityV1.revision, before.save.mobilityV1.revision + 1);
  assert.equal(after.save.mobilityV1.repairCount, before.save.mobilityV1.repairCount + Number(prior.condition < 100));
  if (serial) assert.deepEqual(after.save.mobilityV1.owned, before.save.mobilityV1.owned);
  assert.deepEqual(after.save.inventory, before.save.inventory); assert.deepEqual(after.save.trophies, before.save.trophies);
  assert.equal(after.save.mobilityV1.owned.some(row => ['mobile_forge', 'grand_trophy_hauler'].includes(row.id)), false);
}
async function seedCampaign() {
  const file = resolve(temporary, 'seed.cjs');
  await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export {defaultSave} from './app/game/save';
export {createMobilityLedger,actMobility} from './app/game/systems/mobility/ledger';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
` }, bundle: true, platform: 'node', format: 'cjs', minify: true, outfile: file, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.(); const require = createRequire(import.meta.url), m = require(file), owner = '2026-12-11T07:00:00.000Z';
  const save = m.defaultSave(owner); save.prologue = null; save.profile.rankId = 'blooded'; save.profile.acquiredRankIdV166 = 'blooded';
  save.profile.honor = 300; save.profile.clanMarks = 10000; save.mobilityV1 = m.createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  for (const type of ['buy', 'buy-chassis-v21']) {
    const result = m.actMobility(save, { type, modelId: 'clan_hoverbike', expectedCost: 420,
      ownerCreatedAt: owner, expectedRevision: save.mobilityV1.revision }); assert.ok(result.accepted, result.message);
    save.mobilityV1 = result.state; save.profile.clanMarks = result.clanMarks;
  }
  for (const row of [save.mobilityV1.owned[0], save.mobilityV1.chassisV21.entries[0]]) {
    row.condition = 62; row.energy = 27; row.distance = 514.75;
    row.upgrades.cooling = 1; row.liveryV20 = { body: '#212121', trim: '#aabbcc', signal: '#224466' };
  }
  const baseline = m.CP.createTraversalBaselineV236(save, { modelId: 'clan_hoverbike', isMount: false }); assert.ok(baseline);
  const checkpoint = m.CP.newTraversalCheckpointV236(baseline, 'qa-maintenance-v266-run', 'qa-maintenance-v266-lease', owner);
  assert.ok(m.CP.validTraversalCheckpointV236(checkpoint));
  const insufficient = structuredClone(save); insufficient.profile.clanMarks = 96;
  const rechargeOnly = structuredClone(save); rechargeOnly.mobilityV1.owned[0].condition = 100;
  const seed = JSON.parse(JSON.stringify({ save, checkpoint, insufficient, rechargeOnly }));
  const cached = require.cache[file]; if (cached?.parent) cached.parent.children = cached.parent.children.filter(child => child !== cached);
  delete require.cache[file]; return seed;
}
async function newPage(savedStorage, scenario = '') {
  await browser?.close();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/yautja-v266-browser/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=384'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 1,
    ...(savedStorage ? { storageState: savedStorage } : {}) });
  page = await context.newPage(); page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-utility-maintenance-v266/' + (scenario ? '?scenario=' + scenario : ''));
  await until(async () => await page.locator('[data-utility-entry-v263]').count() === 1, 'actual Garage');
}
try {
  const runnerBytes = await readFile(fileURLToPath(import.meta.url));
  await writeFile(resolve(attempt, 'runner.mjs'), runnerBytes);
  const seed = await seedCampaign(); await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n'); global.gc?.();
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/utility-maintenance-v266.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: script, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.();
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'), path = url.pathname;
    if (path === '/qa-utility-maintenance-v266/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>V266 Forge maintenance</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0}button{cursor:pointer}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json');
      const scenario = url.searchParams.get('scenario');
      res.end(JSON.stringify({ save: scenario === 'insufficient' ? seed.insufficient : scenario === 'recharge-only' ? seed.rechargeOnly : seed.save,
        checkpoint: seed.checkpoint })); return; }
    if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));

  await newPage(); const entry = await inspect(); await chooseForge();
  assert.match(await page.locator('[data-utility-availability-v265]').textContent(), /remise en état complète/i);
  assert.match(await page.locator('[data-utility-future-v265]').textContent(), /n’est pas encore accessible/);
  assert.deepEqual(await inspect(), entry);
  checks.push('real-card-exposes-complete-maintenance-without-granting-the-Forge');

  await open(); await selectComplete('clan_hoverbike:chassis-v21-0001');
  const before = await inspect(), detail = await page.locator('[data-utility-maintenance-quote-v266]').textContent();
  assert.match(detail, /Réparation du châssis : 67 marques/); assert.match(detail, /Recharge de la réserve : 30 marques/);
  assert.match(await page.locator('[data-utility-current-quote-v263]').textContent(), /97 marques/);
  await capture('01-detailed-quote-secondary-chassis');
  await confirm(true); const paid = await inspect(); assertComplete(before, paid, 'chassis-v21-0001', 97);
  assert.equal(paid.calls.length, 1); assert.equal(paid.calls[0].accepted, true);
  assert.equal(paid.appliedPrimaryWrites, before.appliedPrimaryWrites + 1);
  assert.equal(await page.locator('[data-utility-maintenance-quote-v266]').textContent(), detail);
  assert.match(await page.locator('[data-utility-paid-receipt-v263]').textContent(), /97 marques/);
  await capture('02-confirmed-complete-service');
  observations.push({ id: 'secondary-payment', cost: 97, before: before.save.mobilityV1,
    after: paid.save.mobilityV1, primaryWrites: paid.appliedPrimaryWrites - before.appliedPrimaryWrites });
  checks.push('detailed-native-prices-one-debit-one-revision-on-selected-secondary-with-double-click');

  await page.evaluate(() => window.utilityMaintenanceUiV266.suspend(true)); await advance(128);
  const paused = await page.locator('progress').getAttribute('value'); await advance(600);
  assert.equal(await page.locator('progress').getAttribute('value'), paused);
  assert.equal(await page.locator('[data-utility-maintenance-quote-v266]').textContent(), detail);
  assert.deepEqual(await inspect(), paid);
  await page.evaluate(() => window.utilityMaintenanceUiV266.suspend(false)); await advance(32);
  await close(); await open(); assert.deepEqual(await inspect(), paid); await close();
  const stored = JSON.parse(await raw()); assert.deepEqual(stored.mobilityV1, paid.save.mobilityV1);
  const storageState = await context.storageState(); await newPage(storageState); const fresh = await inspect();
  assert.deepEqual(fresh.save.mobilityV1, paid.save.mobilityV1); assert.equal(fresh.save.profile.clanMarks, paid.save.profile.clanMarks);
  assert.equal(fresh.calls.length, 0); assert.equal(fresh.appliedPrimaryWrites, 0);
  await open(); await selectComplete('clan_hoverbike:chassis-v21-0001');
  assert.equal(await page.locator('[data-utility-confirm-v263]').isDisabled(), true);
  assert.match(await page.locator('[data-utility-workshop-v263]').textContent(), /déjà au maximum/);
  checks.push('accepted-detail-freezes-in-pause-and-paid-result-survives-close-and-fresh-browser');

  await newPage(); await open(); await selectComplete();
  const failedBefore = await inspect(), oldBytes = await raw(); await setFault('before-primary'); await confirm();
  const rejected = await inspect(); assert.deepEqual(rejected.save, failedBefore.save); assert.equal(await raw(), oldBytes);
  assert.equal(rejected.calls.at(-1).accepted, false); assert.equal(rejected.appliedPrimaryWrites, failedBefore.appliedPrimaryWrites);
  assert.match(await page.locator('[data-utility-confirm-v263]').textContent(), /Réessayer ce devis exact/);
  await capture('03-retry-exact-quote-after-storage-failure');
  await setFault(''); await confirm(true); const retried = await inspect(); assertComplete(failedBefore, retried, null, 97);
  assert.equal(retried.calls.length, 2); assert.deepEqual(retried.calls[0].command, retried.calls[1].command);
  assert.equal(retried.appliedPrimaryWrites, failedBefore.appliedPrimaryWrites + 1);
  checks.push('primary-write-failure-keeps-resources-and-retries-the-exact-quote-once');

  await newPage(); await open(); await selectComplete(); const uncertainBefore = await inspect();
  await setFault('after-primary'); await confirm(); const uncertain = await inspect();
  assert.deepEqual(uncertain.save, uncertainBefore.save); assert.equal(uncertain.calls[0].accepted, false);
  const writtenBytes = await raw(), actualWritten = JSON.parse(writtenBytes);
  assertComplete(uncertainBefore, { save: actualWritten }, null, 97);
  assert.equal(uncertain.appliedPrimaryWrites, uncertainBefore.appliedPrimaryWrites + 1);
  await setFault(''); await confirm(); const reconciled = await inspect(); assertComplete(uncertainBefore, reconciled, null, 97);
  assert.equal(await raw(), writtenBytes); assert.equal(reconciled.appliedPrimaryWrites, uncertain.appliedPrimaryWrites);
  assert.deepEqual(reconciled.calls[0].command, reconciled.calls[1].command); assert.equal(reconciled.calls[1].accepted, true);
  checks.push('uncertain-native-write-reconciles-both-resources-and-fee-without-another-write');

  await newPage(); await open(); await selectComplete(); const staleBefore = await inspect();
  const external = await page.evaluate(() => window.utilityMaintenanceUiV266.externalRecharge());
  const newerBytes = await raw(); await confirm(); const stale = await inspect();
  assert.deepEqual(stale.save, staleBefore.save); assert.equal(stale.calls[0].accepted, false);
  assert.equal(stale.calls[0].message, 'save-conflict'); assert.equal(await raw(), newerBytes);
  const newerStorage = await context.storageState(); await newPage(newerStorage); await open(); await selectComplete();
  const refreshed = await inspect(); assert.deepEqual(refreshed.save.mobilityV1, external.mobilityV1);
  assert.match(await page.locator('[data-utility-maintenance-quote-v266]').textContent(), /0 marques · réserve pleine/);
  assert.match(await page.locator('[data-utility-current-quote-v263]').textContent(), /67 marques/);
  await capture('04-reloaded-newer-campaign-remaining-repair');
  checks.push('newer-stored-campaign-wins-over-stale-panel-and-reload-requotes-only-missing-work');

  await newPage(); await open(); await selectComplete(); const checkpointBefore = await inspect();
  await page.evaluate(() => window.utilityMaintenanceUiV266.checkpoint(true, false));
  const checkpointBytes = await page.evaluate(() => window.utilityMaintenanceUiV266.checkpointBytes());
  await confirm(); assert.deepEqual(await inspect(), checkpointBefore, 'The late checkpoint must stop the command before the writer');
  assert.equal(await page.evaluate(() => window.utilityMaintenanceUiV266.checkpointBytes()), checkpointBytes);
  assert.match(await page.locator('[data-utility-message-v263]').textContent(), /fin de la sortie/);
  await page.evaluate(() => window.utilityMaintenanceUiV266.checkpoint(false)); await advance(32); await confirm();
  const afterCheckpoint = await inspect(); assertComplete(checkpointBefore, afterCheckpoint, null, 97);
  assert.equal(afterCheckpoint.calls.length, 1);
  checks.push('checkpoint-arriving-after-panel-render-refuses-before-writing-and-exact-retry-remains-possible');

  await newPage(undefined, 'insufficient'); await open(); await selectComplete(); const poor = await inspect(), poorBytes = await raw();
  assert.equal(await page.locator('[data-utility-confirm-v263]').isDisabled(), true);
  assert.match(await page.locator('[data-utility-workshop-v263]').textContent(), /marques insuffisantes/);
  assert.equal(poor.calls.length, 0); assert.equal(await raw(), poorBytes);
  checks.push('insufficient-credit-shows-refusal-and-never-writes-or-starts-paid-work');

  await newPage(undefined, 'recharge-only'); await open(); await selectComplete(); const rechargeBefore = await inspect();
  assert.match(await page.locator('[data-utility-maintenance-quote-v266]').textContent(), /0 marques · déjà en état/);
  assert.match(await page.locator('[data-utility-current-quote-v263]').textContent(), /30 marques/);
  await confirm(); const rechargePaid = await inspect(); assertComplete(rechargeBefore, rechargePaid, null, 30);
  assert.equal(rechargePaid.save.mobilityV1.repairCount, rechargeBefore.save.mobilityV1.repairCount);
  assert.equal(rechargePaid.calls.length, 1);
  checks.push('already-repaired-chassis-pays-recharge-only-without-incrementing-repair-count');

  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(readFileSync(resolve(root, path))), expected, 'source changed during recipe: ' + path);
  assert.deepEqual(errors, []); assert.deepEqual([...assets].filter(([, entry]) => entry.status !== 200), []);
  const receipt = { version: 266, status: 'PASS', runnerSha256: hash(runnerBytes),
    command: 'CHROMIUM_PATH=/tmp/yautja-v266-browser/chromium node --max-old-space-size=640 --expose-gc scripts/qa-utility-maintenance-v266.mjs',
    actualComponents: ['MobilityGarage', 'UtilityAvailabilityV265', 'UtilityCrewWorkshopV263'],
    nativeTransactions: ['actMobility', 'writeSaveWithStatus', 'loadSaveWithStatus', 'reconcileSaveWrite'],
    checks, captures, observations, sources, assets: Object.fromEntries(assets), errors,
    limits: ['Real Garage in a controlled campaign, not the entire GameClient screen tree',
      'Native persistence and reconciliation APIs composed by the fixture; no full GameClient lifecycle certification',
      'Pre-existing damage and circulation permission are explicit test fixtures; vehicle purchases use native commands',
      'No Forge or Hauler acquisition, mobile service, trophy transfer or new art is introduced',
      'Existing crew gestures and machine images keep their V263/V261 artistic status'] };
  await writeFile(resolve(attempt, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  await writeFile(resolve(out, 'browser.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ status: receipt.status, checks: checks.length, captures: captures.length, receipt: relative(root, resolve(out, 'browser.json')) }));
} catch (error) {
  const failure = { status: 'FAIL', error: String(error?.stack ?? error), checks, captures, errors, sources, assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify(failure, null, 2) + '\n'); console.error(error); process.exitCode = 1;
} finally { await browser?.close(); server?.close(); stop(); await rm(temporary, { recursive: true, force: true }); }
