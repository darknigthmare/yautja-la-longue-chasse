/** Production Reserve components and persistence, real browser inputs.
 * Campaign prerequisites and played pre-browser checkpoints are declared;
 * no actor, result or field is patched by this recipe. Not a GameClient test. */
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
const out = path.resolve(process.env.RESERVE_RETURN_QA_OUTPUT ?? path.join(root, 'outputs/reserve-return-v4'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString();
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
const preparation = JSON.parse((await execFile(process.execPath, ['scripts/qa-reserve-return-worker-v4.mjs'], { cwd: root, maxBuffer: 32 * 1024 * 1024 })).stdout);
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-return-v4.fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {}, assetFailures = [], changedSources = [];
for (const name of new Set(['scripts/qa-reserve-return-browser-v4.mjs', 'scripts/qa-reserve-return-worker-v4.mjs',
  'tests/helpers/reserve-intake-campaign-v1.mjs', 'tests/helpers/reserve-rescue-campaign-v1.mjs', 'tests/helpers/reserve-hunt-driver-v2.mjs', 'tests/helpers/homeworld-scene-ssr-v78.mjs', 'package.json', 'package-lock.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
const bundled = new Map(bundle.outputFiles.map(file => { const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents]; }));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Dépose du groupe et retour individuel</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}button{cursor:pointer}button:disabled{cursor:default}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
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
const observe = () => page.evaluate(() => window.__reserveReturnQaV4());
const field = () => page.locator('[data-reserve-managed-field]');
const fieldState = () => field().evaluate(node => ({ ...node.dataset }));
async function screenshot(name) {
  const file = scenario + '-' + name + '.jpg';
  await page.screenshot({ path: path.join(out, file), quality: 85, type: 'jpeg', fullPage: false }); screenshots.push(file);
}
async function open(name, viewport, seed, reduce = false) {
  scenario = name;
  browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}), headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion ??= browser.version();
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  await page.addInitScript(saved => {
    if (!localStorage.getItem('reserve-return-qa-v4')) {
      localStorage.setItem('reserve-return-qa-v4', JSON.stringify(saved.save));
      localStorage.setItem('reserve-return-qa-v4-context', JSON.stringify(saved.context));
    }
  }, { save: seed.save, context: seed.context });
  await page.goto(url + (reduce ? '?reduce' : ''), { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForFunction(() => !!window.__reserveReturnQaV4);
}
async function close() {
  try { if (page && !page.isClosed()) traces.push({ scenario, ...(await observe()) }); }
  finally { await browser?.close(); browser = null; context = null; page = null; }
}
async function pause() {
  await page.getByRole('button', { name: 'Mettre la chasse en pause', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'true');
}
async function resume() {
  await page.getByRole('button', { name: /^(Continuer le déploiement|Reprendre la chasse)$/ }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false');
}
async function launch() {
  await page.getByRole('button', { name: 'Préparer le départ →', exact: true }).click();
  await page.getByRole('button', { name: /^Engager la chasse/ }).click();
  await field().waitFor({ state: 'visible', timeout: 90000 }); await field().scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false', null, { timeout: 90000 });
}
async function deploymentGeometry() {
  return page.evaluate(() => {
    const root = document.querySelector('[data-reserve-deployment-v1]');
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    return { scene: rect(root), hiddenCount: Number(root.dataset.deploymentCalloutHiddenCount), focus: root.dataset.deploymentFocusActor,
      callouts: [...root.querySelectorAll('[data-deployment-callout]')].map(node => ({ id: node.dataset.deploymentCallout,
        ...rect(node), text: node.textContent, font: Number.parseFloat(getComputedStyle(node).fontSize) })),
      protectedUi: [...root.querySelectorAll('[data-deployment-ui]')].map(node => ({ id: node.dataset.deploymentUi, ...rect(node) })),
      cutouts: [...root.querySelectorAll('[data-deployment-obscures-focus]')].map(node => ({ actor: node.closest('[data-deployment-actor]')?.dataset.deploymentActor,
        focus: node.dataset.deploymentObscuresFocus, overlap: Number(node.dataset.deploymentFocusOverlap),
        cutout: node.querySelector('[data-deployment-focus-cutout]')?.getAttribute('points') })),
      player: rect(root.querySelector('[data-deployment-kind="player"] [data-hunter-rig]')) };
  });
}
const overlaps = (a, b) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > .5
  && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > .5;
function verifyComposition(measure) {
  geometry.push({ scenario, ...measure });
  check('Player remains the cinematic focus', measure.focus === 'player');
  check('Screen labels keep a readable size', measure.callouts.length >= 2 && measure.callouts.every(label => label.font >= 10));
  check('Every displayed label stays inside the scene', measure.callouts.every(label => label.x >= measure.scene.x - 1
    && label.y >= measure.scene.y - 1 && label.x + label.width <= measure.scene.x + measure.scene.width + 1
    && label.y + label.height <= measure.scene.y + measure.scene.height + 1));
  check('Displayed labels do not overlap one another', measure.callouts.every((label, index) => measure.callouts.slice(index + 1).every(other => !overlaps(label, other))));
  check('Labels leave the heading, package and controls readable', measure.callouts.every(label => measure.protectedUi.every(ui => !overlaps(label, ui))));
  check('Player label is preserved when the scene is crowded', measure.callouts.some(label => label.id === 'player'));
  check('Overlapping transports protect only the focused silhouette', measure.cutouts.some(item => item.focus === 'player' && item.overlap > 0 && item.cutout));
}
let held = new Set();
async function apply(input = {}) {
  const keys = new Set();
  if (input.move < 0) keys.add('ArrowLeft'); if (input.move > 0) keys.add('ArrowRight');
  if (input.moveY < 0) keys.add('ArrowUp'); if (input.moveY > 0) keys.add('ArrowDown');
  if (input.interact || input.extract || input.rescue) keys.add('KeyE'); if (input.jump) keys.add('Space');
  for (const key of held) if (!keys.has(key)) await page.keyboard.up(key);
  for (const key of keys) if (!held.has(key)) await page.keyboard.down(key);
  held = keys;
}
async function walkBack({ reviewAtShuttle = false } = {}) {
  let reviewed = false;
  for (let i = 0; i < 250; i++) {
    if (await page.locator('[data-reserve-hunt-debrief]').count()) { await apply(); return; }
    const input = await page.evaluate(() => window.__reserveReturnPilotV4());
    if (input.extract && reviewAtShuttle && !reviewed) {
      await apply();
      await page.locator('[data-reserve-return-review="field"]').waitFor();
      const bounds = await page.locator('[data-reserve-control="interact"]').boundingBox();
      check('Mobile return dossier leaves the embark control inside the viewport', !!bounds && bounds.y >= 0
        && bounds.y + bounds.height <= page.viewportSize().height + 1);
      await screenshot('shuttle-after-rescue'); reviewed = true;
    }
    await apply(input); await page.waitForTimeout(70);
  }
  throw new Error('The physical return did not finish through browser inputs.');
}
try {
  for (const [name, viewport, reduce] of [['group-desktop', { width: 1440, height: 900 }, false], ['group-mobile', { width: 390, height: 844 }, true]]) {
    await open(name, viewport, preparation.group, reduce); await launch();
    const launchState = await observe(), manifest = launchState.save.reserveHuntV1.active.presentationV1;
    check('Group launch commits three prey, two acolytes, one hound and the player package', launchState.save.reserveHuntV1.active.prey.length === 3
      && launchState.save.reserveHuntV1.active.supports.length === 3 && manifest.acolytes.length === 2);
    await page.waitForFunction(() => document.querySelector('[data-deployment-kind="player"]')?.dataset.deploymentPhase === 'braking'
      && document.querySelector('[data-deployment-kind="player"] [data-deployment-transport]')?.dataset.deploymentOpening === '1', null, { timeout: 60000 });
    verifyComposition(await deploymentGeometry()); await screenshot('group-parachutes');
    await pause();
    const paused = await fieldState(); await page.waitForTimeout(180);
    check('Crowded deployment still pauses on its canonical tick', (await fieldState()).fieldTick === paused.fieldTick);
    await page.reload({ waitUntil: 'networkidle', timeout: 90000 });
    await field().waitFor();
    check('Reload preserves the committed group appearance without relaunching', (await fieldState()).fieldPaused === 'true'
      && JSON.stringify((await observe()).save.reserveHuntV1.active.presentationV1) === JSON.stringify(manifest));
    await resume();
    await page.getByRole('button', { name: 'Passer le déploiement', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false');
    await pause();
    check('Group handoff retains the same run and three support identities', (await observe()).save.reserveHuntV1.active.runId === launchState.save.reserveHuntV1.active.runId
      && (await observe()).save.reserveHuntV1.active.supports.map(actor => actor.id).join(',') === launchState.save.reserveHuntV1.active.supports.map(actor => actor.id).join(','));
    await close();
  }
  await open('return-missing-desktop', { width: 1440, height: 900 }, preparation.abandon);
  await field().waitFor();
  const warning = page.locator('[data-reserve-return-review="pause"]');
  check('Pause names the downed ally before any extraction input', await warning.locator('[data-return-risk-id="karhek"]').isVisible());
  await resume();
  await page.locator('[data-reserve-return-review="field"]').waitFor();
  check('Shuttle warning states the actual missing-ally consequence', (await page.locator('[data-reserve-return-review="field"]').textContent()).toLowerCase().includes('manquant'));
  const original = (await observe()).save.reserveHuntV1.active.presentationV1;
  await screenshot('shuttle-warning');
  // A short real hold, followed by release, must leave the player free to rescue.
  const startTick = Number((await fieldState()).fieldTick); await apply({ extract: true });
  await page.waitForFunction(tick => Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick) >= tick + 10, startTick);
  await apply(); await pause();
  check('Releasing the embark hold keeps the hunt and injured ally available', (await observe()).save.reserveHuntV1.active.phase === 'hunt'
    && (await observe()).save.reserveHuntV1.active.supports[0].status === 'down');
  await resume(); await apply({ extract: true });
  await page.locator('[data-reserve-hunt-debrief]').waitFor(); await apply();
  const missingResult = await observe();
  check('Missing outcome matches the durable roster and report', missingResult.save.expeditionRoster.members.find(member => member.id === 'karhek').availability === 'missing'
    && missingResult.save.reserveHuntV1.history[0].missingAllyIds.includes('karhek')
    && await page.locator('[data-reserve-debrief-support-id="karhek"]').getAttribute('data-return-outcome') === 'missing');
  check('Return shows the same frozen hunter and committed equipment', JSON.stringify(missingResult.save.reserveHuntV1.active.presentationV1) === JSON.stringify(original)
    && await page.locator('[data-reserve-debrief-player] [data-hunter-rig]').count() === 1
    && await page.locator('[data-reserve-hunt-debrief] [data-reserve-equipment-manifest]').count() === 1);
  await screenshot('individual-debrief');
  await page.reload({ waitUntil: 'networkidle', timeout: 90000 });
  await page.locator('[data-reserve-hunt-debrief]').waitFor();
  check('Confirmed debrief reload does not settle the hunt a second time', (await observe()).save.reserveHuntV1.history.length === 1
    && (await observe()).save.reserveHuntV1.history[0].runId === missingResult.save.reserveHuntV1.history[0].runId);
  const beforeArchive = await page.evaluate(() => localStorage.getItem('reserve-return-qa-v4'));
  await page.evaluate(() => { window.__reserveReturnRejectNextV4 = true; });
  await page.getByRole('button', { name: /^Archiver et préparer/ }).click();
  await page.locator('[data-reserve-write-pending]').waitFor();
  const refused = await observe();
  check('Refused archive preserves the confirmed debrief and durable bytes', beforeArchive === await page.evaluate(() => localStorage.getItem('reserve-return-qa-v4'))
    && !!refused.save.reserveHuntV1.active && !refused.commands.at(-1).persisted);
  await page.locator('[data-reserve-write-retry]').click();
  await page.waitForFunction(() => !window.__reserveReturnQaV4().save.reserveHuntV1.active);
  const archived = await observe();
  check('Archive retry persists the same command exactly once without a duplicate report', JSON.stringify(archived.commands.at(-1).command) === JSON.stringify(refused.commands.at(-1).command)
    && archived.commands.at(-1).persisted && archived.save.reserveHuntV1.history.length === 1);
  await close();

  await open('return-rescued-mobile', { width: 390, height: 844 }, preparation.injured, true);
  await field().waitFor(); await resume();
  await page.locator('[data-reserve-rescue-hud]').waitFor();
  // Hold a real touch pointer on the production rescue control; the recipe
  // declares touch emulation and does not claim a physical phone was used.
  const control = await page.locator('[data-reserve-control="interact"]').boundingBox(); assert(control);
  const touch = await context.newCDPSession(page), point = { x: control.x + control.width / 2, y: control.y + control.height / 2, id: 1 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.rescueTarget !== 'karhek', null, { timeout: 15000 });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pause();
  check('Touch rescue stabilizes the actual acolyte through recorded frames', (await observe()).save.reserveHuntV1.active.hybrid.rescue.stabilizedIds.includes('karhek'));
  await screenshot('rescued-before-return');
  await resume(); await walkBack({ reviewAtShuttle: true });
  const rescued = await observe(), support = page.locator('[data-reserve-debrief-support-id="karhek"]');
  check('Successful rescue is visibly distinguished from an abandonment', await support.getAttribute('data-return-outcome') === 'rescued'
    && await support.getAttribute('data-recovering') === 'true');
  check('Rescued debrief corresponds to extracted support, recovering roster and no missing ally', rescued.save.reserveHuntV1.active.supports[0].status === 'extracted'
    && rescued.save.expeditionRoster.members.find(member => member.id === 'karhek').availability === 'recovering'
    && rescued.save.reserveHuntV1.history[0].missingAllyIds.length === 0);
  check('Acolyte debrief renders its frozen rig', await support.locator('[data-hunter-rig]').count() === 1);
  await support.scrollIntoViewIfNeeded(); await screenshot('rescued-debrief');
  check('Mobile debrief has no horizontal page overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await close();
  check('No browser page errors', errors.length === 0);
  check('Every requested native resource was served', missing.length === 0 && assetFailures.length === 0);
} catch (error) {
  failure = { message: error.message, stack: error.stack };
  if (page && !page.isClosed()) await screenshot('failure').catch(() => undefined);
  process.exitCode = 1;
} finally {
  await close().catch(() => undefined); server.close();
  for (const [file, digest] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, file))) !== digest) changedSources.push(file);
  if (changedSources.length) { failure ??= { message: 'Sources changed during the browser recipe.' }; process.exitCode = 1; }
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), status: failure ? 'failed' : 'passed',
    gitHead, worktreeStatus, scope: 'Production Reserve console/field, crowded cinematic composition, individual return warnings and durable debrief. Declared campaign prerequisites; actual writer and keyboard/touch inputs. Not GameClient, a physical phone, artistic fidelity or a performance qualification.',
    preparation: Object.fromEntries(Object.entries(preparation).map(([name, value]) => [name, value.preparation])),
    browserVersion, viewports: [{ width: 1440, height: 900 }, { width: 390, height: 844 }], checks, errors, missing,
    screenshots, geometry, sourceHashes, assetHashes, assetOrigins, bundleHashes, changedSources, assetFailures, failure }, null, 2));
  await fs.writeFile(path.join(out, 'played-traces.json'), JSON.stringify({ preparation, traces }, null, 2));
  console.log(JSON.stringify({ status: failure ? 'failed' : 'passed', checks: checks.length, out, failure }));
}
