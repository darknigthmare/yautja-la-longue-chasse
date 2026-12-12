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
const outputRoot = resolve(root, 'production/freeroam-continuation-v262/canopy-carry/ui');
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
  const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
    canopyCarryVersion: 262, canopyFlightVersion: 262, instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246 };
  const baseline = runtime.CP.createTraversalBaselineV236(campaign, { modelId: 'canopy_glider', isMount: false }, versions);
  assert.ok(baseline); assert.equal(baseline.setup.canopyCarryBackBlockedV262, false);
  const record = approachCanopyForCarryV262(runtime.W, runtime.C, baseline.setup, baseline);
  const checkpoint = { ...runtime.CP.newTraversalCheckpointV236(baseline, 'qa-carry-v262-ui', 'qa-carry-v262-seed', owner), sequence: 1, segments: record.segments };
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
async function until(predicate, description, ticks = true) {
  for (let i = 0; i < 100; i++) {
    if (ticks) await page.clock.runFor(64);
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
  const path = resolve(attempt, name + '.png'); await page.screenshot({ path, fullPage: true });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
  observations.push({ name, ...(await observe()) });
}
async function clickCarry() {
  const button = page.locator('[data-open-world-control="canopy-carry-v262"]');
  assert.equal(await button.isEnabled(), true); await button.focus(); await button.press('Enter');
  await page.clock.runFor(80);
}
try {
  seed = await prepareSeed(); await writeFile(resolve(attempt, 'seed.json'), JSON.stringify(seed, null, 2) + '\n'); global.gc?.();
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-carry-v262.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, write: true, outfile: script, logLevel: 'silent', plugins: [sourcePlugin] });
  stop(); global.gc?.();
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/qa-canopy-carry-v262/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>Canopy V262 · recette UI</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0;font:14px system-ui}canvas{max-width:100%}button{cursor:pointer}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed)); return; }
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu', '--js-flags=--max-old-space-size=256'] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-canopy-carry-v262/');
  await until(async () => { const data = await observe(); return data?.host.canopyPossessionV262 === 'parked'
    && data.canvas.playerLayersV246 === data.canvas.playerLayersReadyV246 && Number(data.canvas.playerLayersV246) > 0; }, 'parked real scene');
  await capture('01-parked-pickup-point');
  const originalEnergy = Number((await observe()).host.transportEnergy);
  await clickCarry(); await page.clock.runFor(200);
  assert.equal((await observe()).host.canopyGestureV262, 'lift');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await page.clock.runFor(32);
  const paused = await observe(); assert.equal(paused.host.openWorldPaused, 'true');
  const saved = await page.evaluate(() => window.canopyCarryUiV262.checkpoint());
  const recorded = await page.evaluate(() => window.canopyCarryUiV262.recorded());
  assert.equal(recorded.canopyCarryV262.gesture.kind, 'lift'); assert.equal(recorded.mobilityV238.parked, null);
  await page.clock.runFor(800); assert.equal((await observe()).host.openWorldTick, paused.host.openWorldTick);
  await capture('02-paused-during-lift');
  await page.reload();
  await until(async () => !!(await observe()), 'resumed component', false);
  const restored = await page.evaluate(() => window.canopyCarryUiV262.recorded());
  assert.deepEqual(restored, recorded);
  const claimed = await page.evaluate(() => window.canopyCarryUiV262.checkpoint()); assert.notEqual(claimed.leaseId, saved.leaseId);
  await until(async () => { const data = await observe(); return data?.host.canopyPossessionV262 === 'carried' && data.host.canopyGestureV262 === ''
    && data.canvas.canopyCarrySourceV262 === 'original-harness'; }, 'completed replayed lift');
  let data = await observe(); assert.equal(data.host.transportParked, 'false'); assert.equal(data.canvas.parkedTransportVisible, 'false');
  assert.equal(Number(data.host.transportEnergy), originalEnergy); await capture('03-carried-after-reload');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await page.clock.runFor(32);
  const carryCheckpoint = await page.evaluate(() => window.canopyCarryUiV262.checkpoint());
  await page.route('**/game/mobility/canopy-v260/deployed.png', route => route.fulfill({ status: 503, body: '' }));
  await page.reload(); await until(async () => (await observe())?.canvas.canopyCarrySourceV262 === 'missing-source', 'explicit missing-source carry fallback');
  assert.equal((await observe()).host.transportParked, 'false'); await capture('04-missing-source-single-owner');
  // Loading the failed image still advances real neutral ticks. Persist that
  // exact scene before comparing the reload; the earlier checkpoint is a prefix.
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await page.clock.runFor(32);
  const missingCheckpoint = await page.evaluate(() => window.canopyCarryUiV262.checkpoint());
  const missingRecorded = await page.evaluate(() => window.canopyCarryUiV262.recorded());
  await page.unroute('**/game/mobility/canopy-v260/deployed.png'); await page.reload();
  await until(async () => !!(await observe()), 'recovered checkpoint before time advances', false);
  assert.deepEqual((await page.evaluate(() => window.canopyCarryUiV262.checkpoint())).segments, missingCheckpoint.segments);
  assert.deepEqual(await page.evaluate(() => window.canopyCarryUiV262.recorded()), missingRecorded);
  await until(async () => (await observe())?.canvas.canopyCarrySourceV262 === 'original-harness', 'same-source recovery after reload');
  await capture('05-source-recovered-same-owner');
  await clickCarry(); await page.clock.runFor(100);
  await page.keyboard.down('ArrowUp'); await page.clock.runFor(100); await page.keyboard.up('ArrowUp'); await page.clock.runFor(1300);
  data = await observe(); assert.equal(data.host.canopyPossessionV262, 'carried'); assert.equal(data.host.canopyGestureV262, '');
  await capture('06-place-interrupted-by-walking');
  await clickCarry(); await until(async () => (await observe())?.host.canopyPossessionV262 === 'parked', 'complete actual placement');
  await capture('07-placed-at-new-point');
  const mount = page.locator('[data-open-world-control="toggle-mobility"]'); assert.equal(await mount.isEnabled(), true);
  await mount.focus(); await mount.press('Enter'); await page.clock.runFor(1000);
  data = await observe(); assert.equal(data.host.canopyPossessionV262, 'ridden'); assert.equal(data.host.transportParked, 'false');
  assert.equal(Number(data.host.transportEnergy), originalEnergy); assert.equal(data.canvas.canopyGliderStateV260, 'deployed');
  await capture('08-remounted-deployed');
  for (const body of ['classic', 'super']) {
    await page.evaluate(body => window.canopyCarryUiV262.enterFlight(body), body); await page.clock.runFor(32);
    await until(async () => { const result = await page.evaluate(() => window.canopyCarryUiV262.redrawFlight());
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
      'Art remains an original bulky suspended harness, not a newly produced compact backpack.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', attempt, captures: captures.length, sources: Object.keys(sources).length, assets: assets.size }));
} catch (error) {
  if (page) { try { observations.push({ name: 'failure-state', ...(await observe()) }); } catch {} }
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAILED', error: String(error), observations, captures, sources,
    assets: Object.fromEntries(assets), errors }, null, 2) + '\n'); throw error;
} finally { await browser?.close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
