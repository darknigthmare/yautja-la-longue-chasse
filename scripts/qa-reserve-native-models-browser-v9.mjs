/** Mounted production capture/Reserve components with physical keyboard and
 * pointer input. The observation hook only returns copied runtime fields.
 * GameClient navigation is not mounted or claimed by this browser recipe. */
import { chromium } from 'playwright-core';
import { build, stop as stopBundler } from 'esbuild';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.resolve(process.env.RESERVE_NATIVE_V9_QA_OUTPUT ?? path.join(root, 'outputs/reserve-native-models-v9'));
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
const worktreeStatus = (await execFile('git', ['status', '--porcelain=v1', '--untracked-files=normal'], { cwd: root })).stdout;
// execFile resolves only after the preparation process has exited. Its native
// Canvas and SSR graphs are gone before esbuild allocates its browser graph.
const preparation = await runQaWorker('prepare');
const { ready, controls } = preparation;
const fixture = { ...preparation.fixture, source: 'isles-fauna-v1', definitionId: 'jaguar',
  note: preparation.fixture.note + ' V9 selects the exact native Isles jaguar profile. Optional art faults affect network requests only.' };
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
const fieldObservationMarker = '  const clear = useCallback(() => {';
const fieldObservationHook = '  window.__reserveNativeFieldV9 = () => structuredClone(field.current);\n';
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-native-models-v9.fixture.tsx'], bundle: true, write: false,
  outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-components-and-read-only-observation', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
    builder.onLoad({ filter: /[/\\]ReserveHuntFieldV2\.tsx$/ }, async args => {
      const contents = await fs.readFile(args.path, 'utf8');
      assert.equal(contents.split(fieldObservationMarker).length, 2, 'one copied read-only Reserve observation point');
      return { contents: contents.replace(fieldObservationMarker, fieldObservationHook + fieldObservationMarker), loader: 'tsx', resolveDir: path.dirname(args.path) };
    });
    builder.onLoad({ filter: /[/\\]HuntCanvas\.tsx$/ }, async args => {
      assert.equal(path.resolve(args.path), path.join(root, 'app/game/HuntCanvas.tsx'));
      const contents = await fs.readFile(args.path, 'utf8');
      assert.equal(contents.split(observationMarker).length, 2, 'one native read-only observation point');
      return { contents: contents.replace(observationMarker, observationHook + observationMarker), loader: 'tsx', resolveDir: path.dirname(args.path) };
    });
  } }] });
await stopBundler();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, assetHashes = {}, assetOrigins = {}, bundleHashes = {};
for (const name of new Set(['scripts/qa-reserve-native-models-browser-v9.mjs', 'scripts/qa-reserve-capture-worker-v2.mjs', 'scripts/lib/qa-reserve-deployment-browser-v1.mjs', 'tests/helpers/reserve-capture-runtime-v2.mjs',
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
const checks = [], errors = [], missing = [], receipts = [], screenshots = [], inputs = [], browserProcesses = [], expectedFaults = [], artTransitions = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); console.log('PASS ' + name); };
let browser, browserVersion = null, activeBrowserProcess, context, page, scenario, trace = [], down = new Set(), failure = null, stasisCheckpoint = null;
const read = () => page.evaluate(() => window.__reserveCaptureQaV2());
const runtime = () => page.evaluate(() => window.__reserveCaptureObserveV2?.() ?? null);
const field = () => page.evaluate(() => ({ ...document.querySelector('[data-reserve-managed-field]')?.dataset }));
const optionalPaths = ['/game/assets/reserve-isles-v9/jaguar-side.png', '/game/assets/reserve-isles-v9/jaguar-quarter.png'];
const requiredPath = '/game/homeworld/v75/landscape-ground-materials-native.png';
let releaseImages = null, requiredBlocked = false;
async function screenshot(name, locator) {
  if (locator) await locator.scrollIntoViewIfNeeded();
  if (locator && await locator.evaluate(node => node instanceof HTMLCanvasElement)) {
    // Export the untouched game surface beneath the DOM pause dialog. This
    // reads actual rendered pixels; it neither hides UI nor changes a frame.
    const data = await locator.evaluate(node => node.toDataURL('image/png'));
    const file = name + '.png';
    await fs.writeFile(path.join(out, file), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
    screenshots.push(file); return;
  }
  const file = name + '.jpg'; await page.screenshot({ path: path.join(out, file), quality: 85 }); screenshots.push(file);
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

async function open(name, checkpoint, viewport, query = '', mode = 'none') {
  assert(!browser && !context, 'each scenario starts in a fresh browser process');
  scenario = name; trace = []; down = new Set(); requiredBlocked = mode === 'required-missing';
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  releaseImages = () => { release(); releaseImages = null; };
  const launch = { scenario, launchedAt: new Date().toISOString(), closedAt: null, disconnectedAt: null, pageCrashedAt: null };
  browserProcesses.push(launch); activeBrowserProcess = launch;
  browser = await chromium.launch(browserOptions); browserVersion ??= browser.version();
  browser.on('disconnected', () => { launch.disconnectedAt = new Date().toISOString(); });
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: query.includes('reduce') ? 'reduce' : 'no-preference' });
  await context.route('**/game/assets/reserve-isles-v9/jaguar-*.png', async route => {
    const pathname = new URL(route.request().url()).pathname;
    if (mode === 'delay') { expectedFaults.push({ scenario: name, pathname, kind: 'delayed', at: new Date().toISOString() }); await delayed; }
    if (mode === 'missing') { await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Intentional V9 optional PNG fault' }); return; }
    await route.continue().catch(() => {});
  });
  await context.route('**' + requiredPath, async route => {
    if (requiredBlocked) await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Intentional required territory fault' });
    else await route.continue();
  });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on('crash', () => { launch.pageCrashedAt = new Date().toISOString(); });
  page.on('pageerror', error => errors.push({ scenario: name, error: error.message }));
  page.on('response', response => {
    if (response.status() < 400) return;
    const pathname = new URL(response.url()).pathname;
    const expected = mode === 'missing' && optionalPaths.includes(pathname) || mode === 'required-missing' && pathname === requiredPath;
    (expected ? expectedFaults : missing).push({ scenario: name, pathname, status: response.status(), expected });
  });
  await page.addInitScript(({ key, saved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
    window.__reserveNativeDrawsV9 = {};
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      const image = args[0], src = image?.src;
      if (typeof src === 'string' && (src.includes('/game/assets/reserve-isles-v9/') || src === window.__reserveNativeJaguarFallbackV9))
        window.__reserveNativeDrawsV9[src] = (window.__reserveNativeDrawsV9[src] ?? 0) + 1;
      return Reflect.apply(draw, this, args);
    };
  }, { key: KEY, saved: JSON.stringify(checkpoint) });
  await page.goto(url + query, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.bringToFront();
  await page.waitForFunction(() => !!window.__reserveCaptureQaV2);
  assert.deepEqual((await read()).save, checkpoint);
  check(name + ': the played checkpoint reopens unchanged', true);
}
async function waitNativeArt(view = null) {
  await page.waitForFunction(view => [...document.querySelectorAll('[data-reserve-art-clip]')]
    .some(node => node.dataset.reserveArtClip.startsWith('isles-v9:jaguar:') && (!view || node.dataset.reserveArtClip.includes(':' + view + ':'))), view);
}
async function waitFallbackArt() {
  await page.waitForFunction(() => [...document.querySelectorAll('[data-reserve-art-fallback]')]
    .some(node => node.dataset.reserveArtFallback === 'native-isles-source-loading' && node.dataset.reserveArtSource === 'procedural'));
}
async function driveField(goal, stop, budget = 60000) {
  const started = Date.now();
  while (Date.now() - started < budget) {
    const current = await field();
    if (stop(current)) { await keys(); return; }
    assert.notEqual(current.fieldPhase, 'incapacitated', 'the real hunter survives the field route');
    assert.equal(current.fieldPaused, 'false', 'the physical field stays active');
    const input = await page.evaluate(goal => window.__reserveNativePilotV9(goal), goal), desired = [];
    if (input.move < 0) desired.push('ArrowLeft'); if (input.move > 0) desired.push('ArrowRight');
    if (input.moveY < 0) desired.push('ArrowUp'); if (input.moveY > 0) desired.push('ArrowDown');
    if (input.jump) desired.push('Space'); if (input.interact || input.capture || input.extract) desired.push('KeyE');
    if (input.attack === 'stun') desired.push('KeyJ');
    if (desired.join() !== [...down].join()) inputs.push({ scenario, fieldTick: current.fieldTick, goal, held: desired });
    await keys(desired); await page.waitForTimeout(50);
  }
  await keys(); throw new Error('Field route timeout: ' + JSON.stringify(await field()));
}
async function finishDeployment() {
  const { waitForReserveDeploymentPauseV1 } = await import('./lib/qa-reserve-deployment-browser-v1.mjs');
  await waitForReserveDeploymentPauseV1(page);
  await resumeDeployment();
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-reserve-managed-field]');
    return node?.dataset.fieldDeploymentActive === 'false' && node.dataset.fieldPaused === 'false' && node.dataset.fieldPhase === 'hunt';
  });
}
async function closeScenario() {
  releaseImages?.(); requiredBlocked = false;
  await close();
}

try {
  await open('desktop-jaguar-native-capture-recapture', ready.save, { width: 1440, height: 900 }, '', 'delay');
  const prey = (await read()).catalogue.find(profile => profile.source === fixture.source && profile.definitionId === fixture.definitionId);
  assert(prey?.available, 'the exact native Isles jaguar is available in this declared campaign');
  await selectedProfile(prey); await waitFallbackArt();
  await page.locator('[data-capture-expedition-launch]').click(); await nativeReady();
  await page.waitForFunction(() => window.__reserveNativeDrawsV9[window.__reserveNativeJaguarFallbackV9] > 0);
  await pauseNative();
  const beforeNative = await runtime(), beforeNativeSave = (await read()).save;
  check('Source Canvas begins with its exact procedural source while both optional jaguar PNGs are delayed', beforeNative.assetsReady && beforeNative.player.health > 0);
  await screenshot('desktop-canvas-original-fallback', page.locator('canvas.hunt-canvas'));
  releaseImages();
  await page.waitForFunction(() => Object.keys(window.__reserveNativeDrawsV9).some(src => src.endsWith('/jaguar-side.png')));
  assert.deepEqual((await read()).save, beforeNativeSave);
  const afterNative = await runtime();
  assert.deepEqual(afterNative.capture, beforeNative.capture);
  check('Loading the native side PNG while paused changes pixels without changing the saved capture or proof', afterNative.elapsed === beforeNative.elapsed);
  await screenshot('desktop-canvas-native-jaguar', page.locator('canvas.hunt-canvas'));
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click(); await page.locator('canvas.hunt-canvas').focus();
  await driveCapture('secure'); await pauseNative();
  const secured = await runtime(), securedSave = (await read()).save;
  check('Real movement, net ammunition and hand-reach interaction secure the live jaguar', !!secured.capture.net && !!secured.capture.secure && secured.target.alive && secured.target.health > 0);
  await screenshot('desktop-jaguar-secured', page.locator('canvas.hunt-canvas'));
  await reload(); await nativeReady(); await pauseNative();
  const restored = await runtime(); assert.deepEqual(restored.capture, secured.capture);
  check('Reload preserves the same net proof, source individual and consumed net ammunition',
    (await read()).save.reserveCaptureExpeditionV2.config.sourceRunId === securedSave.reserveCaptureExpeditionV2.config.sourceRunId
    && restored.gear.find(slot => slot.gearId === 'netgun').charges === secured.gear.find(slot => slot.gearId === 'netgun').charges);
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click(); await page.locator('canvas.hunt-canvas').focus();
  await driveCapture('return');
  await page.waitForFunction(() => window.__reserveCaptureQaV2().save.reserveCaptureExpeditionV2?.status === 'terminal');
  check('The native physical return supplies a boarding proof for that jaguar', !!(await read()).save.reserveCaptureExpeditionV2.pendingDelivery
    && (await read()).save.reserveCaptureExpeditionV2.returnReportV2?.physicallyExtracted === true);
  await page.locator('[data-capture-expedition-settle]').click();
  await page.waitForFunction(() => window.__reserveCaptureQaV2().save.reserveCaptureExpeditionV2?.status === 'settled');
  await page.locator('[data-capture-expedition-back]').click(); await openStasis();
  const captureId = (await read()).view.intake.pending.captureId;
  await page.locator(`[data-reserve-intake-admit="${captureId}"]`).click(); await waitNativeArt('quarter');
  stasisCheckpoint = (await read()).save;
  const admitted = (await read()).view.captives.find(captive => captive.id === captureId);
  check('Admission creates one exact jaguar occupant, with its native quarter portrait', !!admitted && admitted.definitionId === prey.id && (await read()).view.captives.length === 1);
  await screenshot('desktop-jaguar-stasis', page.locator('article').filter({ has: page.locator('[data-reserve-art-clip^="isles-v9:jaguar:quarter:"]') }).first());
  await prepareDeployment();
  await page.waitForFunction(() => document.querySelector('[data-deployment-kind="prey"]')?.dataset.deploymentPhase === 'freefall');
  const expectedDeploymentView = (await field()).fieldMode === 'isometric' ? 'quarter' : 'side';
  await waitNativeArt(expectedDeploymentView);
  await screenshot('desktop-jaguar-freefall', page.locator('[data-reserve-deployment-v1]'));
  await pauseDeployment();
  const airborne = (await read()).save.reserveHuntV1.active;
  check('The scene-appropriate native view accompanies the same captured identity in freefall', airborne.prey[0].id === captureId && !!airborne.deploymentV1);
  const airborneTick = (await field()).fieldTick; await reload('?reserve');
  check('Mid-air reload preserves tick, manifest, equipment and one paid departure', (await field()).fieldTick === airborneTick
    && JSON.stringify((await read()).save.reserveHuntV1.active) === JSON.stringify(airborne));
  await finishDeployment();
  await driveField('capture', current => Number(current.fieldCaptured) === 1);
  await screenshot('desktop-jaguar-recaptured', page.locator('[data-reserve-managed-field]'));
  await pauseDeployment();
  check('Physical field controls recapture the same jaguar alive', (await read()).save.reserveHuntV1.active.prey[0].id === captureId
    && (await read()).save.reserveHuntV1.active.prey[0].status === 'captured');
  await resumeDeployment();
  await driveField('return', current => current.fieldPhase === 'returned');
  await page.getByRole('button', { name: 'Archiver et préparer la prochaine chasse', exact: true }).waitFor();
  const returned = (await read()).save;
  check('The physical ship return restores exactly that individual to stasis with one recapture', returned.reserveHuntV1.captives.length === 1
    && returned.reserveHuntV1.captives[0].id === captureId && returned.reserveHuntV1.captives[0].status === 'stasis'
    && returned.reserveHuntV1.captives[0].recaptures === 1 && returned.reserveHuntV1.history.at(-1).capturedIds.includes(captureId));
  await screenshot('desktop-jaguar-returned');
  await page.getByRole('button', { name: 'Archiver et préparer la prochaine chasse', exact: true }).click();
  await reload('?reserve');
  check('Archival and reload preserve the unique original captive', (await read()).view.captives.length === 1 && (await read()).view.captives[0].id === captureId);
  await closeScenario();

  await open('mobile-delayed-optional-jaguar', stasisCheckpoint, { width: 390, height: 844 }, '?reserve&reduce', 'delay');
  await openStasis(); await waitFallbackArt();
  await screenshot('mobile-stasis-delayed-source', page.locator('article').filter({ has: page.locator('[data-reserve-art-fallback="native-isles-source-loading"]') }).first());
  await prepareDeployment(); await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick) > 0);
  await pauseDeployment(); await waitFallbackArt();
  const delayedSave = (await read()).save, delayedField = await field();
  check('Mobile deployment starts while optional PNG requests remain unsettled', expectedFaults.some(entry => entry.scenario === scenario && entry.kind === 'delayed') && Number(delayedField.fieldTick) > 0);
  await screenshot('mobile-deployment-delayed-source');
  releaseImages(); await waitNativeArt();
  const loadedField = await field(); assert.deepEqual((await read()).save, delayedSave);
  check('Late native rendering preserves the paused mobile timeline and saved manifest', loadedField.fieldTick === delayedField.fieldTick && loadedField.fieldPaused === 'true');
  artTransitions.push({ scenario, before: delayedField, after: loadedField });
  await screenshot('mobile-deployment-loaded-native'); await closeScenario();

  await open('desktop-missing-optional-jaguar', stasisCheckpoint, { width: 1440, height: 900 }, '?reserve&reduce', 'missing');
  await openStasis(); await waitFallbackArt(); await prepareDeployment();
  await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick) > 0);
  await pauseDeployment(); await waitFallbackArt();
  check('Unavailable optional jaguar images retain the exact source and allow paid deployment', Number((await field()).fieldTick) > 0
    && expectedFaults.some(entry => entry.scenario === scenario && entry.status === 404)
    && await page.getByRole('alert').count() === 0);
  await screenshot('desktop-deployment-missing-optional'); await closeScenario();

  await open('desktop-missing-required-terrain', stasisCheckpoint, { width: 1440, height: 900 }, '?reserve&reduce', 'required-missing');
  await openStasis(); await page.getByRole('button', { name: 'Ajouter à la chasse', exact: true }).click();
  await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
  await page.getByLabel('Avance accordée aux proies', { exact: true }).selectOption('0');
  await page.getByRole('button', { name: 'Préparer le départ →', exact: true }).click();
  await page.getByRole('button', { name: /^Engager la chasse/ }).click();
  await page.getByRole('alert').filter({ hasText: 'ressource du territoire' }).waitFor();
  const blockedSave = (await read()).save, blockedField = await field();
  check('A missing required floor still blocks the territory before its first tick', blockedField.fieldPaused === 'true' && Number(blockedField.fieldTick) === 0);
  await screenshot('desktop-required-terrain-blocked');
  requiredBlocked = false;
  await page.getByRole('button', { name: 'Recharger les visuels', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false');
  await pauseDeployment();
  const repaired = (await read()).save;
  check('Retrying a real required resource resumes the same paid run without a duplicate charge or manifest', repaired.profile.clanMarks === blockedSave.profile.clanMarks
    && repaired.reserveHuntV1.active.runId === blockedSave.reserveHuntV1.active.runId
    && JSON.stringify(repaired.reserveHuntV1.active.deploymentV1) === JSON.stringify(blockedSave.reserveHuntV1.active.deploymentV1));
  await screenshot('desktop-required-terrain-recovered'); await closeScenario();

  check('All V9 scenarios finish without page exceptions', errors.length === 0);
  if (missing.length || assetFailures.length) console.error('V9 asset failures', JSON.stringify({ missing, assetFailures }));
  check('Every unexpected asset request succeeds; deliberate optional/required faults are recorded separately', missing.length === 0);
  for (const [name, expected] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, name))) !== expected) changedSources.push(name);
  for (const [name, expected] of Object.entries(assetHashes)) if (hash((await nativeAsset(name, true)).bytes) !== expected) changedAssets.push(name);
  check('Executed source files and served original bytes remain unchanged throughout the run', changedSources.length === 0 && changedAssets.length === 0);
} catch (error) {
  failure = error;
  if (page) {
    await page.screenshot({ path: path.join(out, 'failure.jpg'), quality: 85 }).catch(() => {});
    receipts.push({ scenario, failure: String(error), state: await read().catch(() => null), runtime: await runtime().catch(() => null),
      field: await field().catch(() => null), trace: [...trace, ...await page.evaluate(() => window.__reserveCaptureTraceV2 ?? []).catch(() => [])] });
  }
} finally {
  releaseImages?.();
  try { await closeBrowser(); } catch (error) { failure ??= error; }
  await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(out, 'played-checkpoints.json'), JSON.stringify({ fixture, ready, stasis: stasisCheckpoint }, null, 2));
  await fs.writeFile(path.join(out, 'browser-receipts.json'), JSON.stringify({ receipts, inputs, artTransitions }, null, 2));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), status: failure ? 'failed' : 'passed',
    scope: 'Isolated production capture panel, HuntCanvas, stasis console and Reserve field with canonical reducers/writer. Real net, securing, boarding, deployment, reload, recapture and ship return. GameClient navigation is not mounted. Network faults alter delivery only; observers return copies and the pilot sends ordinary controls.',
    observation: { mode: 'copied-read-only-native-runtime', marker: observationMarker.trim(), sha256: hash(observationHook),
      fieldMarker: fieldObservationMarker.trim(), fieldSha256: hash(fieldObservationHook), canvas: 'transparent drawImage call counter forwarding every original argument' },
    captureFormats: { page: 'JPEG of actual viewport', canvas: 'PNG export of untouched native Canvas pixels under the DOM pause dialog' },
    fixture, gitHead, worktreeStatus, sourceBasis: 'actual worktree files, independently hashed; gitHead identifies only the base for sparse asset reads',
    browser: 'Chromium', browserVersion, browserProcesses,
    pureWorkers: { script: 'scripts/qa-reserve-capture-worker-v2.mjs', nodeVersion: preparation.nodeVersion },
    checks, errors, missing, expectedFaults, screenshots, sourceHashes, assetHashes, assetOrigins, bundleHashes,
    changedSources, changedAssets, assetFailures,
    failure: failure ? { message: failure.message, stack: failure.stack } : null }, null, 2));
}
if (failure) throw failure;
console.log('RESULT ' + path.join(out, 'report.json'));
