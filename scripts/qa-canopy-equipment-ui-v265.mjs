/** Bounded end-to-end check of the new production renderer, real movement and save replay. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, readFileSync } from 'node:fs';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { extname, resolve, relative, join } from 'node:path';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';
import { approachCanopyForCarryV262 } from '../tests/helpers/canopy-carry-route-v262.mjs';
const root = resolve(import.meta.dirname, '..'), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const output = resolve(root, 'production/freeroam-continuation-v265/canopy-equipment/ui');
const attempt = resolve(output, new Date().toISOString().replaceAll(':', '-')); await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-canopy-equipment-v265-'));
const sources = {}, assets = new Map(), errors = [], checks = [], captures = [];
const plugin = { name: 'source-hashes', setup(builder) { builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|mjs|json|css)$/ }, args => {
  const bytes = readFileSync(args.path), ext = extname(args.path).slice(1), path = relative(root, args.path), digest = hash(bytes);
  assert.ok(sources[path] === undefined || sources[path] === digest, 'source changed between seed and UI builds: ' + path);
  sources[path] = digest;
  return { contents: bytes.toString(), loader: ext === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : ext === 'mjs' ? 'js' : ext };
}); } };
let browser, server, page;
const observe = () => page.evaluate(() => { const host = document.querySelector('[data-open-world-version]'), canvas = host?.querySelector('canvas');
  return host && canvas ? { host: { ...host.dataset }, canvas: { ...canvas.dataset } } : null; });
const pause = ms => new Promise(done => setTimeout(done, ms));
async function advance(ms) {
  for (let left = ms; left > 0;) { const step = Math.min(64, left); await page.clock.runFor(step); left -= step;
    await page.evaluate(() => { const c = document.querySelector('[data-open-world-version] canvas'); c?.getContext('2d')?.getImageData(0, 0, 1, 1); });
    await pause(4);
  }
}
async function until(predicate, label, ticks = true) {
  for (let i = 0; i < 120; i++) { if (ticks) await advance(64); if (await predicate()) return; await pause(30); }
  throw new Error('V265 equipment UI timeout: ' + label);
}
async function capture(name) {
  const path = resolve(attempt, name + '.jpg'); await page.screenshot({ path, fullPage: true, type: 'jpeg', quality: 85 });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
}
async function open(storageState) {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=384'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1, ...(storageState ? { storageState } : {}) });
  page = await context.newPage(); page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-canopy-equipment-v265/');
}
try {
  const seedFile = resolve(temporary, 'seed.cjs');
  await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as C from './app/game/systems/homeworldCanopyCarryV262';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
export {defaultSave} from './app/game/save';
export {createMobilityLedger} from './app/game/systems/mobility/ledger';
export {emptyMobilityLevels} from './app/game/systems/mobility/catalogue';` }, bundle: true, platform: 'node', format: 'cjs', minify: true,
    outfile: seedFile, plugins: [plugin], logLevel: 'silent' }); stop();
  const api = createRequire(import.meta.url)(seedFile), owner = '2026-12-11T00:00:00.000Z';
  const campaign = api.defaultSave(owner); campaign.appearance.bodyMorphId = 'young';
  campaign.appearance.officialSelectionsV181 = { dos: 'dos-necajungle-jungle-hunter-backpack-amovible' };
  campaign.loadout.weaponIds = [];
  campaign.profile.rankId = 'blooded'; campaign.profile.honor = 300;
  campaign.mobilityV1 = api.createMobilityLedger(owner); campaign.mobilityV1.circulationPermit = true;
  campaign.mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 88, energy: 0,
    distance: 0, bond: 0, upgrades: api.emptyMobilityLevels() });
  const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
    canopyCarryVersion: 262, canopyFlightVersion: 264, canopyEquipmentVersionV265: 265, instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246 };
  const baseline = api.CP.createTraversalBaselineV236(campaign, { modelId: 'canopy_glider', isMount: false }, versions); assert.ok(baseline);
  const route = approachCanopyForCarryV262(api.W, api.C, baseline.setup, baseline);
  const checkpoint = { ...api.CP.newTraversalCheckpointV236(baseline, 'v265-equipment-ui-run-0001', 'v265-equipment-ui-seed-0001', owner), segments: route.segments };
  const seed = { checkpoint, appearance: campaign.appearance }; assert.equal(api.CP.validTraversalCheckpointV236(checkpoint), true);
  await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n');
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-equipment-v265.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: resolve(temporary, 'ui.js'), plugins: [plugin], logLevel: 'silent' }); stop();
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/qa-canopy-equipment-v265/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>Canopy · préparation et portage</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0;font:14px system-ui}canvas{max-width:100%}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed)); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  }); await new Promise(done => server.listen(0, '127.0.0.1', done));
  await open();
  await until(async () => { const d = await observe(); return d?.host.canopyPossessionV262 === 'parked'
    && Number(d.canvas.playerLayersV246) > 0 && d.canvas.playerLayersV246 === d.canvas.playerLayersReadyV246; }, 'parked Young');
  let d = await observe(); assert.equal(d.host.canopyFlightVersion, '264'); assert.equal(d.host.canopyEquipmentVersion, '265');
  const carryButton = () => page.locator('[data-open-world-control="canopy-carry-v262"]');
  assert.equal(await carryButton().isEnabled(), true, 'remembered unproduced reference does not block the actual pickup');
  const reference = await page.evaluate(() => window.canopyEquipmentUiV265.appearance());
  assert.equal(reference.officialSelectionsV181.dos, 'dos-necajungle-jungle-hunter-backpack-amovible');
  assert.equal(baseline.setup.canopyCarryBackBlockedV262, false);
  const parkedFlightHint = await page.locator('[aria-label="Vol du Canopy"]').innerText();
  assert.ok(parkedFlightHint.includes('Canopy stationné'), parkedFlightHint);
  assert.equal(parkedFlightHint.includes('Pose le Canopy'), false, 'a parked glider is already on the ground');
  checks.push({ id: 'unproduced-reference-retained-with-free-back', reference, setup: baseline.setup });

  const pointButton = page.locator('[data-open-world-control="canopy-pickup-route-v262"]');
  await pointButton.focus(); await pointButton.press('Enter');
  await until(async () => await page.locator('[aria-label="Guidage de traversée"]').getAttribute('data-route-status') === 'arrived', 'typed pickup arrival');
  const arrival = await page.locator('[aria-label="Guidage de traversée"]').innerText();
  assert.ok(arrival.includes('Porter le Canopy au dos'), arrival);
  assert.equal(arrival.includes('utilise E'), false, 'E is a world interaction, not the pickup command');
  const chosen = await page.evaluate(() => window.canopyEquipmentUiV265.checkpoint());
  assert.equal(chosen.navigationV239.target.canopyPickupV265, true);
  checks.push({ id: 'correct-pickup-command-and-recorded-intent', message: arrival, intent: chosen.navigationV239 });
  await capture('01-pickup-command');

  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advance(32);
  const paused = await observe(), saved = await page.evaluate(() => ({ checkpoint: window.canopyEquipmentUiV265.checkpoint(), state: window.canopyEquipmentUiV265.recorded() }));
  for (const [field, key] of [['x', 'openWorldX'], ['y', 'openWorldY'], ['tick', 'openWorldTick']])
    assert.equal(saved.state[field], Number(paused.host[key]), 'paused state includes the actual recorded approach: ' + field);
  const storageState = await page.context().storageState(); await browser.close(); browser = null; page = null; global.gc?.();
  await open(storageState); await until(async () => !!(await observe()), 'resume before simulation', false);
  const restored = await page.evaluate(() => ({ checkpoint: window.canopyEquipmentUiV265.checkpoint(), state: window.canopyEquipmentUiV265.recorded() }));
  assert.deepEqual(restored.state, saved.state);
  assert.deepEqual(restored.checkpoint.navigationV239, saved.checkpoint.navigationV239);
  assert.equal(restored.checkpoint.baseline.setup.canopyEquipmentVersionV265, 265);
  assert.notEqual(restored.checkpoint.leaseId, saved.checkpoint.leaseId);
  await until(async () => (await page.locator('[aria-label="Guidage de traversée"]').innerText()).includes('Porter le Canopy au dos'), 'pickup intent after fresh browser');
  checks.push({ id: 'fresh-browser-pickup-intent-and-policy', stateSha256: hash(JSON.stringify(restored.state)), intent: restored.checkpoint.navigationV239 });

  await carryButton().focus(); await carryButton().press('Enter');
  await until(async () => { const d = await observe(); return d?.host.canopyPossessionV262 === 'carried' && d.host.canopyGestureV262 === ''
    && d.canvas.canopyCarryPresentationV264 === '264'; }, 'complete production lift');
  d = await observe(); assert.equal(d.host.traversalDestination, '', 'the completed pickup clears its action destination');
  assert.equal(await page.locator('[data-canopy-carry-guidance-v265]').count(), 1);
  const guidance = await page.locator('[data-canopy-carry-guidance-v265]').innerText();
  assert.ok(guidance.includes('trop étroits') && guidance.includes('extérieur'), guidance);
  assert.equal(Number(d.host.transportEnergy), 0); assert.equal(Number(d.host.transportCondition), 88);
  assert.equal(d.host.transportParked, 'false');
  checks.push({ id: 'lift-clears-completed-target-and-explains-clearance', guidance, observed: d });
  await capture('02-carried-guidance');

  await carryButton().focus(); await carryButton().press('Enter');
  await until(async () => { const d = await observe(); return d?.host.canopyPossessionV262 === 'parked' && d.host.canopyGestureV262 === ''; }, 'place after guidance');
  assert.equal(await page.locator('[data-canopy-carry-guidance-v265]').count(), 0);
  assert.ok((await page.locator('[aria-label="Vol du Canopy"]').innerText()).includes('Canopy stationné'));
  d = await observe(); assert.equal(Number(d.host.transportEnergy), 0); assert.equal(Number(d.host.transportCondition), 88);
  checks.push({ id: 'placing-removes-carry-restriction-without-resource-change', observed: d });
  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'source changed during recipe: ' + path);
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(row => row.status === 200));
  const report = { status: 'PASS', checks, captures, sources, assets: Object.fromEntries(assets), errors,
    browserVersion: browser.version(), limitations: ['Isolated owned-hull QA snapshot, no user campaign or acquisition claim.',
      'The approach is produced by recorded simulation commands before browser boot; pickup, placement, navigation and reload are real production UI actions. No full-game deployment or artistic certification.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: checks.length, captures: captures.length, assets: assets.size, attempt }));
} catch (error) {
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAIL', error: String(error), checks, captures, sources,
    assets: Object.fromEntries(assets), errors, lastObserved: page ? await observe().catch(() => null) : null }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
