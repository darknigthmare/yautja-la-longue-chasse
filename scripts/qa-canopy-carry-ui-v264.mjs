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
const output = resolve(root, 'production/freeroam-continuation-v264/canopy-carry/ui');
const attempt = resolve(output, new Date().toISOString().replaceAll(':', '-')); await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-canopy-ui-v264-'));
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
  throw new Error('V264 UI timeout: ' + label);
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
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-canopy-carry-v264/');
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
  campaign.profile.rankId = 'blooded'; campaign.profile.honor = 300;
  campaign.mobilityV1 = api.createMobilityLedger(owner); campaign.mobilityV1.circulationPermit = true;
  campaign.mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 88, energy: 0,
    distance: 0, bond: 0, upgrades: api.emptyMobilityLevels() });
  const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
    canopyCarryVersion: 262, canopyFlightVersion: 264, instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246 };
  const baseline = api.CP.createTraversalBaselineV236(campaign, { modelId: 'canopy_glider', isMount: false }, versions); assert.ok(baseline);
  const route = approachCanopyForCarryV262(api.W, api.C, baseline.setup, baseline);
  const checkpoint = { ...api.CP.newTraversalCheckpointV236(baseline, 'v264-ui-run-0001', 'v264-ui-seed-0001', owner), segments: route.segments };
  const seed = { checkpoint, appearance: campaign.appearance }; assert.equal(api.CP.validTraversalCheckpointV236(checkpoint), true);
  await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n');
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-carry-v264.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: resolve(temporary, 'ui.js'), plugins: [plugin], logLevel: 'silent' }); stop();
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/qa-canopy-carry-v264/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>Canopy V264</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0;font:14px system-ui}canvas{max-width:100%}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed)); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  }); await new Promise(done => server.listen(0, '127.0.0.1', done));
  await open();
  await until(async () => { const d = await observe(); return d?.host.canopyPossessionV262 === 'parked'
    && Number(d.canvas.playerLayersV246) > 0 && d.canvas.playerLayersV246 === d.canvas.playerLayersReadyV246; }, 'parked Young');
  assert.equal((await observe()).host.canopyFlightVersion, '264');
  const carryButton = () => page.locator('[data-open-world-control="canopy-carry-v262"]'); assert.equal(await carryButton().isEnabled(), true);
  await carryButton().focus(); await carryButton().press('Enter');
  await until(async () => { const d = await observe(); return d?.host.canopyPossessionV262 === 'carried' && d.host.canopyGestureV262 === ''
    && d.canvas.canopyCarryPresentationV264 === '264'; }, 'complete lift and V264 renderer');
  let d = await observe(); assert.equal(d.canvas.modularPlayerV246, 'young'); assert.equal(d.canvas.riderCalibrationV246, 'canopy-carry-v264');
  assert.ok(Number(d.canvas.canopyDorsalLiftV264) > 0); assert.ok(Number(d.canvas.canopyCompactGroundClearanceV264) >= 4);
  assert.equal(d.host.transportParked, 'false'); assert.equal(Number(d.host.transportEnergy), 0);
  checks.push({ id: 'young-lift-production-renderer', observed: d }); await capture('01-young-carried');
  const start = Number(d.host.openWorldDistance);
  await page.locator('[data-open-world-version] canvas').focus(); await page.keyboard.down('ArrowUp');
  const gaitSamples = [];
  for (let i = 0; i < 12; i++) { await advance(64); d = await observe(); gaitSamples.push(d);
    assert.ok(Number(d.canvas.canopyCompactGroundClearanceV264) >= 4); assert.equal(d.canvas.canopyCarryPresentationV264, '264'); }
  await page.keyboard.up('ArrowUp'); await page.keyboard.down('Space'); await advance(700); await page.keyboard.up('Space');
  await advance(64); d = await observe();
  assert.ok(Number(d.host.openWorldDistance) > start + 15); assert.equal(Number(d.host.transportDistance), 0);
  checks.push({ id: 'live-keyboard-walking', distance: Number(d.host.openWorldDistance) - start, samples: gaitSamples });
  await capture('02-young-after-walking');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advance(32);
  const paused = await observe(), saved = await page.evaluate(() => ({ checkpoint: window.canopyCarryUiV264.checkpoint(), state: window.canopyCarryUiV264.recorded() }));
  assert.ok(saved.state.distance > start + 15, 'the checkpoint includes the walk, not only the preceding lift');
  for (const [field, key] of [['x', 'openWorldX'], ['y', 'openWorldY'], ['distance', 'openWorldDistance'], ['tick', 'openWorldTick']])
    assert.equal(saved.state[field], Number(paused.host[key]), 'persisted simulation equals the paused live scene: ' + field);
  await advance(256); assert.equal((await observe()).host.openWorldTick, paused.host.openWorldTick);
  checks.push({ id: 'pause-freezes-real-simulation', tick: paused.host.openWorldTick });
  const storageState = await page.context().storageState(); await browser.close(); browser = null; page = null; global.gc?.();
  await open(storageState); await until(async () => !!(await observe()), 'resume before simulation', false);
  const restored = await page.evaluate(() => ({ checkpoint: window.canopyCarryUiV264.checkpoint(), state: window.canopyCarryUiV264.recorded() }));
  assert.deepEqual(restored.state, saved.state); assert.deepEqual(restored.checkpoint.segments, saved.checkpoint.segments);
  assert.notEqual(restored.checkpoint.leaseId, saved.checkpoint.leaseId); assert.equal(restored.state.canopyFlightVersion, 264);
  const resumedHost = (await observe()).host;
  for (const [field, key] of [['x', 'openWorldX'], ['y', 'openWorldY'], ['distance', 'openWorldDistance'], ['tick', 'openWorldTick']])
    assert.equal(Number(resumedHost[key]), saved.state[field], 'fresh scene restores the visible walk before a new tick: ' + field);
  await until(async () => (await observe())?.canvas.canopyCarryPresentationV264 === '264', 'restored anatomical attachment');
  checks.push({ id: 'fresh-process-checkpoint-replay', stateSha256: hash(JSON.stringify(restored.state)), version: restored.state.canopyFlightVersion });
  await capture('03-young-after-reload');
  // Real placement then remount: the visual fit cannot duplicate ownership or refill the hull.
  await carryButton().focus(); await carryButton().press('Enter');
  await until(async () => (await observe())?.host.canopyPossessionV262 === 'parked', 'place');
  const mount = page.locator('[data-open-world-control="toggle-mobility"]'); assert.equal(await mount.isEnabled(), true);
  await mount.focus(); await mount.press('Enter'); await until(async () => (await observe())?.host.canopyPossessionV262 === 'ridden', 'remount');
  d = await observe(); assert.equal(Number(d.host.transportEnergy), 0); assert.equal(Number(d.host.transportCondition), 88);
  assert.equal(d.host.transportParked, 'false'); assert.equal(d.canvas.canopyCarryPresentationV264, '');
  checks.push({ id: 'place-and-remount-single-hull', observed: d }); await capture('04-remounted');
  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'source changed during recipe: ' + path);
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(row => row.status === 200));
  const report = { status: 'PASS', checks, captures, sources, assets: Object.fromEntries(assets), errors,
    browserVersion: browser.version(), limitations: ['Isolated owned-hull QA snapshot, no user campaign or acquisition claim.',
      '12 production walking observations complement the independent full-gait raster matrix; this is not a performance benchmark.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: checks.length, captures: captures.length, assets: assets.size, attempt }));
} catch (error) {
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAIL', error: String(error), checks, captures, sources,
    assets: Object.fromEntries(assets), errors, lastObserved: page ? await observe().catch(() => null) : null }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
