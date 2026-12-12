/** Actual MobilityGarage entry, native paid writer, local crew animation and
 * explicit empty-Hauler inspection. Keep browser work sequential and bounded. */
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
const out = resolve(root, 'production/freeroam-continuation-v263/utility-crews');
const quoteOnly = process.argv.includes('--quote-only');
const attempt = resolve(out, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-utility-ui-')), script = resolve(temporary, 'ui.js');
const sources = {}, assets = new Map(), errors = [], checks = [], captures = [], observations = [];
const sourcePlugin = { name: 'source-fingerprints', setup(builder) {
  builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|mjs|json|css)$/ }, args => {
    const bytes = readFileSync(args.path), extension = extname(args.path).slice(1); sources[relative(root, args.path)] = hash(bytes);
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
  for (let i = 0; i < 100; i++) {
    await advance(64); if (await predicate()) return; await delay(35);
  }
  throw new Error('Timed out: ' + description);
}
const inspect = () => page.evaluate(() => window.utilityWorkUiV263.read());
const stage = () => page.locator('[data-utility-work-stage-v263]').getAttribute('data-utility-work-stage-v263');
const progress = () => page.locator('progress').getAttribute('value');
async function open(id) {
  await page.locator(`[data-open-utility-v263="${id}"]`).click({ force: true }); await advance(32);
  await until(async () => await page.locator('[data-utility-crew-ready-v263="true"]').count() === 1, 'real crew ready ' + id);
}
async function close() { await page.getByRole('button', { name: 'Revenir au comptoir', exact: true }).click({ force: true }); await advance(32); }
async function complete() { await until(async () => await stage() === 'complete', 'work completed'); }
async function capture(name) {
  const path = resolve(attempt, name + '.jpg');
  await page.locator('[data-utility-workshop-v263]').screenshot({ path, type: 'jpeg', quality: 83 });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
}
async function seedCampaign() {
  const file = resolve(temporary, 'seed.cjs');
  await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export {defaultSave} from './app/game/save';
export {createMobilityLedger,actMobility} from './app/game/systems/mobility/ledger';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
` }, bundle: true, platform: 'node', format: 'cjs', minify: true, outfile: file, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.(); const require = createRequire(import.meta.url), m = require(file), owner = '2026-12-10T00:00:00.000Z';
  const save = m.defaultSave(owner); save.prologue = null; save.profile.rankId = 'blooded'; save.profile.acquiredRankIdV166 = 'blooded';
  save.profile.honor = 300; save.profile.clanMarks = 10000; save.mobilityV1 = m.createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  for (const type of ['buy', 'buy-chassis-v21']) {
    const result = m.actMobility(save, { type, modelId: 'clan_hoverbike', expectedCost: 420,
      ownerCreatedAt: owner, expectedRevision: save.mobilityV1.revision }); assert.ok(result.accepted, result.message);
    save.mobilityV1 = result.state; save.profile.clanMarks = result.clanMarks;
  }
  save.mobilityV1.owned[0].condition = 62; save.mobilityV1.owned[0].energy = 27;
  save.mobilityV1.chassisV21.entries[0].condition = 62; save.mobilityV1.chassisV21.entries[0].energy = 27;
  const baseline = m.CP.createTraversalBaselineV236(save, { modelId: 'clan_hoverbike', isMount: false }); assert.ok(baseline);
  const checkpoint = m.CP.newTraversalCheckpointV236(baseline, 'qa-utility-v263-run', 'qa-utility-v263-lease', owner);
  assert.ok(m.CP.validTraversalCheckpointV236(checkpoint));
  const seed = JSON.parse(JSON.stringify({ save, checkpoint }));
  const cached = require.cache[file]; if (cached?.parent) cached.parent.children = cached.parent.children.filter(child => child !== cached);
  delete require.cache[file]; return seed;
}
async function newPage(savedStorage) {
  await browser?.close();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=384'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 1050 }, deviceScaleFactor: 1,
    ...(savedStorage ? { storageState: savedStorage } : {}) });
  page = await context.newPage(); page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-utility-work-v263/');
  await until(async () => await page.locator('[data-utility-entry-v263]').count() === 1, 'actual Garage');
}
try {
  const seed = await seedCampaign(); await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n'); global.gc?.();
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/utility-work-v263.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: script, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.();
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/qa-utility-work-v263/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>V263 utility crews</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0}button{cursor:pointer}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed)); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  await newPage();
  if (quoteOnly) {
    await open('mobile_forge');
    await page.getByRole('checkbox', { name: 'Inspection des gestes sans équipement' }).check({ force: true }); await advance(64);
    await page.getByLabel('Opération de forge').selectOption('upgrade');
    await page.getByLabel('Module à installer').selectOption('cooling'); await advance(32);
    const before = await inspect();
    assert.match(await page.locator('[data-utility-current-quote-v263]').textContent(), /65 marques/);
    await page.evaluate(() => { const button = document.querySelector('[data-utility-confirm-v263]'); button.click(); button.click(); });
    await advance(1300);
    await page.evaluate(() => window.utilityWorkUiV263.suspend(true));
    // The product publishes progress every100ms; wait for its already-frozen
    // presentation state before comparing two later observations.
    await advance(160);
    const held = await progress();
    const pausedPixels = await page.locator('canvas').evaluate(canvas => canvas.toDataURL());
    assert.match(await page.locator('[data-utility-current-quote-v263]').textContent(), /Devis accepté.*65 marques/);
    assert.match(await page.locator('[data-utility-paid-receipt-v263]').textContent(), /Payé au comptoir : 65 marques/);
    await advance(800); assert.equal(await progress(), held);
    assert.equal(await page.locator('canvas').evaluate(canvas => canvas.toDataURL()), pausedPixels, 'The actual paid worker pose stays frozen throughout pause');
    const during = await inspect(); assert.equal(during.calls.length, 1); assert.equal(during.calls[0].accepted, true);
    assert.equal(during.save.profile.clanMarks, before.save.profile.clanMarks - 65);
    assert.equal(during.save.mobilityV1.owned[0].upgrades.cooling, 1);
    assert.doesNotMatch(await page.locator('[data-utility-workshop-v263] header').textContent(), /projet|originale/);
    await capture('05-forge-paid-quote-kept-during-pause');
    checks.push('accepted-65-mark-quote-and-paid-receipt-retained-during-paused-work');
    await page.evaluate(() => window.utilityWorkUiV263.suspend(false)); await advance(32); await complete();
    assert.match(await page.locator('[data-utility-current-quote-v263]').textContent(), /130 marques/);
    assert.match(await page.locator('[data-utility-paid-receipt-v263]').textContent(), /Payé au comptoir : 65 marques/);
    assert.match(await page.locator('[data-utility-confirm-v263]').textContent(), /130 marques/);
    const after = await inspect(); assert.equal(after.calls.length, 1); assert.equal(after.save.mobilityV1.owned[0].upgrades.cooling, 1);
    assert.equal(after.save.profile.clanMarks, before.save.profile.clanMarks - 65);
    assert.deepEqual((await page.evaluate(() => window.utilityWorkUiV263.persisted())).mobilityV1, after.save.mobilityV1);
    checks.push('one-native-payment-next-130-mark-quote-only-after-completion');
    await close(); assert.equal(await page.locator('[data-utility-entry-v263]').count(), 1);
    checks.push('in-world-community-subtitle-and-return-to-real-counter');
    observations.push({ before, during, after, pausedProgress: held, nextQuote: 130, confirmedPaidQuote: 65 });
  } else {
  // A checkpoint arriving after the Garage render is still checked at entry.
  await page.evaluate(() => window.utilityWorkUiV263.checkpoint(true, false));
  const checkpointBytes = await page.evaluate(() => window.utilityWorkUiV263.checkpointBytes());
  await page.locator('[data-open-utility-v263="mobile_forge"]').click({ force: true }); await advance(32);
  assert.equal(await page.locator('[data-utility-workshop-v263]').count(), 0);
  assert.equal(await page.evaluate(() => window.utilityWorkUiV263.checkpointBytes()), checkpointBytes);
  await page.evaluate(() => window.utilityWorkUiV263.checkpoint(false)); await advance(32);
  checks.push('fresh-checkpoint-refuses-Garage-entry-preserves-record');
  await open('mobile_forge');
  const before = await inspect(); assert.equal(before.calls.length, 0);
  await page.getByRole('checkbox', { name: 'Inspection des gestes sans équipement' }).check({ force: true }); await advance(64);
  await until(async () => await page.locator('[data-utility-crew-ready-v263="true"]').count() === 1, 'bare assembly');
  assert.deepEqual((await inspect()).save, before.save, 'Entering and inspecting cannot modify the campaign');
  await page.getByLabel('Véhicule à entretenir').selectOption('clan_hoverbike:chassis-v21-0001'); await advance(32);
  await page.evaluate(() => { const button = document.querySelector('[data-utility-confirm-v263]'); button.click(); button.click(); });
  await advance(750); let actual = await inspect();
  assert.equal(actual.calls.length, 1); assert.equal(actual.calls[0].accepted, true);
  assert.equal(actual.save.mobilityV1.chassisV21.entries[0].condition, 100); assert.equal(actual.save.mobilityV1.chassisV21.entries[0].energy, 27);
  assert.deepEqual(actual.save.mobilityV1.owned, before.save.mobilityV1.owned);
  assert.equal(actual.save.profile.clanMarks, before.save.profile.clanMarks - actual.calls[0].command.expectedCost);
  await page.evaluate(() => window.utilityWorkUiV263.suspend(true)); await advance(32);
  const held = await progress(); await advance(1000); assert.equal(await progress(), held);
  await capture('01-forge-bare-paid-paused');
  await page.evaluate(() => window.utilityWorkUiV263.suspend(false)); await advance(32); await complete();
  checks.push('native-repair-selected-secondary-chassis-single-click-pause');
  await page.getByLabel('Opération de forge').selectOption('recharge'); await advance(32);
  await page.locator('[data-utility-confirm-v263]').click({ force: true }); await complete();
  actual = await inspect(); assert.equal(actual.save.mobilityV1.chassisV21.entries[0].energy, 100);
  await page.getByLabel('Opération de forge').selectOption('upgrade'); await page.getByLabel('Module à installer').selectOption('cooling'); await advance(32);
  await page.locator('[data-utility-confirm-v263]').click({ force: true }); await advance(1700);
  await capture('02-forge-module-working'); await complete();
  actual = await inspect(); assert.equal(actual.calls.length, 3); assert.equal(actual.save.mobilityV1.chassisV21.entries[0].upgrades.cooling, 1);
  checks.push('native-recharge-and-single-module-paid');
  await close();
  const stored = await page.evaluate(() => window.utilityWorkUiV263.persisted()); assert.deepEqual(stored.mobilityV1, actual.save.mobilityV1);
  const storageState = await context.storageState(); await context.close(); await newPage(storageState);
  assert.deepEqual((await inspect()).save.mobilityV1, stored.mobilityV1); checks.push('real-serializer-and-Garage-remount');
  await open('mobile_forge');
  await page.evaluate(() => window.utilityWorkUiV263.writerMode('refuse'));
  await page.locator('[data-utility-confirm-v263]').click({ force: true }); await advance(32);
  const refused = await inspect(); assert.equal(refused.calls.length, 1); assert.equal(refused.calls[0].accepted, false); assert.equal(await stage(), 'idle');
  await page.evaluate(() => window.utilityWorkUiV263.writerMode('native'));
  await page.locator('[data-utility-confirm-v263]').click({ force: true }); await complete();
  actual = await inspect(); assert.deepEqual(actual.calls[0].command, actual.calls[1].command);
  assert.equal(actual.save.mobilityV1.owned[0].condition, 100); checks.push('refused-writer-exact-command-retry');
  await page.getByLabel('Opération de forge').selectOption('recharge'); await advance(32);
  await page.evaluate(() => window.utilityWorkUiV263.checkpoint(true, false));
  const beforeLateCheckpoint = await inspect();
  await page.locator('[data-utility-confirm-v263]').click({ force: true }); await advance(32);
  assert.deepEqual(await inspect(), beforeLateCheckpoint, 'Fresh Garage guard blocks before calling campaign writer');
  assert.equal(await page.evaluate(() => window.utilityWorkUiV263.checkpointBytes()), checkpointBytes);
  await page.evaluate(() => window.utilityWorkUiV263.checkpoint(false)); await advance(32);
  await page.locator('[data-utility-confirm-v263]').click({ force: true }); await complete();
  assert.equal((await inspect()).save.mobilityV1.owned[0].energy, 100); checks.push('late-checkpoint-refuses-writer-and-retry-after-return');
  await page.getByLabel('Opération de forge').selectOption('upgrade'); await advance(32);
  await page.evaluate(() => window.utilityWorkUiV263.writerMode('uncertain'));
  const uncertainBefore = await inspect(); await page.locator('[data-utility-confirm-v263]').click({ force: true }); await advance(32);
  assert.equal(await page.locator('[data-utility-confirm-v263]').isDisabled(), true); assert.deepEqual((await inspect()).save, uncertainBefore.save);
  assert.equal(await stage(), 'complete'); checks.push('incoherent-accepted-receipt-blocks-new-work');
  await close(); await page.evaluate(() => window.utilityWorkUiV263.writerMode('native'));
  await open('grand_trophy_hauler');
  await page.getByRole('checkbox', { name: 'Inspection des gestes sans équipement' }).check({ force: true }); await advance(64);
  const haulerBefore = await inspect();
  await page.locator('[data-utility-inspect-v263]').click({ force: true }); await advance(2100);
  await capture('03-hauler-bare-empty-rig'); await complete();
  assert.deepEqual(await inspect(), haulerBefore); checks.push('empty-Hauler-real-operators-no-cargo-no-transaction-no-unlock');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-utility-inspect-v263]').click({ force: true }); await advance(400);
  const stillA = await page.locator('canvas').evaluate(canvas => canvas.toDataURL()); await advance(1800);
  const stillB = await page.locator('canvas').evaluate(canvas => canvas.toDataURL()); assert.equal(stillA, stillB);
  await complete(); assert.deepEqual(await inspect(), haulerBefore); checks.push('reduced-motion-static-contact-pose-with-explicit-progress');
  const finalStored = await context.storageState(); await context.close(); await newPage(finalStored);
  await page.route('**/game/mobility/utility-v261/mobile-forge-r1.png', route => route.fulfill({ status: 503, body: '' }));
  await page.locator('[data-open-utility-v263="mobile_forge"]').click({ force: true }); await advance(128); await delay(80); await advance(64);
  await page.getByLabel('Opération de forge').selectOption('upgrade'); await advance(32);
  assert.match(await page.locator('[data-utility-confirm-v263]').textContent(), /70 marques/, 'A real payable upgrade exists while its missing workshop art blocks it');
  assert.equal(await page.locator('[data-utility-crew-ready-v263]').getAttribute('data-utility-crew-ready-v263'), 'false');
  assert.equal(await page.locator('[data-utility-confirm-v263]').isDisabled(), true); await capture('04-missing-source-blocks-work');
  const missingBefore = await inspect(); await advance(1800); assert.deepEqual(await inspect(), missingBefore);
  await close(); await page.unroute('**/game/mobility/utility-v261/mobile-forge-r1.png'); await open('mobile_forge');
  checks.push('missing-source-blocks-without-substitution-and-recovers-on-reentry');
  observations.push({ finalCampaign: (await inspect()).save, finalStage: await stage(), checks: [...checks] });
  }
  const changed = Object.entries(sources).filter(([path, checksum]) => hash(readFileSync(resolve(root, path))) !== checksum);
  assert.deepEqual(changed, [], 'Production/fixture sources stayed frozen during this recipe'); assert.deepEqual(errors, []);
  const base = quoteOnly ? JSON.parse(await readFile(resolve(out, 'browser.json'), 'utf8')) : null;
  const changedFromBase = base ? Object.keys(sources).filter(path => base.sources[path] !== sources[path]).sort() : [];
  if (quoteOnly) assert.deepEqual(changedFromBase, ['app/game/UtilityCrewWorkshopV263.tsx', 'app/game/data/homeworldUtilityCrewsV263.json'],
    'The previous complete Garage recipe remains reconcilable to exactly the documented display-only delta');
  const receipt = { version: 263, status: 'PASS', mode: quoteOnly ? 'paid-quote-display-delta' : 'full-Garage',
    command: 'GOMAXPROCS=1 GOMEMLIMIT=64MiB node --max-old-space-size=512 --expose-gc scripts/qa-utility-work-v263.mjs' + (quoteOnly ? ' --quote-only' : ''),
    ...(base ? { baseReceipt: 'production/freeroam-continuation-v263/utility-crews/browser.json', baseReceiptSha256: hash(await readFile(resolve(out, 'browser.json'))), changedFromBase } : {}),
    actualComponents: ['MobilityGarage', 'UtilityCrewWorkshopV263'], nativeTransactions: ['actMobility', 'writeSaveWithStatus', 'loadSaveWithStatus'],
    checks, captures, observations, sources, assets: Object.fromEntries(assets), errors,
    limits: ['Isolated controlled campaign, not the entire GameClient screen tree', 'Original crews at the physical counter, no crew travel or Colossus extraction', 'Vehicle art remains generated-unvalidated'] };
  await writeFile(resolve(attempt, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  const receiptPath = resolve(out, quoteOnly ? 'quotation-fix/browser.json' : 'browser.json');
  await writeFile(receiptPath, JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ status: receipt.status, checks: checks.length, captures: captures.length, receipt: relative(root, receiptPath) }));
} catch (error) {
  const failure = { status: 'FAIL', error: String(error?.stack ?? error), checks, captures, errors, sources, assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify(failure, null, 2) + '\n'); console.error(error); process.exitCode = 1;
} finally { await browser?.close(); server?.close(); stop(); await rm(temporary, { recursive: true, force: true }); }
