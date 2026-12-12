/** V265 utility cards through the real Garage, exact native payment and reload.
 * Run only in the allocated browser slot; sources must remain frozen. */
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
const out = resolve(root, 'production/freeroam-continuation-v265/utility-availability');
const preflightOnly = process.argv.includes('--preflight-only');
const attempt = resolve(out, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-utility-availability-v265-')), script = resolve(temporary, 'ui.js');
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
  for (let i = 0; i < 100; i++) {
    await advance(64); if (await predicate()) return; await delay(35);
  }
  throw new Error('Timed out: ' + description);
}
const inspect = () => page.evaluate(() => window.utilityAvailabilityUiV265.read());
const stage = () => page.locator('[data-utility-work-stage-v263]').getAttribute('data-utility-work-stage-v263');
async function choose(id) {
  await page.locator('[data-mobility-model="' + id + '"]').click({ force: true }); await advance(32);
  await until(async () => await page.locator('[data-utility-availability-v265="' + id + '"]').count() === 1, 'utility card ' + id);
  const card = page.locator('article[aria-label]').filter({ has: page.locator('[data-utility-availability-v265]') });
  assert.doesNotMatch(await card.textContent(), /Ce modèle s’obtient par la voie indiquée/);
  assert.match(await page.locator('[data-utility-future-v265]').textContent(), /n’est pas encore accessible/);
}
async function open(id, ready = true) {
  await choose(id);
  await page.locator('[data-open-utility-availability-v265="' + id + '"]').click({ force: true }); await advance(32);
  if (ready) await until(async () => await page.locator('[data-utility-crew-ready-v263="true"]').count() === 1, 'real crew ready ' + id);
}
async function close() { await page.getByRole('button', { name: 'Revenir au comptoir', exact: true }).click({ force: true }); await advance(32); }
async function complete() { await until(async () => await stage() === 'complete', 'work completed'); }
async function capture(name, selector) {
  const path = resolve(attempt, name + '.jpg');
  await page.locator(selector).screenshot({ path, type: 'jpeg', quality: 83 });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
}
async function seedCampaign() {
  const file = resolve(temporary, 'seed.cjs');
  await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export {defaultSave} from './app/game/save';
export {createMobilityLedger,actMobility} from './app/game/systems/mobility/ledger';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
` }, bundle: true, platform: 'node', format: 'cjs', minify: true, outfile: file, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.(); const require = createRequire(import.meta.url), m = require(file), owner = '2026-12-11T00:00:00.000Z';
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
  const checkpoint = m.CP.newTraversalCheckpointV236(baseline, 'qa-utility-v265-run', 'qa-utility-v265-lease', owner);
  assert.ok(m.CP.validTraversalCheckpointV236(checkpoint));
  const referenceId = 'dos-necajungle-jungle-hunter-backpack-amovible';
  const canopyReference = structuredClone(save);
  canopyReference.mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 88, energy: 0,
    bond: 0, distance: 0, upgrades: { drive: 0, armor: 0, cargo: 0, cooling: 0 } });
  canopyReference.loadout.weaponIds = ['wristblades', 'plasma-caster'];
  canopyReference.appearance.officialSelectionsV181 = { dos: referenceId };
  canopyReference.appearance.backpackIdV180 = 'none';
  const canopyPacked = structuredClone(canopyReference); canopyPacked.appearance.backpackIdV180 = 'field-pack';
  const seed = JSON.parse(JSON.stringify({ save, checkpoint, referenceId, canopyReference, canopyPacked }));
  const cached = require.cache[file]; if (cached?.parent) cached.parent.children = cached.parent.children.filter(child => child !== cached);
  delete require.cache[file]; return seed;
}
async function newPage(savedStorage, scenario = '') {
  await browser?.close();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=384'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 1050 }, deviceScaleFactor: 1,
    ...(savedStorage ? { storageState: savedStorage } : {}) });
  page = await context.newPage(); page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-utility-availability-v265/' + (scenario ? '?scenario=' + scenario : ''));
  await until(async () => await page.locator('[data-utility-entry-v263]').count() === 1, 'actual Garage');
}
try {
  const runnerBytes = await readFile(fileURLToPath(import.meta.url));
  await writeFile(resolve(attempt, 'runner.mjs'), runnerBytes);
  const seed = await seedCampaign(); await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n'); global.gc?.();
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/utility-availability-v265.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: script, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.();
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'), path = url.pathname;
    if (path === '/qa-utility-availability-v265/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>V265 utility availability</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0}button{cursor:pointer}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json');
      const scenario = url.searchParams.get('scenario');
      res.end(JSON.stringify({ save: scenario === 'canopy-reference' ? seed.canopyReference : scenario === 'canopy-packed' ? seed.canopyPacked : seed.save,
        checkpoint: seed.checkpoint })); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  if (!preflightOnly) {
  await newPage();
  // The card is informative; reading both cards must not call the writer or grant a model.
  const initial = await inspect();
  await choose('mobile_forge');
  assert.match(await page.locator('[data-utility-availability-v265]').textContent(), /véhicule que tu possèdes/);
  await capture('01-forge-card', '[data-utility-availability-v265]');
  await choose('grand_trophy_hauler');
  assert.match(await page.locator('[data-utility-availability-v265]').textContent(), /inspection est gratuite/);
  await capture('02-hauler-card', '[data-utility-availability-v265]');
  assert.deepEqual(await inspect(), initial);
  checks.push('real-cards-show-only-counter-services-and-future-acquisition-without-writing');

  // Suspension and a checkpoint arriving after render retain the real Garage guards.
  await page.evaluate(() => window.utilityAvailabilityUiV265.suspend(true)); await advance(32);
  assert.equal(await page.locator('[data-open-utility-availability-v265]').isDisabled(), true);
  await page.evaluate(() => window.utilityAvailabilityUiV265.suspend(false)); await advance(32);
  await page.evaluate(() => window.utilityAvailabilityUiV265.checkpoint(true, false));
  const checkpointBytes = await page.evaluate(() => window.utilityAvailabilityUiV265.checkpointBytes());
  await page.locator('[data-open-utility-availability-v265]').click({ force: true }); await advance(32);
  assert.equal(await page.locator('[data-utility-workshop-v263]').count(), 0);
  assert.equal(await page.evaluate(() => window.utilityAvailabilityUiV265.checkpointBytes()), checkpointBytes);
  assert.deepEqual(await inspect(), initial);
  await page.evaluate(() => window.utilityAvailabilityUiV265.checkpoint(false)); await advance(32);
  checks.push('card-entry-respects-suspension-and-fresh-checkpoint-without-changing-it');

  // One native repair on the selected second chassis, then close during the gesture.
  await open('mobile_forge');
  await page.getByLabel('Véhicule à entretenir').selectOption('clan_hoverbike:chassis-v21-0001'); await advance(32);
  const before = await inspect();
  await page.evaluate(() => { const button = document.querySelector('[data-utility-confirm-v263]'); button.click(); button.click(); });
  await advance(400);
  const paid = await inspect();
  assert.equal(paid.calls.length, 1); assert.equal(paid.calls[0].accepted, true);
  assert.equal(paid.save.mobilityV1.chassisV21.entries[0].condition, 100);
  assert.equal(paid.save.mobilityV1.chassisV21.entries[0].energy, 27);
  assert.deepEqual(paid.save.mobilityV1.owned, before.save.mobilityV1.owned);
  assert.equal(paid.save.profile.clanMarks, before.save.profile.clanMarks - paid.calls[0].command.expectedCost);
  assert.deepEqual(paid.save.trophies, before.save.trophies);
  assert.deepEqual(paid.save.inventory, before.save.inventory);
  await capture('03-forge-paid-service', '[data-utility-workshop-v263]');
  await close(); await open('mobile_forge');
  assert.equal(await stage(), 'idle');
  assert.deepEqual(await inspect(), paid, 'Closing/reopening must not issue another payment or grant either utility');
  await advance(1200); assert.deepEqual(await inspect(), paid);
  await close();
  const stored = await page.evaluate(() => window.utilityAvailabilityUiV265.persisted());
  assert.deepEqual(stored.mobilityV1, paid.save.mobilityV1);
  assert.equal(stored.profile.clanMarks, paid.save.profile.clanMarks);
  const storageState = await context.storageState(); await newPage(storageState);
  const restored = await inspect();
  assert.deepEqual(restored.save.mobilityV1, paid.save.mobilityV1);
  assert.equal(restored.save.profile.clanMarks, paid.save.profile.clanMarks);
  assert.deepEqual(restored.save.trophies, paid.save.trophies);
  assert.deepEqual(restored.save.inventory, paid.save.inventory);
  assert.equal(restored.calls.length, 0);
  await open('mobile_forge'); await advance(800);
  assert.deepEqual(await inspect(), restored, 'Fresh browser does not repeat the already paid service');
  await close();
  checks.push('one-paid-secondary-chassis-repair-survives-close-reopen-and-fresh-browser');
  observations.push({ before, paid, restored });

  await open('grand_trophy_hauler');
  const haulerBefore = await inspect();
  const haulerDiskBefore = await page.evaluate(() => window.utilityAvailabilityUiV265.persistedBytes());
  await page.locator('[data-utility-inspect-v263]').click({ force: true }); await advance(1800);
  await capture('04-hauler-empty-inspection', '[data-utility-workshop-v263]');
  await complete(); assert.deepEqual(await inspect(), haulerBefore);
  assert.deepEqual(await page.evaluate(() => window.utilityAvailabilityUiV265.persistedBytes()), haulerDiskBefore);
  await close(); await choose('grand_trophy_hauler');
  assert.deepEqual(await inspect(), haulerBefore);
  checks.push('hauler-empty-inspection-and-return-preserve-full-campaign-and-writer-count');

  // A new context prevents a prior successful image request from hiding the failure.
  const finalStorage = await context.storageState(); await newPage(finalStorage);
  await page.route('**/game/mobility/utility-v261/mobile-forge-r1.png', route => route.fulfill({ status: 503, body: '' }));
  await open('mobile_forge', false); await advance(128); await delay(80); await advance(64);
  await page.getByLabel('Opération de forge').selectOption('upgrade'); await advance(32);
  assert.match(await page.locator('[data-utility-confirm-v263]').textContent(), /70 marques/);
  assert.equal(await page.locator('[data-utility-confirm-v263]').isDisabled(), true);
  assert.equal(await page.locator('[data-utility-crew-ready-v263]').getAttribute('data-utility-crew-ready-v263'), 'false');
  const missing = await inspect();
  await page.locator('[data-utility-confirm-v263]').evaluate(button => button.click()); await advance(900);
  assert.deepEqual(await inspect(), missing);
  await capture('05-missing-source-keeps-service-closed', '[data-utility-workshop-v263]');
  await close(); await page.unroute('**/game/mobility/utility-v261/mobile-forge-r1.png'); await open('mobile_forge');
  assert.deepEqual(await inspect(), missing);
  await close(); await choose('mobile_forge');
  checks.push('missing-source-blocks-paid-work-and-reentry-recovers-without-substitution');
  }

  // Both are explicit isolated seeds, not acquisition tests. Only the real
  // Garage's departure explanation and its enabled departure are inspected.
  for (const [scenario, blocked] of [['canopy-reference', false], ['canopy-packed', true]]) {
    await newPage(undefined, scenario);
    const beforePreflight = await inspect();
    const diskBefore = await page.evaluate(() => window.utilityAvailabilityUiV265.persistedBytes());
    const glider = beforePreflight.save.mobilityV1.owned.find(item => item.id === 'canopy_glider');
    assert.ok(glider); assert.equal(glider.condition, 88); assert.equal(glider.energy, 0);
    assert.deepEqual(beforePreflight.save.loadout.weaponIds, ['wristblades', 'plasma-caster']);
    assert.equal(beforePreflight.save.appearance.officialSelectionsV181.dos, seed.referenceId);
    assert.equal(beforePreflight.save.appearance.backpackIdV180 ?? 'none', blocked ? 'field-pack' : 'none');
    await page.getByLabel('Engin ou monture', { exact: true }).selectOption('canopy_glider'); await advance(64);
    const preflight = page.locator('[data-canopy-equipment-v265]');
    assert.equal(await preflight.getAttribute('data-canopy-equipment-v265'), blocked ? 'blocked' : 'clear');
    assert.match(await preflight.textContent(), /Références conservées/);
    if (blocked) assert.match(await preflight.textContent(), /Paquetage de chasse/);
    else assert.match(await preflight.textContent(), /Dos libre pour porter le Canopy/);
    assert.equal(await page.getByRole('button', { name: 'Partir', exact: true }).isEnabled(), true);
    assert.deepEqual(await inspect(), beforePreflight);
    assert.deepEqual(await page.evaluate(() => window.utilityAvailabilityUiV265.persistedBytes()), diskBefore);
    await capture(blocked ? '07-canopy-equipped-pack' : '06-canopy-remembered-reference', '[data-open-world-entry-v225]');
    observations.push({ scenario, before: beforePreflight, display: await preflight.textContent(), departureEnabled: true });
    checks.push(blocked ? 'canopy-real-field-pack-blocks-carry-by-name-keeps-flight-and-save'
      : 'canopy-remembered-reference-keeps-back-clear-zero-energy-flight-and-save');
  }

  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(readFileSync(resolve(root, path))), expected, 'source changed during recipe: ' + path);
  assert.deepEqual(errors, []);
  assert.deepEqual([...assets].filter(([, entry]) => entry.status !== 200), [], 'Every requested source is accounted for; injected 503 is the explicit failure scenario');
  const receipt = { version: 265, status: 'PASS', mode: preflightOnly ? 'canopy-preflight-only' : 'complete',
    runnerSha256: hash(runnerBytes),
    command: 'TMPDIR=/tmp/yautja-modular-v265 GOMAXPROCS=1 GOMEMLIMIT=64MiB node --max-old-space-size=512 --expose-gc scripts/qa-utility-availability-ui-v265.mjs' + (preflightOnly ? ' --preflight-only' : ''),
    actualComponents: ['MobilityGarage', 'UtilityAvailabilityV265', 'UtilityCrewWorkshopV263'],
    nativeTransactions: ['actMobility', 'writeSaveWithStatus', 'loadSaveWithStatus'],
    checks, captures, observations, sources, assets: Object.fromEntries(assets), errors,
    limits: ['Isolated controlled campaign using the real Garage; not the entire GameClient screen tree',
      'Utility availability and Canopy departure explanations; no utility acquisition, mobile crew or Colossus extraction',
      'Canopy checks use explicit owned fixtures and inspect departure only; no carry, flight or journey is simulated here',
      'The presentation clock is local to the panel; the paid native service is preserved on reopen',
      'Existing vehicle art remains generated-unvalidated'] };
  await writeFile(resolve(attempt, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  const resultPath = resolve(out, preflightOnly ? 'preflight-browser.json' : 'browser.json');
  await writeFile(resultPath, JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ status: receipt.status, checks: checks.length, captures: captures.length, receipt: relative(root, resultPath) }));
} catch (error) {
  const failure = { status: 'FAIL', error: String(error?.stack ?? error), checks, captures, errors, sources, assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify(failure, null, 2) + '\n'); console.error(error); process.exitCode = 1;
} finally { await browser?.close(); server?.close(); stop(); await rm(temporary, { recursive: true, force: true }); }
