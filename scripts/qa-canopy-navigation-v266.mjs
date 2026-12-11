/** Production UI, genuine command-replayed departures, plus one explicit
 * authored-terrain geometry fixture. No campaign acquisition is asserted. */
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
import { approachCanopyForCarryV262, walkCanopyActorV262, idleCanopyInputV262 as idle } from '../tests/helpers/canopy-carry-route-v262.mjs';
const root = resolve(import.meta.dirname, '..'), hash = bytes => createHash('sha256').update(bytes).digest('hex');
const output = resolve(root, 'production/freeroam-continuation-v266/canopy/browser');
const attempt = resolve(output, new Date().toISOString().replaceAll(':', '-')); await mkdir(attempt, { recursive: true });
const temporary = await mkdtemp(join(tmpdir(), 'yautja-canopy-navigation-v266-'));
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
  throw new Error('V266 Canopy UI timeout: ' + label);
}
async function capture(name) {
  const path = resolve(attempt, name + '.jpg'); await page.screenshot({ path, fullPage: true, type: 'jpeg', quality: 85 });
  captures.push({ path: relative(root, path), sha256: hash(await readFile(path)) });
}
async function close() { await browser?.close(); browser = null; page = null; global.gc?.(); }
async function open(scenario, storageState) {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/yautja-v266-browser/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1, ...(storageState ? { storageState } : {}) });
  page = await context.newPage(); page.on('pageerror', error => errors.push(String(error)));
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1));
  await page.goto('http://127.0.0.1:' + server.address().port + '/qa-canopy-navigation-v266/?scenario=' + scenario);
}
try {
  const seedFile = resolve(temporary, 'seed.cjs');
  await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as C from './app/game/systems/homeworldCanopyCarryV262';
export * as I from './app/game/systems/homeworldInstancesV241';
export * as R from './app/game/systems/homeworldRoadNetworkV237';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
export {defaultSave} from './app/game/save';
export {createMobilityLedger} from './app/game/systems/mobility/ledger';
export {emptyMobilityLevels} from './app/game/systems/mobility/catalogue';` }, bundle: true, platform: 'node', format: 'cjs', minify: true,
    outfile: seedFile, plugins: [plugin], logLevel: 'silent' }); stop();
  const api = createRequire(import.meta.url)(seedFile), owner = '2026-12-11T00:00:00.000Z';
  const campaign = api.defaultSave(owner); campaign.appearance.bodyMorphId = 'classic';
  campaign.loadout.weaponIds = ['wristblades', 'plasma-caster'];
  campaign.profile.rankId = 'blooded'; campaign.profile.honor = 300;
  campaign.mobilityV1 = api.createMobilityLedger(owner); campaign.mobilityV1.circulationPermit = true;
  campaign.mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 83, energy: 67,
    distance: 0, bond: 0, upgrades: api.emptyMobilityLevels() });
  const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
    canopyCarryVersion: 262, canopyFlightVersion: 264, canopyEquipmentVersionV265: 265, instancesVersion: 241, rulesVersion: 2, companionMotionVersion: 246 };
  const baseline = api.CP.createTraversalBaselineV236(campaign, { modelId: 'canopy_glider', isMount: false }, versions); assert.ok(baseline);
  assert.equal(baseline.setup.canopyCarryBackBlockedV262, false);
  const makeRecord = () => { const record = approachCanopyForCarryV262(api.W, api.C, baseline.setup, baseline);
    record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 75); return record; };
  const checkpoint = (record, scenario, target) => {
    const value = { ...api.CP.newTraversalCheckpointV236(baseline, 'v266-canopy-' + scenario + '-run', 'v266-canopy-' + scenario + '-lease', owner),
      segments: record.segments, navigationV239: { version: 239, target, interrupted: null } };
    assert.equal(api.CP.validTraversalCheckpointV236(value), true, scenario + ' checkpoint');
    assert.deepEqual(api.CP.resumeTraversalCheckpointV236(value).state, record.state);
    return value;
  };
  const wide = makeRecord(), wideTarget = { x: wide.state.x + 300, y: wide.state.y, label: 'Voie large de contrôle' };
  const entry = api.I.instanceEntrancesV241().find(entry => entry.id === 'capital-clan-heart'), threshold = makeRecord();
  walkCanopyActorV262(threshold, entry.approach); walkCanopyActorV262(threshold, entry);
  assert.equal(api.C.canopyCarryActionV262(threshold.state).available, true);
  const road = api.R.roadNetworkRoutesV237().find(road => road.id === 'v237-foot-trail-storm-chain');
  const a = road.points[0], b = road.points[1], origin = { x: a.x + (b.x - a.x) * .2, y: a.y + (b.y - a.y) * .2 };
  const narrowTarget = { x: a.x + (b.x - a.x) * .8, y: a.y + (b.y - a.y) * .8, label: road.label };
  const seeds = {
    wide: { kind: 'recorded', scenario: 'wide', title: 'passage contrôlé avec le harnais', appearance: campaign.appearance,
      checkpoint: checkpoint(wide, 'wide', wideTarget) },
    threshold: { kind: 'recorded', scenario: 'threshold', title: 'poser avant le seuil', appearance: campaign.appearance,
      checkpoint: checkpoint(threshold, 'threshold', { x: entry.x, y: entry.y, label: entry.label }) },
    narrow: { kind: 'geometry', scenario: 'narrow', title: 'passage piéton refusé au Canopy', appearance: campaign.appearance,
      resume: { runId: 'v266-geometric-scene-only', state: { ...wide.state, ...origin, heading: Math.atan2(narrowTarget.y - origin.y, narrowTarget.x - origin.x) },
        setup: baseline.setup, segments: [], navigationV239: { version: 239, target: narrowTarget, interrupted: null } } },
  };
  await writeFile(resolve(attempt, 'seeds.json'), JSON.stringify(seeds, null, 2) + '\n');
  await build({ absWorkingDir: root, entryPoints: ['tests/browser/canopy-navigation-v266.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', minify: true, outfile: resolve(temporary, 'ui.js'), plugins: [plugin], logLevel: 'silent' }); stop();
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'), path = url.pathname;
    if (path === '/qa-canopy-navigation-v266/') { res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><meta charset="utf-8"><title>Canopy · guidage et passages</title><link rel="stylesheet" href="/ui.css"><style>body{margin:0;font:14px system-ui}canvas{max-width:100%}</style><div id="root"></div><script src="/ui.js"></script>'); return; }
    if (path === '/ui.js' || path === '/ui.css') { res.setHeader('content-type', path.endsWith('.js') ? 'text/javascript' : 'text/css'); createReadStream(resolve(temporary, path.slice(1))).pipe(res); return; }
    if (path === '/seed.json') { const seed = seeds[url.searchParams.get('scenario') ?? 'wide'];
      if (!seed) { res.writeHead(404); res.end(); return; } res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(seed)); return; }
    const bytes = readPublicAssetV252(root, path); if (!bytes) { if (path.startsWith('/game/')) assets.set(path, { status: 404 }); res.writeHead(404); res.end(); return; }
    assets.set(path, { status: 200, bytes: bytes.length, sha256: hash(bytes) });
    res.setHeader('content-type', ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  }); await new Promise(done => server.listen(0, '127.0.0.1', done));
  const readyArt = async () => { const data = await observe(); return data && Number(data.canvas.playerLayersV246) > 0
    && data.canvas.playerLayersV246 === data.canvas.playerLayersReadyV246; };
  await open('wide'); await until(async () => await readyArt() && (await observe()).host.canopyRouteClearanceV266 === 'clear', 'recorded wide route');
  let observed = await observe(); assert.equal(observed.host.traversalRoute, 'ready'); assert.ok(Number(observed.canvas.traversalRoutePoints) >= 2);
  assert.match(await page.locator('[data-canopy-carry-guidance-v265]').innerText(), /contrôlé avec l’encombrement/);
  checks.push({ id: 'recorded-wide-route-has-carry-diagnostic-and-real-line', observed }); await capture('01-wide-carried-route');
  await page.getByRole('button', { name: /^Pause/ }).click({ force: true }); await advance(32);
  const saved = await page.evaluate(() => ({ checkpoint: window.canopyNavigationUiV266.checkpoint(), state: window.canopyNavigationUiV266.recorded() }));
  observed = await observe(); assert.equal(saved.state.tick, Number(observed.host.openWorldTick));
  assert.equal(JSON.stringify(saved.checkpoint).includes('canopyRouteV266'), false, 'diagnostic stays volatile');
  const storageState = await page.context().storageState(); await close();
  await open('wide', storageState); await until(async () => !!(await observe()), 'fresh browser replay', false);
  const restored = await page.evaluate(() => ({ checkpoint: window.canopyNavigationUiV266.checkpoint(), state: window.canopyNavigationUiV266.recorded() }));
  assert.deepEqual(restored.state, saved.state); assert.deepEqual(restored.checkpoint.navigationV239, saved.checkpoint.navigationV239);
  assert.notEqual(restored.checkpoint.leaseId, saved.checkpoint.leaseId);
  await until(async () => await readyArt() && (await observe()).host.canopyRouteClearanceV266 === 'clear', 'recomputed carry diagnostic');
  checks.push({ id: 'fresh-browser-exact-replay-and-recomputed-unsaved-diagnostic', stateSha256: hash(JSON.stringify(restored.state)) });
  const carryButton = () => page.locator('[data-open-world-control="canopy-carry-v262"]');
  await carryButton().focus(); await carryButton().press('Enter');
  await until(async () => { const data = await observe(); return data?.host.canopyPossessionV262 === 'parked' && data.host.canopyGestureV262 === ''; }, 'real placement on wide route');
  observed = await observe(); assert.equal(observed.host.canopyRouteClearanceV266, '');
  assert.equal(await page.locator('[data-canopy-carry-guidance-v265]').count(), 0);
  assert.equal(Number(observed.host.transportEnergy), 67); assert.equal(Number(observed.host.transportCondition), 83);
  checks.push({ id: 'real-placement-clears-carry-diagnostic-without-resource-change', observed }); await capture('02-placed-pedestrian-route'); await close();

  await open('narrow'); await until(async () => await readyArt() && (await observe()).host.canopyRouteClearanceV266 === 'blocked', 'authored trail diagnostic');
  observed = await observe(); assert.equal(observed.host.traversalRoute, 'unreachable'); assert.equal(Number(observed.canvas.traversalRoutePoints), 0);
  const refused = await page.locator('[aria-label="Guidage de traversée"]').innerText(); assert.match(refused, /ne laisse pas passer le Canopy/);
  assert.match(await page.locator('main > p').innerText(), /position dédiée/);
  checks.push({ id: 'labelled-geometric-trail-refusal-does-not-draw-a-verified-line', message: refused, observed,
    limitation: 'Dedicated authored-terrain position, not a command-replayed journey from the capital.' });
  await capture('03-narrow-trail-refusal'); await close();

  await open('threshold'); await until(async () => await readyArt() && (await observe()).host.traversalRoute === 'arrived', 'recorded threshold arrival');
  observed = await observe(); assert.equal(observed.host.canopyRouteClearanceV266, 'clear');
  const arrival = await page.locator('[aria-label="Guidage de traversée"]').innerText();
  assert.match(arrival, /Poser le Canopy/); assert.equal(arrival.includes('utilise E'), false);
  assert.equal(await carryButton().isEnabled(), true);
  checks.push({ id: 'recorded-threshold-arrival-names-placement-before-entry', message: arrival, observed }); await capture('04-threshold-placement-instruction');
  await carryButton().focus(); await carryButton().press('Enter');
  await until(async () => { const data = await observe(); return data?.host.canopyPossessionV262 === 'parked' && data.host.canopyGestureV262 === ''; }, 'threshold placement');
  observed = await observe(); assert.equal(observed.host.canopyRouteClearanceV266, '');
  assert.match(await page.locator('[aria-label="Guidage de traversée"]').innerText(), /utilise E/);
  checks.push({ id: 'actual-threshold-placement-restores-pedestrian-entry-guidance', observed });

  for (const [path, expected] of Object.entries(sources)) assert.equal(hash(await readFile(resolve(root, path))), expected, 'source changed during recipe: ' + path);
  assert.deepEqual(errors, []); assert.ok([...assets.values()].every(row => row.status === 200));
  const report = { status: 'PASS', checks, captures, sources, assets: Object.fromEntries(assets), errors,
    browserVersion: browser.version(), limitations: ['Isolated QA ownership; no acquisition or user campaign claim.',
      'Wide route, pickup and threshold approach are replayed from native commands. Browser placement, pause and fresh-context reload use production UI/storage.',
      'The refused trail scene is explicitly a dedicated geometry fixture. Native movement refusal is separately tested by canopy-navigation-v266.test.mjs.',
      'No full-game build, deployment, global FPS measurement, new art or artistic certification.'] };
  await writeFile(resolve(attempt, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(output, 'latest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: checks.length, captures: captures.length, assets: assets.size, attempt }));
} catch (error) {
  await writeFile(resolve(attempt, 'failure.json'), JSON.stringify({ status: 'FAIL', error: String(error), checks, captures, sources,
    assets: Object.fromEntries(assets), errors, lastObserved: page ? await observe().catch(() => null) : null }, null, 2) + '\n'); throw error;
} finally { await close(); if (server) await new Promise(done => server.close(done)); stop(); await rm(temporary, { recursive: true, force: true }); }
