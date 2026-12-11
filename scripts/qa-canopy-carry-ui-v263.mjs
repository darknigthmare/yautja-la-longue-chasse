/** Real UI actions, isolated checkpoint lease/replay, and actual flight world presentation. */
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
import { approachCanopyForCarryV262, idleCanopyInputV262 as idle } from '../tests/helpers/canopy-carry-route-v262.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const outputRoot = resolve(root, 'production/freeroam-continuation-v263/canopy-carry/ui');
const attempt = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-carry-ui-')), script = resolve(temporary, 'ui.js');
const sources = {}, assets = new Map(), errors = [], observations = [], captures = [];
const sourcePlugin = { name: 'exact-source-fingerprints', setup(builder) {
  builder.onLoad({ filter: /\.(?:ts|tsx|js|jsx|mjs|json|css)$/ }, args => {
    const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
    const extension = extname(args.path).slice(1);
    return { contents: bytes.toString(), loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension === 'mjs' ? 'js' : extension };
  });
} };
let browser, server, page, seed;
async function prepareSeed() {
  const file = resolve(temporary, 'seed.cjs');
  await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as C from './app/game/systems/homeworldCanopyCarryV262';
export * as F from './app/game/systems/homeworldCanopyFlightV262';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
export {defaultSave} from './app/game/save';
export {createMobilityLedger,actMobility} from './app/game/systems/mobility/ledger';
export {recordHomeworldRegionHuntV1} from './app/game/systems/homeworldRegionHuntLedgerV1';
export {CANOPY_TRAINING_V262} from './app/game/systems/mobility/canopyTrainingV262';
` }, bundle: true, minify: true, platform: 'node', format: 'cjs', write: true, outfile: file, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.();
  const require = createRequire(import.meta.url), runtime = require(file), owner = '2026-12-10T00:00:00.000Z';
  const campaign = runtime.defaultSave(owner); campaign.profile.rankId = 'blooded'; campaign.profile.honor = 300; campaign.profile.clanMarks = 140;
  campaign.mobilityV1 = runtime.createMobilityLedger(owner); campaign.mobilityV1.circulationPermit = true;
  campaign.homeworld.regionHuntsV1 = runtime.recordHomeworldRegionHuntV1(undefined,
    { regionId: 'pillar-jungle', outcome: 'trophy-taken', trophyId: runtime.CANOPY_TRAINING_V262.trophyId, dishonour: 0 },
    { seed: 4205, at: owner }, ['pillar-jungle']);
  const proof = JSON.parse(await readFile(resolve(root, 'production/freeroam-continuation-v262/canopy-acquisition/training-proof-district4-final.json'), 'utf8'));
  const grant = runtime.actMobility(campaign, { type: 'claim-canopy-v262', ownerCreatedAt: owner, expectedRevision: 0,
    courseId: runtime.CANOPY_TRAINING_V262.courseId, expectedCost: 0, segments: proof.segments });
  assert.equal(grant.accepted, true, grant.message); campaign.mobilityV1 = grant.state;
  // Controlled QA of an older depleted hull; acquisition itself is the native V262 claim.
  campaign.mobilityV1.owned[0].energy = 0;
  const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
    canopyCarryVersion: 262, canopyFlightVersion: 263, instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246 };
  const baseline = runtime.CP.createTraversalBaselineV236(campaign, { modelId: 'canopy_glider', isMount: false }, versions);
  assert.ok(baseline); assert.equal(baseline.setup.canopyCarryBackBlockedV262, false);
  const record = approachCanopyForCarryV262(runtime.W, runtime.C, baseline.setup, baseline);
  const checkpoint = { ...runtime.CP.newTraversalCheckpointV236(baseline, 'qa-carry-v263-ui', 'qa-carry-v263-seed', owner), sequence: 1, segments: record.segments };
  assert.equal(runtime.CP.validTraversalCheckpointV236(checkpoint), true);
  const site = runtime.F.canopyLaunchSitesV262()[0];
  let flight = runtime.W.createOpenWorldV225('canopy_glider', { ...versions, canopyCarryBackBlockedV262: false, energy: 0 });
  Object.assign(flight, { x: site.x, y: site.y, heading: site.heading, enemies: {}, companions: [], patrols: {} });
  const launch = runtime.W.stepOpenWorldV225(flight, { ...idle, launchCanopyV262: true }); flight = launch.state;
  assert.ok(runtime.F.canopyAirborneV262(flight));
  for (let i = 0; i < 120; i++) flight = runtime.W.stepOpenWorldV225(flight, { ...idle, steer: i > 90 ? 1 : 0 }).state;
  assert.ok(runtime.F.canopyAirborneV262(flight)); assert.equal(flight.energy, 0);
  const result = JSON.parse(JSON.stringify({ checkpoint, appearance: campaign.appearance, flight,
    acquisition: { fixturePrerequisites: 'Isolated normalized alpha hunt plus permit/rank; no user campaign', grantReceipt: grant.state.canopyTrainingV262 },
    flightSeed: { site, actualStepsAfterLaunch: 120, launchEvents: launch.events } }));
  const cachedRuntimeModule = require.cache[file];
  if (cachedRuntimeModule?.parent) cachedRuntimeModule.parent.children = cachedRuntimeModule.parent.children.filter(child => child !== cachedRuntimeModule);
  delete require.cache[file]; return result;
}
const pause = delay => new Promise(done => setTimeout(done, delay));
// Flush each small virtual-time batch. Large runFor jumps otherwise enqueue
// many software Canvas frames without a compositor opportunity on this host.
async function advanceClock(milliseconds) {
  for (let remaining = milliseconds; remaining > 0;) {
    const step = Math.min(64, remaining); await page.clock.runFor(step); remaining -= step;
    await page.evaluate(() => {
      const canvas = document.querySelector('[data-open-world-version] canvas');
      const context = canvas?.getContext('2d');
      if (context && canvas.width && canvas.height) context.getImageData(0, 0, 1, 1);
    });
    await pause(4);
  }
}
async function until(predicate, description, ticks = true) {
  for (let i = 0; i < 100; i++) {
    if (ticks) await advanceClock(64);
    if (await predicate()) return;
    await pause(40);
  }
  throw new Error('UI recipe timed out: ' + description);
}
const observe = () => page.evaluate(() => {
  const host = document.querySelector('[data-open-world-version]'), canvas = host?.querySelector('canvas');
  return host && canvas ? { host: { ...host.dataset }, canvas: { ...canvas.dataset } } : null;
});
async function capture(name) {
  const path = resolve(attempt, name + '.jpg'); await page.screenshot({ path, fullPage: true, type: 'jpeg', quality: 80 });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
  observations.push({ name, ...(await observe()) });
}
async function openIsolatedBrowser(storageState) {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=384'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1,
    ...(storageState ? { storageState } : {}) });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-canopy-carry-v263/');
}
async function restartFromExactCheckpoint(label) {
  if ((await observe()).host.openWorldPaused !== 'true') {
    await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);
  }
  const previous = await page.evaluate(() => ({ checkpoint: window.canopyCarryUiV263.checkpoint(), state: window.canopyCarryUiV263.recorded() }));
  const storageState = await page.context().storageState();
  await browser.close(); browser = null; page = null; global.gc?.();
  await openIsolatedBrowser(storageState);
  await until(async () => !!(await observe()), 'fresh process from exact checkpoint: ' + label, false);
  const resumed = await page.evaluate(() => ({ checkpoint: window.canopyCarryUiV263.checkpoint(), state: window.canopyCarryUiV263.recorded() }));
  assert.deepEqual(resumed.state, previous.state); assert.deepEqual(resumed.checkpoint.segments, previous.checkpoint.segments);
  assert.notEqual(resumed.checkpoint.leaseId, previous.checkpoint.leaseId);
  observations.push({ name: 'fresh-process-resume-' + label, previous, resumed });
  await until(async () => { const data = await observe(); return data?.canvas.playerLayersV246 === data?.canvas.playerLayersReadyV246
    && Number(data?.canvas.playerLayersV246) > 0; }, 'anatomy restored in fresh process: ' + label);
}
async function clickCarry() {
  const button = page.locator('[data-open-world-control="canopy-carry-v262"]');
  assert.equal(await button.isEnabled(), true); await button.focus(); await button.press('Enter');
  await advanceClock(80);
}
try {
  seed = await prepareSeed(); await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n'); global.gc?.();
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-carry-v263.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, write: true, outfile: script, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.();
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/qa-canopy-carry-v263/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>Canopy V263 · recette UI</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0;font:14px system-ui}canvas{max-width:100%}button{cursor:pointer}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed)); return; }
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  await openIsolatedBrowser();
  await until(async () => { const data = await observe(); return data?.host.canopyPossessionV262 === 'parked'
    && data.canvas.playerLayersV246 === data.canvas.playerLayersReadyV246 && Number(data.canvas.playerLayersV246) > 0; }, 'parked real scene');
  await capture('01-parked-pickup-point');
  const originalEnergy = Number((await observe()).host.transportEnergy);
  await clickCarry(); await advanceClock(200);
  assert.equal((await observe()).host.canopyGestureV262, 'lift');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);
  const paused = await observe(); assert.equal(paused.host.openWorldPaused, 'true');
  const saved = await page.evaluate(() => window.canopyCarryUiV263.checkpoint());
  const recorded = await page.evaluate(() => window.canopyCarryUiV263.recorded());
  assert.equal(recorded.canopyCarryV262.gesture.kind, 'lift'); assert.equal(recorded.mobilityV238.parked, null);
  await advanceClock(800); assert.equal((await observe()).host.openWorldTick, paused.host.openWorldTick);
  await capture('02-paused-during-lift');
  await page.reload();
  await until(async () => !!(await observe()), 'resumed component', false);
  const restored = await page.evaluate(() => window.canopyCarryUiV263.recorded());
  assert.deepEqual(restored, recorded);
  const claimed = await page.evaluate(() => window.canopyCarryUiV263.checkpoint()); assert.notEqual(claimed.leaseId, saved.leaseId);
  await until(async () => { const data = await observe(); return data?.host.canopyPossessionV262 === 'carried' && data.host.canopyGestureV262 === ''
    && data.canvas.canopyCarrySourceV262 === 'original-harness' && data.canvas.canopyCompactSourceV263 === 'native-articulated-pack'; }, 'completed replayed compact lift');
  let data = await observe(); assert.equal(data.host.transportParked, 'false'); assert.equal(data.canvas.parkedTransportVisible, 'false');
  assert.equal(Number(data.host.transportEnergy), originalEnergy); await capture('03-carried-after-reload');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);
  const carryCheckpoint = await page.evaluate(() => window.canopyCarryUiV263.checkpoint());
  await page.route('**/game/mobility/canopy-v263/compact-auxiliary.png', route => route.fulfill({ status: 503, body: '' }));
  await page.reload();
  await until(async () => { const data = await observe(); return data?.canvas.canopyCompactSourceV263 === 'legacy-complete-fallback'
    && data.canvas.canopyCarrySourceV262 === 'original-harness'; }, 'atomic complete old assembly when only auxiliary is missing');
  assert.equal((await observe()).host.canopyPossessionV262, 'carried');
  assert.equal((await observe()).host.transportParked, 'false');
  await capture('04a-missing-auxiliary-atomic-fallback');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);
  const auxiliaryFallbackState = await page.evaluate(() => window.canopyCarryUiV263.recorded());
  await page.unroute('**/game/mobility/canopy-v263/compact-auxiliary.png'); await page.reload();
  await until(async () => !!(await observe()), 'auxiliary recovery before advancing', false);
  assert.deepEqual(await page.evaluate(() => window.canopyCarryUiV263.recorded()), auxiliaryFallbackState);
  await until(async () => (await observe())?.canvas.canopyCompactSourceV263 === 'native-articulated-pack', 'native compact assembly returns with exact owner');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);

  await restartFromExactCheckpoint('before-source-failure');
  await page.route('**/game/mobility/canopy-v260/deployed.png', route => route.fulfill({ status: 503, body: '' }));
  await page.reload(); await until(async () => (await observe())?.canvas.canopyCarrySourceV262 === 'missing-source', 'explicit missing-source carry fallback');
  assert.equal((await observe()).host.transportParked, 'false'); await capture('04-missing-source-single-owner');
  // Loading the failed image still advances real neutral ticks. Persist that
  // exact scene before comparing the reload; the earlier checkpoint is a prefix.
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);
  const missingCheckpoint = await page.evaluate(() => window.canopyCarryUiV263.checkpoint());
  const missingRecorded = await page.evaluate(() => window.canopyCarryUiV263.recorded());
  await page.unroute('**/game/mobility/canopy-v260/deployed.png'); await page.reload();
  await until(async () => !!(await observe()), 'recovered checkpoint before time advances', false);
  assert.deepEqual((await page.evaluate(() => window.canopyCarryUiV263.checkpoint())).segments, missingCheckpoint.segments);
  assert.deepEqual(await page.evaluate(() => window.canopyCarryUiV263.recorded()), missingRecorded);
  await until(async () => (await observe())?.canvas.canopyCarrySourceV262 === 'original-harness', 'same-source recovery after reload');
  await capture('05-source-recovered-same-owner');
  await clickCarry(); await advanceClock(100);
  await page.keyboard.down('ArrowUp'); await advanceClock(100); await page.keyboard.up('ArrowUp'); await advanceClock(1300);
  data = await observe(); assert.equal(data.host.canopyPossessionV262, 'carried'); assert.equal(data.host.canopyGestureV262, '');
  await capture('06-place-interrupted-by-walking');
  await clickCarry(); await until(async () => (await observe())?.host.canopyPossessionV262 === 'parked', 'complete actual placement');
  await capture('07-placed-at-new-point');
  const mount = () => page.locator('[data-open-world-control="toggle-mobility"]'); assert.equal(await mount().isEnabled(), true);
  await mount().focus(); await mount().press('Enter'); await advanceClock(1000);
  data = await observe(); assert.equal(data.host.canopyPossessionV262, 'ridden'); assert.equal(data.host.transportParked, 'false');
  assert.equal(Number(data.host.transportEnergy), originalEnergy); assert.equal(data.canvas.canopyGliderStateV260, 'deployed');
  await capture('08-remounted-deployed');
  await restartFromExactCheckpoint('before-ground-guidance');
  data = await observe();
  // Real V263 input boundary: no ground propulsion, turning at zero energy,
  // immediate route selection, interrupted destination and latest writer.
  assert.equal(data.host.canopyFlightVersion, '263');
  const groundStart = { ...data.host };
  await page.locator('[data-open-world-version] canvas').focus();
  await page.keyboard.down('ArrowUp'); await page.keyboard.down('ShiftLeft');
  await advanceClock(1100); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('ArrowUp');
  await advanceClock(120); data = await observe();
  assert.equal(data.host.openWorldX, groundStart.openWorldX); assert.equal(data.host.openWorldY, groundStart.openWorldY);
  assert.equal(Number(data.host.openWorldSpeed), 0); assert.equal(Number(data.host.transportEnergy), 0);
  await page.keyboard.down('ArrowRight'); await advanceClock(450); await page.keyboard.up('ArrowRight'); await advanceClock(120);
  data = await observe(); assert.notEqual(data.host.openWorldHeading, groundStart.openWorldHeading);
  await page.locator('[data-open-world-control="canopy-launch-route-v262"]').click({ force: true }); await advanceClock(32);
  data = await observe(); const launchDestination = data.host.traversalDestination;
  assert.ok(launchDestination.includes('bord de lancement')); assert.equal(data.host.traversalRoute, 'unreachable');
  await page.evaluate(() => window.canopyCarryUiV263.rotateWriter()); await advanceClock(32);
  await mount().focus(); await mount().press('Enter'); await advanceClock(1000);
  assert.equal((await observe()).host.canopyPossessionV262, 'parked');
  await page.getByRole('button', { name: 'Retrouver mon transport', exact: true }).click({ force: true }); await advanceClock(32);
  data = await observe(); assert.equal(data.host.traversalInterruptedDestination, launchDestination);
  await mount().focus(); await mount().press('Enter'); await advanceClock(800);
  data = await observe(); assert.equal(data.host.canopyPossessionV262, 'ridden');
  assert.equal(data.host.traversalDestination, launchDestination); assert.equal(data.host.traversalInterruptedDestination, '');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advanceClock(32);
  const finalCheckpoint = await page.evaluate(() => window.canopyCarryUiV263.checkpoint());
  assert.equal(finalCheckpoint.navigationV239.target.label, launchDestination);
  const writers = await page.evaluate(() => window.canopyCarryUiV263.writers()); assert.equal(writers.at(-1), 1);
  observations.push({ name: 'v263-zero-energy-ground-and-guidance', groundStart, end: data, finalCheckpoint, writers });
  await capture('09-ground-guidance-zero-energy');

  await restartFromExactCheckpoint('before-flight-projections');
  for (const body of ['classic', 'super']) {
    await page.evaluate(body => window.canopyCarryUiV263.enterFlight(body), body); await advanceClock(32);
    await until(async () => { const result = await page.evaluate(() => window.canopyCarryUiV263.redrawFlight());
      return result?.playerLayersV246 === result?.playerLayersReadyV246 && Number(result?.playerLayersV246) > 0; }, 'flight anatomy ' + body, false);
    data = await observe(); assert.equal(data.canvas.canopyFlightV262, 'gliding'); assert.ok(Number(data.canvas.canopyFlightHeightV262) > 0);
    assert.equal(data.host.transportParked, 'false'); await capture('09-flight-' + body);
    observations.push({ name: 'flight-telemetry-' + body, state: seed.flight.canopyFlightV262, energy: seed.flight.energy,
      groundShadow: 'production drawTraversalWorldV231 projects this separately on terrain; checked visually' });
  }
  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'Source changed during capture: ' + path);
  assert.deepEqual(errors, []);
  const report = { status: 'PASS', browserVersion: browser.version(), observations, captures, sources,
    assets: Object.fromEntries(assets), errors, checkpoint: { saved, claimed, carryCheckpoint, missingCheckpoint },
    flightSeed: seed.flightSeed, limitations: ['Prerequisites belong to an isolated QA campaign; acquisition uses the real replayed claim command.',
      'Flight screenshots start at a controlled real terrain site and use 120 actual fixed steps after launch. They are not a full campaign journey.',
      'Virtual time advances in batches of at most 64 ms with a one-pixel raster readback, preventing unbounded deferred Canvas commands; this is a behavioral test, not a frame-rate benchmark.',
      'Long QA phases use separate browser processes with exact persisted localStorage/checkpoint state; each replay and lease handoff is asserted. Earlier long single-process runs were killed by SIGKILL.',
      'The V263 compact pack articulates the original glider at native pixel scale; its auxiliary original atlas is generated-unvalidated.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', attempt, captures: captures.length, sources: Object.keys(sources).length, assets: assets.size }));
} catch (error) {
  if (page) { try { observations.push({ name: 'failure-state', ...(await observe()) }); } catch {} }
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAILED', error: String(error), observations, captures, sources,
    assets: Object.fromEntries(assets), errors }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
