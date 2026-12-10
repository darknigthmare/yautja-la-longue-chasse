/** Real UI input on the production Reserve panel/field. This recipe does not
 * mount GameClient or assert artistic fidelity. Audio calls reach GameAudio's
 * real Web Audio graph; traces observe delegation and do not replace playback. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { build, stop as stopBundler } from 'esbuild';
import { createServer } from 'node:http';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url)), execFile = promisify(execFileCallback);
const out = path.resolve(process.env.RESERVE_EXPANSE_QA_OUTPUT ?? path.join(root, 'production/reserve-expanse-v3-20261211'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString();
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short', '--untracked-files=no', '--', 'app/game/Reserve*', 'app/game/systems/reserveHunt*'], { cwd: root })).stdout.trim();
const preparation = JSON.parse((await execFile(process.execPath, ['scripts/qa-reserve-expanse-worker-v3.mjs'], { cwd: root, maxBuffer: 32 * 1024 * 1024 })).stdout);
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-presentation-v3.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*', '/assets/*'], alias: { react: path.join(root, 'node_modules/react'), 'react-dom': path.join(root, 'node_modules/react-dom') }, define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {}, assetFailures = [], changedSources = [];
for (const name of new Set(['scripts/qa-reserve-expanse-browser-v3.mjs', 'scripts/qa-reserve-expanse-worker-v3.mjs',
  'tests/helpers/reserve-intake-campaign-v1.mjs', 'tests/helpers/homeworld-scene-ssr-v78.mjs', 'package.json', 'package-lock.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
const bundled = new Map(bundle.outputFiles.map(file => { const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents]; }));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Grands territoires et insertion stratosphérique</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}button{cursor:pointer}button:disabled{cursor:default}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const assetCache = new Map(); let readers = 0; const queue = [];
async function nativeAsset(url) {
  assert(/^\/(?:game|assets)\/[a-zA-Z0-9._/-]+$/.test(url) && !url.includes('..'), 'native resource path');
  if (assetCache.has(url)) return assetCache.get(url);
  const task = (async () => {
    let bytes, origin;
    try { bytes = await fs.readFile(path.join(root, 'public', url)); origin = 'worktree'; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (readers >= 3) await new Promise(resolve => queue.push(resolve)); else readers++;
      try { bytes = (await execFile('git', ['show', `${gitHead}:public${url}`], { cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 })).stdout; origin = 'git:' + gitHead; }
      finally { const next = queue.shift(); if (next) next(); else readers--; }
    }
    assetHashes[url] = hash(bytes); assetOrigins[url] = origin; return bytes;
  })();
  assetCache.set(url, task); return task;
}
const server = createServer(async (request, response) => {
  const url = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (url === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (url === '/qa-audio-manifest.json') { response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ schemaVersion: 1, version: 'qa-original-synthesis-only', entries: [] })); return; }
  if (bundled.has(url)) { response.writeHead(200, { 'Content-Type': mime[path.extname(url)] }); response.end(bundled.get(url)); return; }
  try { const bytes = await nativeAsset(url); response.writeHead(200, { 'Content-Type': mime[path.extname(url)] ?? 'application/octet-stream' }); response.end(bytes); }
  catch (error) { assetFailures.push({ url, message: error.message }); response.writeHead(404); response.end('Missing native resource'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`, checks = [], errors = [], missing = [], screenshots = [], traces = [], geometry = [];
let browser, context, page, scenario, failure, browserVersion;
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
const observe = () => page.evaluate(() => window.__reservePresentationQaV3());
const field = () => page.locator('[data-reserve-managed-field]');
const fieldState = () => field().evaluate(node => ({ ...node.dataset }));
async function screenshot(name) { const file = scenario + '-' + name + '.jpg'; await page.screenshot({ path: path.join(out, file), quality: 92, type: 'jpeg', fullPage: false }); screenshots.push(file); }
async function open(name, viewport, query = '') {
  scenario = name;
  browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}), headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion ??= browser.version();
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: query.includes('reduce') ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message, stack: error.stack }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  await page.addInitScript(saved => { if (!localStorage.getItem('reserve-presentation-qa-v3')) localStorage.setItem('reserve-presentation-qa-v3', JSON.stringify(saved)); }, preparation.save);
  await page.goto(url + query, { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForFunction(() => !!window.__reservePresentationQaV3);
}
async function close() {
  try {
    if (page && !page.isClosed()) { const state = await observe(); traces.push({ scenario, audio: state.audio, commands: state.commands, save: state.save }); }
  } finally { await browser?.close(); browser = null; context = null; page = null; }
}
async function launch() {
  await page.getByRole('button', { name: 'Préparer le départ →', exact: true }).click();
  await page.getByRole('button', { name: /^Engager la chasse/ }).click();
  await field().waitFor({ state: 'visible', timeout: 90000 });
  await field().scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false', null, { timeout: 90000 });
  const state = await observe();
  check('UI departure freezes a presentation manifest', !!state.save.reserveHuntV1.active.presentationV1);
  check('Departure is committed once through the writer', state.commands.filter(item => item.command.type === 'launch' && item.persisted).length === 1);
}
async function pause() {
  await page.getByRole('button', { name: 'Mettre la chasse en pause', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'true');
}
async function resume() {
  await page.getByRole('button', { name: /^(Continuer le déploiement|Reprendre la chasse)$/ }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false');
}
const deploymentSnapshots = [];
async function shot(name) {
  const snapshot = await fieldState();
  deploymentSnapshots.push({ name, scenario, ...snapshot, stratosphere: await page.locator('[data-reserve-stratosphere-v3]').evaluateAll(nodes => nodes.map(node => ({ ...node.dataset,
    ship: node.querySelector('[data-stratosphere-ship]')?.dataset.stratosphereShip,
    actors: [...node.querySelectorAll('[data-stratosphere-actor]')].map(actor => ({ ...actor.dataset })) }))) });
  await screenshot(name);
}
try {
  await open('desktop', { width: 1440, height: 960 });
  check('Modern clan preparation is mounted', await page.locator('[data-reserve-console-version="3"]').count() === 1);
  check('Four current large territories are available', (await observe()).view.worlds.length === 4
    && (await observe()).view.worlds.every(world => world.id.endsWith('-expanse-v3')));
  await screenshot('menu');
  const menuBounds = await page.locator('[data-reserve-console-version="3"]').boundingBox();
  check('Desktop console remains inside the viewport', menuBounds.x >= -1 && menuBounds.x + menuBounds.width <= 1441);
  await launch();
  await page.locator('[data-reserve-stratosphere-v3="bay"]').waitFor({ state: 'visible' });
  const manifest = (await observe()).save.reserveHuntV1.active.deploymentV1;
  check('New departure uses the current large territory', (await observe()).save.reserveHuntV1.active.worldId === 'vharuun-expanse-v3');
  check('Exterior depicts the actual departure ship', await page.locator('[data-stratosphere-ship]').getAttribute('data-stratosphere-ship') === (await observe()).save.reserveHuntV1.active.shipId);
  await shot('stratosphere-ship');
  await page.waitForFunction(() => [...document.querySelectorAll('[data-stratosphere-actor]')].filter(node => node.dataset.stratospherePhase === 'freefall').length >= 2);
  await shot('prey-freefall');
  await page.waitForFunction(() => document.querySelector('[data-reserve-stratosphere-v3]')?.dataset.reserveStratosphereV3 === 'clouds');
  await shot('prey-clouds');
  check('All frozen prey are visible during their actual fall', (await page.locator('[data-stratosphere-actor]').count()) === manifest.events.filter(event => event.kind === 'prey').length);
  await page.waitForFunction(() => document.querySelector('[data-reserve-stratosphere-v3]')?.dataset.stratosphereGroup === 'hunters'
    && document.querySelector('[data-stratosphere-actor="player"]')?.dataset.stratospherePhase === 'freefall', null, { timeout: 60000 });
  await shot('hunters-cargo-freefall');
  const falling = await page.locator('[data-stratosphere-actor]').evaluateAll(nodes => nodes.map(node => node.dataset.stratosphereActor));
  check('The player, declared acolyte and one equipment crate fall from the ship', manifest.events.filter(event => event.kind !== 'prey').every(event => falling.includes(event.id)));
  await page.waitForFunction(() => document.querySelector('[data-deployment-kind="player"]')?.dataset.deploymentPhase === 'braking'
    && document.querySelector('[data-deployment-kind="player"] [data-deployment-transport]')?.dataset.deploymentOpening === '1'
    && !document.querySelector('[data-reserve-stratosphere-v3]'), null, { timeout: 60000 });
  await shot('hunter-parachute');
  const canopy = await page.locator('[data-deployment-kind="player"]').evaluate(node => {
    const rig = node.querySelector('[data-hunter-rig]').getBoundingClientRect();
    const sail = node.querySelector('[data-deployment-transport="parachute"] path').getBoundingClientRect();
    return { rig: { x: rig.x, y: rig.y, width: rig.width, height: rig.height }, sail: { x: sail.x, y: sail.y, width: sail.width, height: sail.height } };
  });
  geometry.push({ scenario, canopy });
  check('The open parachute clears the actual hunter rig', canopy.sail.y + canopy.sail.height < canopy.rig.y);
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false', null, { timeout: 60000 });
  await shot('surface-arrival');
  const beforeMove = await fieldState();
  await page.locator('[data-reserve-terrain-viewport]').focus();
  await page.keyboard.down('d'); await page.waitForTimeout(1200); await page.keyboard.up('d');
  const moved = await fieldState();
  check('Real keyboard input moves the hunter after surface handoff', Math.hypot(Number(moved.fieldX) - Number(beforeMove.fieldX), Number(moved.fieldY) - Number(beforeMove.fieldY)) > 70);
  await pause();
  const paused = await fieldState();
  const checkpoint = (await observe()).save.reserveHuntV1.active;
  await page.waitForTimeout(300);
  check('Pause freezes expanded terrain simulation', (await fieldState()).fieldTick === paused.fieldTick);
  await page.reload({ waitUntil: 'networkidle', timeout: 90000 });
  await field().waitFor({ state: 'visible' });
  const reload = await observe();
  check('Reload preserves the exact large-terrain position and frozen manifest', reload.save.reserveHuntV1.active.player.x === checkpoint.player.x
    && reload.save.reserveHuntV1.active.player.y === checkpoint.player.y
    && JSON.stringify(reload.save.reserveHuntV1.active.deploymentV1) === JSON.stringify(checkpoint.deploymentV1));
  check('Reload requires explicit resume', (await fieldState()).fieldPaused === 'true');
  await resume();
  await shot('resumed-terrain');
  await close();

  await open('mobile', { width: 390, height: 844 }, '?reduce');
  await screenshot('menu');
  check('Mobile console does not overflow horizontally', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await launch();
  await page.locator('[data-reserve-stratosphere-v3="bay"]').waitFor({ state: 'visible' });
  await shot('stratosphere-ship');
  await page.waitForFunction(() => document.querySelector('[data-reserve-stratosphere-v3]')?.dataset.reserveStratosphereV3 === 'freefall');
  await shot('freefall-reduced-motion');
  await page.getByRole('button', { name: 'Passer le déploiement', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false');
  const skipped = await observe();
  check('Skip commits once to the real writer and hands over to hunt', skipped.commands.filter(item => item.command.type === 'deployment-skip' && item.persisted).length === 1
    && (await fieldState()).fieldPhase === 'hunt');
  await shot('surface-arrival');
  const bounds = await field().boundingBox();
  check('Mobile field fits viewport width', bounds.x >= -1 && bounds.x + bounds.width <= 391);
  await close();
  check('No browser page errors', errors.length === 0);
  check('All requested native resources were served', missing.length === 0 && assetFailures.length === 0);
} catch (error) {
  failure = { message: error.message, stack: error.stack };
  if (page && !page.isClosed()) await screenshot('failure').catch(() => undefined);
  process.exitCode = 1;
} finally {
  await close().catch(() => undefined);
  server.close();
  for (const [file, digest] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, file))) !== digest) changedSources.push(file);
  if (changedSources.length) { failure ??= { message: 'Sources changed during the browser recipe.' }; process.exitCode = 1; }
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), status: failure ? 'failed' : 'passed',
    gitHead, worktreeStatus, scope: 'Production Reserve menu, large-terrain UI launch, ship exterior, native falling manifest, parachutes, surface handoff, keyboard movement and persisted reload. GameClient and external reference fidelity are outside this recipe.',
    fixture: preparation.fixture, preparation: preparation.preparation, browserVersion, viewports: [{ width: 1440, height: 960 }, { width: 390, height: 844 }],
    checks, errors, missing, screenshots, geometry, deploymentSnapshots, sourceHashes, assetHashes, assetOrigins, bundleHashes, changedSources, assetFailures, failure }, null, 2));
  await fs.writeFile(path.join(out, 'played-traces.json'), JSON.stringify(traces, null, 2));
  console.log(JSON.stringify({ status: failure ? 'failed' : 'passed', checks: checks.length, out, failure }));
}
