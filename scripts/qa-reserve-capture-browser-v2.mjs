/** Mounted production capture/Reserve components with physical keyboard and
 * pointer input. The observation hook only returns copied runtime fields.
 * GameClient navigation is not mounted or claimed by this browser recipe. */
import { chromium } from 'playwright-core';
import { build, stop as stopBundler } from 'esbuild';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const reactRoot = await fs.realpath(path.dirname(require.resolve('react/package.json')));
const reactDomRoot = await fs.realpath(path.dirname(require.resolve('react-dom/package.json')));
const nativeImagePath = await fs.realpath(require.resolve('next/dist/client/image-component'));
const dependencyBindings = {
  mode: 'root-react-singleton-with-native-next-image',
  react: { root: reactRoot, version: require('react/package.json').version, modules: [] },
  reactDom: { root: reactDomRoot, version: require('react-dom/package.json').version, modules: [] },
  nextImage: { module: nativeImagePath, version: require('next/package.json').version },
};
assert.equal(dependencyBindings.react.version, dependencyBindings.reactDom.version, 'the native renderer and its React have matching versions');
const out = path.resolve(process.env.RESERVE_CAPTURE_QA_OUTPUT ?? path.join(root, 'outputs/reserve-capture-v2'));
const startedAt = new Date().toISOString(), KEY = 'reserve-capture-qa-v2', execFile = promisify(execFileCallback);
const workerPath = path.join(root, 'scripts/qa-reserve-capture-worker-v2.mjs');
async function runQaWorker(kind, input = null) {
  const { stdout, stderr } = await new Promise((resolve, reject) => {
    const child = execFileCallback(process.execPath, [workerPath, kind], { cwd: root, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(error); else resolve({ stdout, stderr });
    });
    child.stdin.on('error', error => { if (error.code !== 'EPIPE') reject(error); });
    child.stdin.end(JSON.stringify(input));
  });
  if (stderr) process.stderr.write(stderr);
  const value = JSON.parse(stdout); assert.equal(value.version, 1); assert.equal(value.kind, kind); return value;
}
await fs.mkdir(out, { recursive: true });
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
// execFile resolves only after the preparation process has exited. Its native
// Canvas and SSR graphs are gone before esbuild allocates its browser graph.
const preparation = await runQaWorker('prepare');
const { ready, controls, fixture } = preparation;
console.log('READY: real clan foundation and personal V161 ship; owned netgun is an explicit prerequisite');

const observationMarker = '    const fixedStep = 1 / 60;';
const observationHook = `    window.__reserveCaptureMountsV2 = (window.__reserveCaptureMountsV2 ?? 0) + 1;
    window.__reserveCaptureObserveV2 = () => ({alive, assetsReady: assetsLoaded, paused: game.paused,
      phase: game.phase, elapsed: game.elapsed, opening: openingActive,
      viewport: {width: VIEW_WIDTH, height: VIEW_HEIGHT}, camera: {x: game.cameraX, y: game.cameraY ?? 0},
      player: {x:game.player.x,y:game.player.y,width:game.player.width,height:game.player.height,
        health:game.player.health,facing:game.player.facing,grounded:game.player.grounded},
      target: (() => { const actor = game.enemies.find(enemy => enemy.id === game.reserveCaptureV2?.config.actorId);
        return actor ? {id:actor.id,x:actor.x,y:actor.y,width:actor.width,height:actor.height,health:actor.health,
          maxHealth:actor.maxHealth,alive:actor.alive,active:actor.active,restrainedUntil:actor.restrainedUntil} : null; })(),
      capture: game.reserveCaptureV2 ? structuredClone(game.reserveCaptureV2) : null,
      ship: game.dropShip ? {...game.dropShip} : null, extraction: {...game.world.extraction},
      gear: game.arsenal.slots.map(({slotIndex,gearId,charges,maxCharges,cooldownRemainingSeconds}) => ({slotIndex,gearId,charges,maxCharges,cooldownRemainingSeconds})),
      inputs: {keyboard:[...input.keyboardHeld],touch:[...input.touchHeld],gamepad:[...input.gamepadHeld],pressed:[...input.pressed]}
    });
`;
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-capture-v2.fixture.tsx'], bundle: true, write: false,
  outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  // A shared workspace may link Next from another checkout. Its native Image
  // must use the same React dispatcher as the mounted fixture's renderer.
  alias: { react: reactRoot, 'react-dom': reactDomRoot },
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-components-and-read-only-observation', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
    builder.onLoad({ filter: /[/\\]HuntCanvas\.tsx$/ }, async args => {
      assert.equal(path.resolve(args.path), path.join(root, 'app/game/HuntCanvas.tsx'));
      const contents = await fs.readFile(args.path, 'utf8');
      assert.equal(contents.split(observationMarker).length, 2, 'one native read-only observation point');
      return { contents: contents.replace(observationMarker, observationHook + observationMarker), loader: 'tsx', resolveDir: path.dirname(args.path) };
    });
  } }] });
await stopBundler();
for (const [packageName, binding] of [['react', dependencyBindings.react], ['react-dom', dependencyBindings.reactDom]]) {
  const marker = '/node_modules/' + packageName + '/';
  binding.modules = Object.keys(bundle.metafile.inputs).map(name => path.resolve(root, name)).filter(name => name.includes(marker)).sort();
  assert.ok(binding.modules.length > 0, 'the real ' + packageName + ' modules are present in the browser graph');
  assert.ok(binding.modules.every(name => name.startsWith(binding.root + path.sep)),
    'every ' + packageName + ' import, including native next/image, shares the root package');
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, assetHashes = {}, assetOrigins = {}, bundleHashes = {};
for (const name of new Set(['scripts/qa-reserve-capture-browser-v2.mjs', 'scripts/qa-reserve-capture-worker-v2.mjs', 'tests/helpers/reserve-capture-runtime-v2.mjs',
  'tests/helpers/reserve-intake-campaign-v1.mjs', 'tests/helpers/homeworld-scene-ssr-v78.mjs',
  'package.json', 'package-lock.json', 'tsconfig.json', ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
}
const bundled = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Capture physique et largage</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}button{cursor:pointer}button:disabled{cursor:default}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const publicRoot = path.join(root, 'public'), changedAssets = [], changedSources = [], assetFailures = [], assetCache = new Map();
let gitReaders = 0; const gitQueue = [];
async function nativeAsset(pathname, fresh = false) {
  // HuntCanvas also preloads this registered Skinner image when reduced gore is off.
  assert((/^\/game\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes('..'))
    || pathname === '/assets/comics/spiderman-skinner/human-face-mask.png', 'only original game resource paths are served');
  const file = path.resolve(publicRoot, '.' + pathname);
  assert(file.startsWith(publicRoot + path.sep), 'asset path stays within public');
  if (!fresh && assetCache.has(pathname)) return assetCache.get(pathname);
  const read = async () => {
    try { const bytes = await fs.readFile(file); return { bytes, origin: 'worktree' }; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (gitReaders >= 3) await new Promise(resolve => gitQueue.push(resolve));
      else gitReaders++;
      try {
        const { stdout } = await execFile('git', ['show', `${gitHead}:public${pathname}`], { cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 });
        return { bytes: stdout, origin: 'git:' + gitHead };
      } finally { const next = gitQueue.shift(); if (next) next(); else gitReaders--; }
    }
  };
  const result = read(); if (!fresh) assetCache.set(pathname, result); return result;
}
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (bundled.has(pathname)) { response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] }); response.end(bundled.get(pathname)); return; }
  try {
    const { bytes, origin } = await nativeAsset(pathname), digest = hash(bytes);
    if (assetHashes[pathname] && assetHashes[pathname] !== digest) changedAssets.push(pathname);
    assetHashes[pathname] ??= digest; assetOrigins[pathname] ??= origin;
    response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] ?? 'application/octet-stream' }); response.end(bytes);
  } catch (error) { assetFailures.push({ pathname, error: String(error.message ?? error) }); response.writeHead(404); response.end('Missing native asset'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const shared = await fs.statfs('/dev/shm').catch(() => null), sharedAvailableBytes = shared ? shared.bavail * shared.bsize : null;
const useSharedMemory = sharedAvailableBytes !== null && sharedAvailableBytes >= 256 * 1024 * 1024;
const browserOptions = { ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}),
  ...(useSharedMemory ? { ignoreDefaultArgs: ['--disable-dev-shm-usage'] } : {}), headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] };
const checks = [], errors = [], missing = [], receipts = [], screenshots = [], inputs = [], deploymentVisibility = [], browserProcesses = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); console.log('PASS ' + name); };
let browser, browserVersion = null, activeBrowserProcess, context, page, scenario, trace = [], down = new Set(), failure = null, pendingCheckpoint = null, skipReference = null;
const read = () => page.evaluate(() => window.__reserveCaptureQaV2());
const runtime = () => page.evaluate(() => window.__reserveCaptureObserveV2?.() ?? null);
const field = () => page.evaluate(() => ({ ...document.querySelector('[data-reserve-managed-field]')?.dataset }));
async function open(name, checkpoint, viewport, query = '') {
  assert(!browser && !context, 'the previous scenario closes its entire Chromium process before the next launch');
  scenario = name; trace = []; down = new Set();
  // The independent scenarios share only JSON checkpoints. A fresh process
  // releases the native Canvas assets before the mobile Reserve scene starts.
  const launch = { scenario: name, launchStartedAt: new Date().toISOString(), launchedAt: null, closedAt: null, disconnectedAt: null, pageCrashedAt: null };
  browserProcesses.push(launch); activeBrowserProcess = launch;
  browser = await chromium.launch(browserOptions);
  launch.launchedAt = new Date().toISOString(); launch.version = browser.version(); browserVersion ??= launch.version;
  browser.on('disconnected', () => { launch.disconnectedAt = new Date().toISOString(); });
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: query.includes('reduce') ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on('crash', () => { launch.pageCrashedAt = new Date().toISOString(); });
  page.on('pageerror', error => errors.push({ scenario: name, error: error.message }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  await page.addInitScript(({ key, saved }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, saved); }, { key: KEY, saved: JSON.stringify(checkpoint) });
  await page.goto(url + query, { waitUntil: 'networkidle', timeout: 60000 }); await page.bringToFront();
  await page.waitForFunction(() => !!window.__reserveCaptureQaV2); assert.deepEqual((await read()).save, checkpoint);
  check(name + ': the played campaign reopens unchanged', true);
}
async function screenshot(name, locator) {
  if (locator) await locator.scrollIntoViewIfNeeded();
  const file = name + '.jpg'; await page.screenshot({ path: path.join(out, file), quality: 85 }); screenshots.push(file);
}
async function visibleDeploymentBody(actorSelector, screenshotName, requireParachute = false) {
  await page.locator('[data-reserve-deployment-v1]').scrollIntoViewIfNeeded();
  const selector = actorSelector + ' [data-deployment-body]';
  await page.locator(selector).waitFor({ state: 'visible' });
  const handle = await page.waitForFunction(({ selector, requireParachute }) => {
    const body = document.querySelector(selector), sequence = document.querySelector('[data-reserve-deployment-v1]');
    if (!body || !sequence || body.closest('[hidden]')) return null;
    const style = getComputedStyle(body), rect = body.getBoundingClientRect(), frame = sequence.getBoundingClientRect();
    if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) === 0 || rect.width <= 0 || rect.height <= 0) return null;
    const left = Math.max(rect.left, frame.left, 0), top = Math.max(rect.top, frame.top, 0);
    const right = Math.min(rect.right, frame.right, innerWidth), bottom = Math.min(rect.bottom, frame.bottom, innerHeight);
    if (right <= left || bottom <= top) return null;
    const actor = body.closest('[data-deployment-actor]');
    let canopy = null;
    if (requireParachute) {
      const transport = body.querySelector('svg[data-deployment-transport="parachute"][data-deployment-canopy-open="true"]');
      if (!transport || Number(transport.dataset.deploymentOpening) !== 1 || actor.dataset.deploymentPhase !== 'braking') return null;
      // The outer group applies the native focus mask; the inner group opens
      // the canopy. Measure its filled cloth after both actual transforms.
      const cloth = transport.querySelector(':scope > g > g > path:first-child');
      if (!cloth || Number(getComputedStyle(transport).opacity) <= 0 || getComputedStyle(cloth).visibility !== 'visible') return null;
      const rect = cloth.getBoundingClientRect();
      const left = Math.max(rect.left, frame.left, 0), top = Math.max(rect.top, frame.top, 0);
      const right = Math.min(rect.right, frame.right, innerWidth), bottom = Math.min(rect.bottom, frame.bottom, innerHeight);
      if (rect.width <= 0 || rect.height <= 0 || right <= left || bottom <= top) return null;
      canopy = { opening: Number(transport.dataset.deploymentOpening),
        bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        intersection: { x: left, y: top, width: right - left, height: bottom - top,
          fraction: (right - left) * (bottom - top) / (rect.width * rect.height) } };
    }
    return { actorId: actor.dataset.deploymentActor, kind: actor.dataset.deploymentKind, phase: actor.dataset.deploymentPhase,
      tick: Number(sequence.dataset.deploymentTick),
      body: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      sequence: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
      viewport: { width: innerWidth, height: innerHeight },
      intersection: { x: left, y: top, width: right - left, height: bottom - top,
        fraction: (right - left) * (bottom - top) / (rect.width * rect.height) }, canopy };
  }, { selector, requireParachute });
  const observed = await handle.jsonValue(); await handle.dispose();
  deploymentVisibility.push({ screenshot: screenshotName + '.jpg', ...observed });
  check(screenshotName + ': the actual body intersects both the sequence and browser viewport', observed.intersection.width > 0 && observed.intersection.height > 0);
  if (requireParachute) check(screenshotName + ': the fully opened airborne canopy itself intersects the sequence and browser viewport',
    observed.canopy?.opening === 1 && observed.canopy.intersection.width > 0 && observed.canopy.intersection.height > 0);
}
async function reload(query = '') {
  trace.push(...await page.evaluate(() => window.__reserveCaptureTraceV2 ?? []));
  const before = (await read()).save;
  await page.goto(url + query, { waitUntil: 'networkidle', timeout: 60000 }); await page.waitForFunction(() => !!window.__reserveCaptureQaV2);
  assert.deepEqual((await read()).save, before); down.clear(); return before;
}
async function close() {
  trace.push(...await page.evaluate(() => window.__reserveCaptureTraceV2 ?? []));
  receipts.push({ scenario, trace, finalSave: (await read()).save, primary: await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY) });
  await closeBrowser();
}
async function closeBrowser() {
  const closingContext = context, closingBrowser = browser, launch = activeBrowserProcess;
  context = null; page = null; browser = null; activeBrowserProcess = null;
  try { if (closingContext) await closingContext.close(); }
  finally {
    if (closingBrowser) await closingBrowser.close();
    if (launch) launch.closedAt = new Date().toISOString();
  }
}
async function fault(mode, command) {
  await page.evaluate(({ mode, command }) => { window.__reserveCaptureFaultV2 = mode; window.__reserveCaptureFaultCommandV2 = command; }, { mode, command });
}
async function keys(desired = []) {
  const next = new Set(desired);
  for (const key of down) if (!next.has(key)) await page.keyboard.up(key);
  for (const key of next) if (!down.has(key)) await page.keyboard.down(key);
  down = next;
}
async function nativeReady() {
  await page.waitForFunction(() => window.__reserveCaptureObserveV2?.().assetsReady === true, null, { timeout: 60000 });
  const briefing = page.getByRole('button', { name: 'Passer le briefing', exact: true });
  if (await briefing.isVisible()) await briefing.click();
  if ((await runtime()).paused) await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.locator('canvas.hunt-canvas').focus();
  await page.waitForFunction(() => window.__reserveCaptureObserveV2?.().paused === false);
}
async function driveCapture(goal, budget = 60000) {
  const started = Date.now();
  while (Date.now() - started < budget) {
    const current = await runtime();
    assert(current, 'the real mounted Canvas remains observable');
    if (goal === 'secure' && current.capture?.secure || goal === 'return' && current.phase === 'finished') { await keys(); return; }
    assert.equal(current.alive, true); assert.equal(current.paused, false); assert(current.player.health > 0, 'the hunter survives through ordinary restraint');
    const actor = current.target, p = current.player, x = p.x + p.width / 2, y = p.y + p.height / 2;
    const desired = [], pressed = [];
    if (!current.capture.secure) {
      assert(actor?.alive && actor.health > 0, 'the captured creature is still alive');
      const targetX = actor.x + actor.width / 2, targetY = actor.y + actor.height / 2;
      const reach = Math.hypot(Math.max(actor.x, Math.min(actor.x + actor.width, x)) - x, Math.max(actor.y, Math.min(actor.y + actor.height, y)) - y);
      if (actor.restrainedUntil > current.elapsed && current.capture.net && reach <= 145) pressed.push(controls.interact);
      else if (Math.abs(targetX - x) > 65) desired.push(targetX > x ? controls.moveRight : controls.moveLeft);
      const slot = current.gear.find(slot => slot.gearId === 'netgun');
      if ((!current.capture.net || actor.restrainedUntil <= current.elapsed) && Math.hypot(targetX - x, targetY - y) < 400 && slot.charges > 0 && slot.cooldownRemainingSeconds === 0) {
        desired.push(controls.aim);
        const bounds = await page.locator('canvas.hunt-canvas').boundingBox(); assert(bounds);
        await page.mouse.move(bounds.x + (targetX - current.camera.x) / current.viewport.width * bounds.width,
          bounds.y + (targetY - current.camera.y) / current.viewport.height * bounds.height);
        pressed.push(slot.slotIndex === 0 ? controls.useGearOne : controls.useGearTwo);
      }
    } else if (Math.abs(x - current.extraction.x) > 55) desired.push(x < current.extraction.x ? controls.moveRight : controls.moveLeft);
    else if (current.ship?.phase === 'hover') pressed.push(controls.interact);
    if (pressed.length || desired.join() !== [...down].join()) inputs.push({ scenario, elapsed: current.elapsed, held: desired, pressed, player: { x: p.x, y: p.y }, capture: current.capture });
    await keys(desired); for (const key of pressed) await page.keyboard.press(key);
    await page.waitForTimeout(50);
  }
  await keys(); throw new Error('Physical capture route timed out: ' + JSON.stringify(await runtime()));
}
async function pauseNative() {
  await keys(); await page.keyboard.press(controls.pause);
  await page.waitForFunction(() => window.__reserveCaptureObserveV2?.().paused === true);
}
async function openStasis() {
  const step = page.locator('nav[aria-label="Étapes de préparation"] button').nth(1);
  if (await step.getAttribute('aria-current') !== 'step') await step.click();
  await page.getByRole('group', { name: 'Origine des proies', exact: true }).waitFor();
}
async function prepareDeployment() {
  await openStasis();
  await page.getByRole('button', { name: 'Ajouter à la chasse', exact: true }).click();
  await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
  await page.getByLabel('Avance accordée aux proies', { exact: true }).selectOption('0');
  await page.getByLabel('Secteur de largage des proies', { exact: true }).selectOption('near');
  await page.getByRole('button', { name: 'Préparer le départ →', exact: true }).click();
  await page.getByRole('button', { name: /^Engager la chasse/ }).click();
  await page.locator('[data-reserve-deployment-v1]').waitFor();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false', null, { timeout: 60000 });
}
async function pauseDeployment() {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'true');
}
async function resumeDeployment() {
  await page.getByRole('button', { name: (await field()).fieldDeploymentActive === 'true' ? 'Continuer le déploiement' : 'Reprendre la chasse', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false');
}
async function selectedProfile(profile) {
  await page.getByLabel('Rechercher une proie', { exact: true }).fill(profile.name);
  await page.locator(`[data-capture-profile="${profile.id}"]`).click();
}

try {
  await open('desktop-physical-capture-and-full-airdrop', ready.save, { width: 1440, height: 900 });
  const catalogue = (await read()).catalogue;
  const excluded = catalogue.find(profile => profile.eligibility === 'excluded' && /nomme-/.test(profile.definitionId)) ?? catalogue.find(profile => profile.eligibility === 'excluded');
  assert(excluded, 'the audited catalogue exposes an excluded named or protected individual');
  await selectedProfile(excluded);
  check('desktop: an excluded individual remains inspectable with a disabled departure and explicit reason',
    !excluded.available && !!excluded.reason && await page.locator('[data-capture-expedition-launch]').isDisabled());
  await screenshot('desktop-excluded-profile');
  const prey = catalogue.find(profile => profile.source === fixture.source && profile.definitionId === fixture.definitionId);
  assert(prey?.available); await selectedProfile(prey);
  const primaryBefore = await page.evaluate(key => localStorage.getItem(key), KEY);
  await fault('quota-next', 'start'); await page.locator('[data-capture-expedition-launch]').click();
  await page.locator('[data-capture-expedition-retry]').waitFor();
  check('desktop: refused departure preserves the campaign and locks the return while the same command waits',
    await page.evaluate(key => localStorage.getItem(key), KEY) === primaryBefore && !(await read()).save.reserveCaptureExpeditionV2
      && await page.locator('[data-capture-expedition-back]').isDisabled());
  await page.locator('[data-capture-expedition-retry]').click(); await nativeReady();
  const startTrace = (await page.evaluate(() => window.__reserveCaptureTraceV2)).filter(entry => entry.command.type === 'start');
  assert.equal(startTrace.length, 2); assert.deepEqual(startTrace[0].command, startTrace[1].command);
  check('desktop: exact departure retry creates one owned native expedition', !startTrace[0].persisted && startTrace[1].persisted);
  await driveCapture('secure');
  await page.getByText('Capture sécurisée · retour avec la prise', { exact: true }).waitFor();
  check('desktop: the capture objective guides the carried individual toward the actual extraction on the left',
    await page.getByText(/La balise de la navette est à gauche\./).isVisible());
  await screenshot('desktop-real-filet-secured', page.locator('canvas.hunt-canvas')); await pauseNative();
  const carried = await runtime(), carriedSave = (await read()).save;
  check('desktop: real movement, net-slot input and hand-reach interaction secure the living native creature',
    !!carried.capture.net && !!carried.capture.secure && carried.target.alive && carried.target.health > 0
      && carried.gear.find(slot => slot.gearId === 'netgun').charges < carried.gear.find(slot => slot.gearId === 'netgun').maxCharges);
  await reload(); await nativeReady(); await pauseNative();
  const resumed = await runtime();
  assert.deepEqual(resumed.capture, carried.capture);
  check('desktop: reload restores the same carried identity, net proof and consumed charges',
    (await read()).save.reserveCaptureExpeditionV2.config.sourceRunId === carriedSave.reserveCaptureExpeditionV2.config.sourceRunId
      && resumed.gear.find(slot => slot.gearId === 'netgun').charges === carried.gear.find(slot => slot.gearId === 'netgun').charges);
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click(); await page.locator('canvas.hunt-canvas').focus();
  await driveCapture('return');
  await page.waitForFunction(() => window.__reserveCaptureQaV2().save.reserveCaptureExpeditionV2?.status === 'terminal');
  const terminal = (await read()).save;
  check('desktop: physical return supplies a native boarding proof and a body/charge report before settlement',
    !!terminal.reserveCaptureExpeditionV2.pendingDelivery && terminal.reserveCaptureExpeditionV2.returnReportV2?.physicallyExtracted === true);
  assert.deepEqual(terminal.missionProgress, ready.save.missionProgress); assert.equal(terminal.profile.honor, ready.save.profile.honor);
  assert.equal(terminal.profile.clanMarks, ready.save.profile.clanMarks);
  check('desktop: the dedicated sortie grants no model-mission completion, honor or marks', true);
  await screenshot('desktop-physical-return'); await page.locator('[data-capture-expedition-settle]').click();
  await page.waitForFunction(() => window.__reserveCaptureQaV2().save.reserveCaptureExpeditionV2?.status === 'settled');
  pendingCheckpoint = (await read()).save;
  await page.locator('[data-capture-expedition-back]').click();
  await openStasis();
  const pending = (await read()).view.intake.pending, captureId = pending.captureId;
  check('desktop: settlement queues one identified individual without admitting it automatically',
    ((await read()).view.intake.pendingCaptures ?? [(await read()).view.intake.pending]).filter(Boolean).length === 1 && (await read()).view.captives.length === 0);
  await page.locator(`[data-reserve-intake-admit="${captureId}"]`).click();
  check('desktop: admission consumes that source and creates exactly one matching stasis occupant',
    (await read()).view.captives.length === 1 && (await read()).view.captives[0].id === captureId && !(await read()).view.intake.pending);
  await prepareDeployment();
  const manifest = (await read()).save.reserveHuntV1.active.deploymentV1;
  check('desktop: the manifest contains the real captive, real loadout crate and player, without invented supports',
    manifest.events.filter(event => event.kind === 'prey').map(event => event.id).join() === captureId
      && manifest.events.filter(event => event.kind === 'cargo').length === 1 && manifest.events.filter(event => event.kind === 'player').length === 1
      && manifest.events.filter(event => event.kind === 'support').length === (await read()).save.reserveHuntV1.active.supports.length);
  await visibleDeploymentBody('[data-deployment-kind="prey"][data-deployment-phase="freefall"]', 'desktop-prey-freefall');
  await screenshot('desktop-prey-freefall', page.locator('[data-reserve-deployment-v1]')); await pauseDeployment();
  const pausedTick = (await field()).fieldTick; await page.waitForTimeout(350);
  check('desktop: pausing freezes the deployment clock', (await field()).fieldTick === pausedTick);
  await resumeDeployment(); await visibleDeploymentBody('[data-deployment-kind="prey"][data-deployment-phase="braking"]', 'desktop-prey-braking');
  await screenshot('desktop-prey-braking');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'true');
  const blurTick = (await field()).fieldTick; await page.waitForTimeout(350);
  check('desktop: native blur handling freezes the same airborne sequence', (await field()).fieldTick === blurTick);
  await reload('?reserve');
  check('desktop: mid-air reload preserves the frozen timeline and manifest', (await field()).fieldTick === blurTick
    && (await field()).fieldPaused === 'true' && JSON.stringify((await read()).save.reserveHuntV1.active.deploymentV1) === JSON.stringify(manifest));
  await resumeDeployment();
  await visibleDeploymentBody('[data-deployment-kind="cargo"][data-deployment-phase="braking"]', 'desktop-cargo-parachute', true);
  await screenshot('desktop-cargo-parachute'); await pauseDeployment();
  // During the V3 dissolve, the terrain and orbital cameras render the same crate.
  // Require one native image per active shot, both tied to the sole manifest event.
  const cargoId = manifest.events.find(event => event.kind === 'cargo').id;
  const cargoArt = '[data-deployment-native-art="/game/clan-war/v240/terrain/mission-cargo-crate-ground.png"]';
  const cargoViews = await page.evaluate(({ cargoId, cargoArt }) => {
    const ground = document.querySelectorAll('[data-deployment-kind="cargo"]');
    const orbital = document.querySelectorAll('[data-reserve-stratosphere-v3][data-stratosphere-group="hunters"]');
    const orbitCargo = document.querySelectorAll('[data-stratosphere-kind="cargo"]');
    return ground.length === 1 && ground[0].dataset.deploymentActor === cargoId
      && ground[0].querySelectorAll(cargoArt).length === 1
      && orbital.length <= 1 && orbitCargo.length === orbital.length
      && (!orbital.length || (orbital[0].contains(orbitCargo[0]) && orbitCargo[0].dataset.stratosphereActor === cargoId
        && orbitCargo[0].querySelectorAll(cargoArt).length === 1))
      && document.querySelectorAll(cargoArt).length === 1 + orbital.length;
  }, { cargoId, cargoArt });
  check('desktop: the equipped loadout crate opens its parachute before the hunter lands',
    cargoViews && Number((await field()).fieldTick) < manifest.events.find(event => event.kind === 'player').landTick);
  await resumeDeployment();
  await visibleDeploymentBody('[data-deployment-kind="player"][data-deployment-phase="braking"]', 'desktop-hunter-parachute', true);
  await screenshot('desktop-hunter-parachute'); await pauseDeployment(); await resumeDeployment();
  await visibleDeploymentBody('[data-deployment-kind="player"][data-deployment-phase="landed"]', 'desktop-hunter-landing-ready');
  check('desktop: player contact keeps the preparation interval before granting control', (await field()).fieldDeploymentActive === 'true');
  await screenshot('desktop-hunter-landing-ready'); await pauseDeployment(); await resumeDeployment();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldDeploymentActive === 'false');
  await screenshot('desktop-handoff-field'); await pauseDeployment();
  const deployed = (await read()).save.reserveHuntV1.active;
  assert.deepEqual(deployed.loadout.weaponIds, manifest.loadout.weaponIds); assert.deepEqual(deployed.loadout.gearIds, manifest.loadout.gearIds);
  check('desktop: the native hunter takes control with the same captured individual and equipment', deployed.prey[0].id === captureId && deployed.tick >= manifest.readyTick);
  await close();

  await open('mobile-readback-reduced-motion-and-skip', pendingCheckpoint, { width: 390, height: 844 }, '?reserve&reduce');
  await openStasis();
  const mobileId = (await read()).view.intake.pending.captureId;
  const mobileCard = page.locator(`[data-reserve-intake-capture="${mobileId}"]`);
  await mobileCard.waitFor(); await mobileCard.scrollIntoViewIfNeeded();
  const mobileCardBounds = await mobileCard.boundingBox();
  check('mobile: the real pending capture fits the viewport', !!mobileCardBounds && mobileCardBounds.x >= -1
    && mobileCardBounds.x + mobileCardBounds.width <= 391 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await fault('readback-next', 'admit-capture'); await page.locator('[data-reserve-intake-admit]').click();
  await page.locator('[data-reserve-write-retry]').waitFor();
  const primaryWrites = await page.evaluate(key => window.__reserveCaptureWritesV2.filter(write => write.key === key).length, KEY);
  const durable = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
  check('mobile: failed readback retains the visible source while the primary already contains its single admitted captive',
    (await read()).view.intake.pending.captureId === mobileId && durable.reserveHuntV1.captives.filter(captive => captive.id === mobileId).length === 1);
  await page.locator('[data-reserve-write-retry]').click();
  const admissionTrace = await page.evaluate(() => window.__reserveCaptureTraceV2.filter(entry => entry.command.type === 'admit-capture'));
  assert.deepEqual(admissionTrace[0].command, admissionTrace[1].command);
  check('mobile: reconciliation confirms the exact admission without a second primary write', admissionTrace[1].reconciliation === 'confirmed'
    && await page.evaluate(key => window.__reserveCaptureWritesV2.filter(write => write.key === key).length, KEY) === primaryWrites);
  await screenshot('mobile-stasis-after-readback'); await prepareDeployment();
  check('mobile: reduced-motion deployment uses the same canonical manifest and fewer visual movements',
    await page.locator('[data-reserve-deployment-v1]').getAttribute('data-deployment-reduced-motion') === 'true');
  await fault('quota-next', 'field-advance'); await page.getByRole('button', { name: 'Réessayer et reprendre', exact: true }).waitFor();
  const refusedTick = (await field()).fieldTick; await page.waitForTimeout(350);
  check('mobile: refused frame persistence stops the cinematic and keeps its candidate in pause', (await field()).fieldTick === refusedTick && (await field()).fieldPaused === 'true');
  await screenshot('mobile-airdrop-quota-retry'); await page.getByRole('button', { name: 'Réessayer et reprendre', exact: true }).click();
  const advances = await page.evaluate(() => window.__reserveCaptureTraceV2.filter(entry => entry.command.type === 'field-advance'));
  const refusedAdvance = advances.findIndex(entry => !entry.persisted); assert(refusedAdvance >= 0);
  assert.deepEqual(advances[refusedAdvance].command, advances[refusedAdvance + 1].command);
  check('mobile: the same refused input batch is persisted on retry', advances[refusedAdvance + 1].persisted);
  await keys(['ArrowRight', 'KeyJ']); await fault('quota-next', 'deployment-skip'); await page.locator('[data-reserve-deployment-skip]').click();
  await page.getByRole('button', { name: 'Réessayer et reprendre', exact: true }).waitFor();
  const skippedCandidate = await field(), beforeSkipRetry = (await read()).save.reserveHuntV1.active;
  check('mobile: refused skip freezes the exact ready candidate without advancing the durable deployment',
    skippedCandidate.fieldPaused === 'true' && Number(skippedCandidate.fieldTick) === beforeSkipRetry.deploymentV1.readyTick && beforeSkipRetry.tick < beforeSkipRetry.deploymentV1.readyTick);
  await page.getByRole('button', { name: 'Réessayer et reprendre', exact: true }).click();
  const skipTrace = await page.evaluate(() => window.__reserveCaptureTraceV2.filter(entry => entry.command.type === 'deployment-skip'));
  assert.equal(skipTrace.length, 2); assert.deepEqual(skipTrace[0].command, skipTrace[1].command);
  // Capture the confirmed field immediately. The reference process runs once
  // the live context is closed, so its CPU/memory cannot advance this scenario
  // between the handoff and the held-key assertions below.
  skipReference = { before: skipTrace[0].fieldBefore, actual: (await read()).save.reserveHuntV1.active,
    firstPersisted: skipTrace[0].persisted, retryPersisted: skipTrace[1].persisted };
  const standingX = (await field()).fieldX; await page.waitForTimeout(350);
  check('mobile: keys held across skip and retry do not leak movement into the hunt', (await field()).fieldX === standingX);
  await keys(); await keys(['ArrowRight']);
  await page.waitForFunction(x => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldX !== x, standingX);
  await keys();
  check('mobile: a fresh physical press controls the hunter after handoff', (await field()).fieldX !== standingX);
  await screenshot('mobile-reduced-motion-handoff'); await pauseDeployment(); await close();
  const expectedSkip = await runQaWorker('skip', skipReference.before);
  skipReference.expected = expectedSkip.field;
  assert.deepEqual(skipReference.actual, skipReference.expected);
  check('mobile: exact skip retry equals canonical empty-input replay through the entire deployment', !skipReference.firstPersisted && skipReference.retryPersisted);
  check('Both browser scenarios finish without page exceptions', errors.length === 0);
  check('Every requested native asset loads from the worktree or its pinned original Git blob', missing.length === 0);
  for (const [name, expected] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, name))) !== expected) changedSources.push(name);
  for (const [name, expected] of Object.entries(assetHashes)) if (hash((await nativeAsset(name, true)).bytes) !== expected) changedAssets.push(name);
  check('Executed source files and requested original assets remain unchanged during the run', changedSources.length === 0 && changedAssets.length === 0);
} catch (error) {
  failure = error;
  if (page) {
    await page.screenshot({ path: path.join(out, 'failure.jpg'), quality: 85 }).catch(() => {});
    receipts.push({ scenario, failure: String(error), state: await read().catch(() => null), runtime: await runtime().catch(() => null),
      field: await field().catch(() => null), trace: [...trace, ...await page.evaluate(() => window.__reserveCaptureTraceV2 ?? []).catch(() => [])] });
  }
} finally {
  try { await closeBrowser(); } catch (error) { failure ??= error; }
  await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(out, 'played-checkpoints.json'), JSON.stringify({ fixture, ready, pending: pendingCheckpoint }, null, 2));
  await fs.writeFile(path.join(out, 'browser-receipts.json'), JSON.stringify({ receipts, inputs, skipReference, deploymentVisibility }, null, 2));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), status: failure ? 'failed' : 'passed',
    scope: 'Isolated production capture panel, stable HuntCanvas run, stasis console and Reserve field. Real net, securing, return and boarding inputs. Dedicated source reducers and canonical writer; GameClient navigation is not mounted.',
    observation: { mode: 'copied-read-only-native-runtime', marker: observationMarker.trim(), sha256: hash(observationHook) },
    fixture, gitHead, browser: 'Chromium', browserVersion, dependencyBindings,
    browserIsolation: { mode: 'new-process-per-scenario', processes: browserProcesses },
    pureWorkers: { mode: 'short-lived-node-json', script: 'scripts/qa-reserve-capture-worker-v2.mjs', nodeVersion: preparation.nodeVersion },
    sharedMemory: { mode: useSharedMemory ? 'dev-shm' : 'temporary-directory', availableBytesAtLaunch: sharedAvailableBytes },
    viewports: [{ width: 1440, height: 900 }, { width: 390, height: 844 }], checks, errors, missing, screenshots, deploymentVisibility,
    sourceHashes, assetHashes, assetOrigins, bundleHashes, changedSources, changedAssets, assetFailures,
    failure: failure ? { message: failure.message, stack: failure.stack } : null }, null, 2));
}
if (failure) throw failure;
console.log('RESULT ' + path.join(out, 'report.json'));
