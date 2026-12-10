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
const out = path.resolve(process.env.RESERVE_PRESENTATION_QA_OUTPUT ?? path.join(root, 'outputs/reserve-presentation-v3'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString();
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
const preparation = JSON.parse((await execFile(process.execPath, ['scripts/qa-reserve-presentation-worker-v3.mjs'], { cwd: root, maxBuffer: 32 * 1024 * 1024 })).stdout);
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-presentation-v3.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {}, assetFailures = [], changedSources = [];
for (const name of new Set(['scripts/qa-reserve-presentation-browser-v3.mjs', 'scripts/qa-reserve-presentation-worker-v3.mjs',
  'tests/helpers/reserve-intake-campaign-v1.mjs', 'tests/helpers/homeworld-scene-ssr-v78.mjs', 'package.json', 'package-lock.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
const bundled = new Map(bundle.outputFiles.map(file => { const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents]; }));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Paquetage, capture et sons</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}button{cursor:pointer}button:disabled{cursor:default}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const assetCache = new Map(); let readers = 0; const queue = [];
async function nativeAsset(url) {
  assert(/^\/game\/[a-zA-Z0-9._/-]+$/.test(url) && !url.includes('..'), 'native resource path');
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
// The field owns a separate feedback port. Its muted gameplay contacts are
// outside the deployment director and must not be mistaken for replayed drops.
const accepted = state => state.audio.filter(event => event.method === 'play' && event.accepted && typeof event.cue === 'string');
async function screenshot(name) { const file = scenario + '-' + name + '.jpg'; await page.screenshot({ path: path.join(out, file), quality: 85, type: 'jpeg', fullPage: false }); screenshots.push(file); }
async function open(name, viewport, query = '') {
  scenario = name;
  browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}), headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion ??= browser.version();
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: query.includes('reduce') ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message }));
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
try {
  await open('desktop', { width: 1440, height: 900 }, '?catalogue');
  const status = page.locator('[data-capture-availability-filter]'); await status.waitFor();
  await status.selectOption('excluded');
  check('Excluded cards expose their real status', await page.locator('[data-capture-profile-status="excluded"]').count() > 0);
  await page.locator('[data-capture-profile-status="excluded"]').first().click();
  check('Excluded selection cannot launch', await page.locator('[data-capture-expedition-launch]').isDisabled());
  check('Exclusion explanation is visible in the selected record', (await page.locator('[data-capture-selected-status="excluded"] p').first().textContent())?.trim().length > 15);
  await screenshot('exclusions');
  await page.getByRole('searchbox', { name: 'Rechercher une proie' }).fill('aucune-correspondance-qa-83914');
  check('Empty filters remove the old departure action', await page.locator('[data-capture-expedition-launch]').count() === 0);
  await page.getByRole('button', { name: 'Effacer les filtres', exact: true }).click();
  await status.selectOption('conditional');
  check('Hostility conditions remain distinct', await page.locator('[data-capture-profile-status="conditional"]').count() > 0);
  await page.getByRole('button', { name: 'Préparer la réserve', exact: true }).click();
  await launch();
  await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick) >= 55);
  const beforePause = await observe();
  check('Actual Web Audio playback accepted during descent', accepted(beforePause).length > 0);
  await pause();
  const stopped = await fieldState(), stoppedAudio = accepted(await observe()).length;
  await page.waitForTimeout(300);
  check('Pause freezes deployment time', (await fieldState()).fieldTick === stopped.fieldTick);
  check('Pause emits no later one-shots', accepted(await observe()).length === stoppedAudio);
  const checkpoint = (await observe()).save.reserveHuntV1.active;
  await page.reload({ waitUntil: 'networkidle', timeout: 90000 });
  await field().waitFor({ state: 'visible' });
  const reloaded = await observe();
  check('Reload preserves exact frozen appearance and equipment', JSON.stringify(reloaded.save.reserveHuntV1.active.presentationV1) === JSON.stringify(checkpoint.presentationV1));
  check('Reload stays paused without replaying earlier sounds', (await fieldState()).fieldPaused === 'true' && accepted(reloaded).length === 0);
  await resume();
  // Headless Chromium does not model OS tab focus consistently. Exercise the
  // mounted production lifecycle listener with an explicitly declared signal.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'true');
  const blurred = await fieldState(), blurredSounds = accepted(await observe()).length;
  await page.waitForTimeout(300);
  check('A declared blur signal freezes deployment and stops new contacts', (await fieldState()).fieldTick === blurred.fieldTick
    && accepted(await observe()).length === blurredSounds);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  check('A declared focus signal still requires an explicit resume', (await fieldState()).fieldPaused === 'true');
  await resume();
  await page.waitForFunction(() => document.querySelector('[data-reserve-deployment-v1]')?.dataset.deploymentStage === 'cargo', null, { timeout: 60000 });
  await page.locator('[data-reserve-equipment-manifest] summary').click();
  await screenshot('cargo-manifest');
  check('Cargo exposes the committed package', await page.locator('[data-reserve-equipment-manifest] dl').isVisible());
  await page.waitForFunction(() => document.querySelector('[data-deployment-kind="player"]')?.dataset.deploymentPhase === 'braking'
    && document.querySelector('[data-deployment-kind="player"] [data-deployment-transport]')?.dataset.deploymentOpening === '1', null, { timeout: 60000 });
  const opened = await page.locator('[data-deployment-actor]').evaluateAll(nodes => nodes.filter(node => !node.hidden).map(node => {
    const box = target => { const r = target?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null; };
    return { actor: node.dataset.deploymentActor, opening: node.querySelector('[data-deployment-transport]')?.dataset.deploymentOpening,
      rig: box(node.querySelector('[data-hunter-rig]')), transport: box(node.querySelector('[data-deployment-transport]')),
      canopy: box(node.querySelector('[data-deployment-transport="parachute"] path')) };
  }));
  geometry.push({ scenario, actors: opened });
  const playerCanopy = opened.find(actor => actor.actor === 'player');
  check('Fully opened player canopy stays above its own rig', !!playerCanopy?.rig && !!playerCanopy.canopy
    && playerCanopy.canopy.y + playerCanopy.canopy.height < playerCanopy.rig.y);
  await screenshot('hunter-parachute');
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false', null, { timeout: 60000 });
  await pause();
  const landed = await observe();
  check('Natural deployment hands over to the hunt', (await fieldState()).fieldPhase === 'hunt');
  check('Field retains the same presentation manifest', JSON.stringify(landed.save.reserveHuntV1.active.presentationV1) === JSON.stringify(checkpoint.presentationV1));
  check('Opening and landing reach the actual audio graph after reload', accepted(landed).length >= 3);
  check('Natural handoff plays the final contact exactly once', accepted(landed).filter(event => event.cue === 'ready').length === 1);
  await screenshot('field');
  await close();

  await open('mobile', { width: 390, height: 844 }, '?reduce');
  await page.getByRole('navigation', { name: 'Étapes de préparation' }).getByRole('button', { name: /Équipement/ }).click();
  await page.getByRole('button', { name: /^Mains nues/ }).click();
  await launch();
  await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick) >= 50);
  await pause();
  await page.getByRole('button', { name: 'Commandes et réglages', exact: true }).click();
  await page.locator('[data-qa-effects-toggle]').click();
  await page.getByRole('button', { name: 'Fermer les réglages de recette', exact: true }).click();
  const mutedCount = accepted(await observe()).length;
  await resume();
  await page.waitForTimeout(500);
  check('Effects volume zero prevents audible one-shots', accepted(await observe()).length === mutedCount);
  await page.getByRole('button', { name: 'Passer le déploiement', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false');
  await pause();
  const skipped = await observe();
  check('Skip persists one canonical command', skipped.commands.filter(item => item.command.type === 'deployment-skip' && item.persisted).length === 1);
  check('Unarmed field has no rendered armor or mask', await page.locator('[data-reserve-hunter] [data-hunter-rig]').getAttribute('data-armor-equipped') === 'none'
    && await page.locator('[data-reserve-hunter] [data-hunter-rig]').getAttribute('data-mask') === 'off');
  check('Skip does not replay pending descent sounds', accepted(skipped).length === mutedCount);
  await screenshot('unarmed-paused');
  const bounds = await field().boundingBox();
  check('Mobile field fits viewport width', !!bounds && bounds.x >= -1 && bounds.x + bounds.width <= 391);
  await close();

  await open('blades', { width: 1440, height: 900 });
  await page.getByRole('navigation', { name: 'Étapes de préparation' }).getByRole('button', { name: /Équipement/ }).click();
  await page.getByRole('button', { name: /^Lames seules/ }).click();
  await launch();
  await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick) >= 55);
  const beforeSkip = await observe(), skipCount = accepted(beforeSkip).length;
  check('Skip scenario has an enabled mix and accepted descent audio', beforeSkip.save.settings.effectsVolume > 0 && skipCount > 0);
  await page.getByRole('button', { name: 'Passer le déploiement', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false');
  await pause();
  const blades = await observe();
  check('Audible departure skip consumes contacts without replay', accepted(blades).length === skipCount);
  check('Blades-only departure and skipped field share the same frozen presentation', blades.save.reserveHuntV1.active.draft.equipment === 'blades'
    && JSON.stringify(blades.save.reserveHuntV1.active.presentationV1) === JSON.stringify(beforeSkip.save.reserveHuntV1.active.presentationV1));
  check('Blades-only field leaves armor, mask and devices aboard', await page.locator('[data-reserve-hunter] [data-hunter-rig]').getAttribute('data-armor-equipped') === 'none'
    && await page.locator('[data-reserve-hunter] [data-hunter-rig]').getAttribute('data-mask') === 'off'
    && (await page.locator('[data-reserve-equipment-manifest]').textContent()).includes('Lames de poignet'));
  await screenshot('blades-paused');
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
    gitHead, worktreeStatus, scope: 'Production Reserve preparation, capture filters, frozen presentation and synchronized deployment audio; GameClient, the full settings panel and full physical capture are outside this recipe.',
    fixture: preparation.fixture, preparation: preparation.preparation, browserVersion, viewports: [{ width: 1440, height: 900 }, { width: 390, height: 844 }],
    checks, errors, missing, screenshots, geometry, sourceHashes, assetHashes, assetOrigins, bundleHashes, changedSources, assetFailures, failure }, null, 2));
  await fs.writeFile(path.join(out, 'played-traces.json'), JSON.stringify(traces, null, 2));
  console.log(JSON.stringify({ status: failure ? 'failed' : 'passed', checks: checks.length, out, failure }));
}
