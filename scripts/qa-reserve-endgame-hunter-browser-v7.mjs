/** Real Chromium recipe for the production Endgame hunter, net gesture and controls.
 * Campaign prerequisites are declared; a retry refusal and batched native commands
 * are explicitly injected QA cases. No complete persisted GameClient campaign. */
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
const out = path.resolve(process.env.RESERVE_ENDGAME_HUNTER_V7_QA_OUTPUT ?? path.join(root, 'outputs/reserve-endgame-hunter-v7'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString();
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-endgame-hunter-v7-fixture.tsx'],
  bundle: true, write: false, outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*'], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({
      contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';',
      loader: 'js', resolveDir: root,
    }));
  } }] });
await stopBundler();
const sourceHashes = {}, bundleHashes = {}, assetHashes = {}, assetOrigins = {};
for (const name of new Set(['scripts/qa-reserve-endgame-hunter-browser-v7.mjs', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
}
const bundled = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve V7 · Chasseur Endgame</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const publicRoot = path.join(root, 'public'), assetCache = new Map(), assetFailures = [], changedSources = [], changedAssets = [];
let gitReaders = 0, peakGitReaders = 0; const gitQueue = [];
async function nativeAsset(pathname, fresh = false) {
  assert(/^\/(?:game|assets)\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes('..'), 'native public resource path');
  const file = path.resolve(publicRoot, '.' + pathname);
  assert(file.startsWith(publicRoot + path.sep), 'asset remains within public');
  if (!fresh && assetCache.has(pathname)) return assetCache.get(pathname);
  const task = (async () => {
    try { return { bytes: await fs.readFile(file), origin: 'worktree' }; }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (gitReaders >= 3) await new Promise(resolve => gitQueue.push(resolve));
      else { gitReaders++; peakGitReaders = Math.max(peakGitReaders, gitReaders); }
      try { return { bytes: (await execFile('git', ['show', `${gitHead}:public${pathname}`], {
        cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024,
      })).stdout, origin: 'git:' + gitHead }; }
      finally { const next = gitQueue.shift(); if (next) next(); else gitReaders--; }
    }
  })();
  if (!fresh) assetCache.set(pathname, task);
  const result = await task;
  if (!fresh) { assetHashes[pathname] = hash(result.bytes); assetOrigins[pathname] = result.origin; }
  return result;
}
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (bundled.has(pathname)) { response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] }); response.end(bundled.get(pathname)); return; }
  try { const asset = await nativeAsset(pathname); response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] ?? 'application/octet-stream' }); response.end(asset.bytes); }
  catch (error) { assetFailures.push({ pathname, message: error.message }); response.writeHead(404); response.end('Missing native resource'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const checks = [], errors = [], missing = [], requestFailures = [], screenshots = [], traces = [], geometry = [], viewports = [], motionTraces = [], browserCrashes = [], browserLaunches = [];
let browser, context, page, scenario, failure, browserVersion;
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
const closeTo = (actual, expected, tolerance = .1) => Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
const observe = () => page.evaluate(() => window.__reserveEndgameHunterV7());
async function shot(name, locator = page.locator('[data-qa-production-panel]')) {
  const file = scenario + '-' + name + '.png';
  await locator.scrollIntoViewIfNeeded(); await locator.screenshot({ path: path.join(out, file) }); screenshots.push(file);
}
async function ready() {
  await page.waitForFunction(() => {
    const rig = document.querySelector('[data-hunter-rig]'), images = rig && [...rig.querySelectorAll('img')];
    return !!images?.length && images.every(image => image.complete && image.naturalWidth > 0);
  }, null, { timeout: 90_000 });
  await page.waitForLoadState('networkidle', { timeout: 90_000 });
  await page.waitForTimeout(250); // settle decoded image and layout effects before a static capture
}
async function open(name, viewport, reduce = false) {
  scenario = name; viewports.push({ scenario, ...viewport, reducedMotion: reduce });
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(40_000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  page.on('requestfailed', request => requestFailures.push({ scenario: name, url: request.url(), failure: request.failure()?.errorText }));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => !!window.__reserveEndgameHunterV7);
  await ready();
}
async function close() {
  if (page && !page.isClosed()) traces.push({ scenario, stage: 'closing', ...(await observe()) });
  await context?.close(); context = null; page = null;
}
async function dom() {
  return page.evaluate(async () => {
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom, right: r.right }; };
    const scene = document.querySelector('[data-earth-duel-v208] > svg');
    const hunter = scene.querySelector('[data-earth-duel-hunter]'), rig = hunter.querySelector('[data-hunter-rig]');
    const foreign = hunter.querySelector('foreignObject');
    const netPresentation = scene.querySelector('[data-earth-duel-net-phase]');
    const images = [...rig.querySelectorAll('img')].map(image => ({
      src: image.getAttribute('src'), slot: image.dataset.rigSlot ?? null,
      loaded: image.complete && image.naturalWidth > 0, width: image.naturalWidth, height: image.naturalHeight,
      opacity: Number(getComputedStyle(image).opacity), transform: getComputedStyle(image).transform,
    }));
    // Once its pigment is ready the canvas owns the slot and the original image
    // leaves the DOM. Keep measuring the torso even after that handoff.
    const sampled = rig.querySelector(':is(img,canvas)[data-rig-slot="body-torso"]')
      ?? rig.querySelector(':is(img,canvas)[data-rig-slot="user-variant-torso"]')
      ?? rig.querySelector('img[data-rig-slot]');
    const painted = sampled instanceof HTMLCanvasElement;
    const canvas = document.createElement('canvas');
    canvas.width = painted ? sampled.width : sampled.naturalWidth;
    canvas.height = painted ? sampled.height : sampled.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(sampled, 0, 0);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let opaque = 0, digest = 2166136261;
    for (let i = 0; i < rgba.length; i++) { digest = Math.imul(digest ^ rgba[i], 16777619) >>> 0; if (i % 4 === 3 && rgba[i] >= 8) opaque++; }
    const targetHost = scene.querySelector('[data-earth-duel-native-target]');
    const targetArt = targetHost?.querySelector('[data-reserve-art-v5]');
    const targetWindow = targetArt?.querySelector('[data-reserve-art-window-v5]');
    const targetSources = [...new Set([
      ...[...scene.querySelectorAll('[data-earth-duel-native-target] image')].map(image => image.getAttribute('href')),
      targetHost?.tagName.toLowerCase() === 'image' ? targetHost.getAttribute('href') : null,
      targetArt?.getAttribute('data-reserve-art-src'),
    ].filter(Boolean))];
    const targets = await Promise.all(targetSources.map(async src => {
      const image = new Image(); image.src = src; await image.decode(); return { src, width: image.naturalWidth, height: image.naturalHeight };
    }));
    return {
      hunter: { ...hunter.dataset }, rig: { ...rig.dataset }, scene: rect(scene), viewBox: scene.getAttribute('viewBox'),
      foreign: { rect: rect(foreign), x: Number(foreign.getAttribute('x')), y: Number(foreign.getAttribute('y')),
        width: Number(foreign.getAttribute('width')), height: Number(foreign.getAttribute('height')) },
      rigRect: rect(rig), images, targets,
      targetRenderer: targetHost && { ...targetHost.dataset },
      targetArt: targetArt && { ...targetArt.dataset },
      targetWindow: targetWindow && { crop: targetWindow.getAttribute('data-reserve-art-window-v5'),
        backgroundImage: getComputedStyle(targetWindow).backgroundImage,
        backgroundSize: getComputedStyle(targetWindow).backgroundSize,
        backgroundPosition: getComputedStyle(targetWindow).backgroundPosition },
      sample: { src: painted ? sampled.dataset.rigCanvasSourceV7 : sampled.getAttribute('src'),
        surface: sampled.localName, opaque, digest: digest.toString(16) },
      mounted: [...rig.querySelectorAll('[data-mounted-carry]')].map(node => ({ ...node.dataset })),
      face: !!rig.querySelector('[data-hunter-face-surface]'), mask: !!rig.querySelector('[data-rig-biomask-pigment-v131]'),
      laser: !!rig.querySelector('[data-hunter-laser-beam], [data-rig-slot="laser-beam"]'),
      wear: [...rig.querySelectorAll('[data-piece-wear]')].map(node => ({ ...node.dataset })),
      transitions: [...rig.querySelectorAll('[style]')].filter(node => node.style.transform).map(node => ({
        slot: node.dataset.rigSlot, duration: getComputedStyle(node).transitionDuration, property: getComputedStyle(node).transitionProperty,
        transform: getComputedStyle(node).transform,
      })),
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      viewport: { width: innerWidth, scrollWidth: document.documentElement.scrollWidth },
      overflowingControls: [...document.querySelectorAll('.qa-v7-controls, .qa-v7-controls label, .qa-v7-controls select, .qa-v7-controls input, .qa-v7-controls button')]
        .map(node => ({ tag: node.tagName, text: node.textContent?.trim().slice(0, 100), rect: rect(node) }))
        .filter(node => node.rect.width > 0 && (node.rect.x < 0 || node.rect.right > innerWidth)),
      dialogue: document.querySelector('[data-endgame-encounter] > [role="status"]')?.textContent,
      sceneLabel: scene.getAttribute('aria-label'), net: !!scene.querySelector('[data-earth-duel-net]'),
      netPresentation: netPresentation && { ...netPresentation.dataset },
      netGrip: scene.querySelector('[data-net-hand-grip]')?.getAttribute('data-net-hand-grip') ?? null,
      flight: scene.querySelector('[data-net-in-flight]')
        ? scene.querySelector('[data-net-flight-progress]')?.getAttribute('data-net-flight-progress') ?? null : null,
    };
  });
}
async function verifyRig(label) {
  const state = await observe(), data = await dom(); geometry.push({ scenario, label, appearanceChoice: state.appearanceChoice, data });
  const f = data.foreign;
  check(`${label}: production rig uses the articulated capture pose`, data.hunter.earthDuelHunter === 'native-rig'
    && data.rig.rigPoseSource === 'external-capture-net');
  check(`${label}: all equipped image layers are decoded and a body source has visible pixels`, data.images.length > 10 && data.images.every(image => image.loaded) && data.sample.opaque > 0);
  check(`${label}: scene remains 600x180 and the registered body stays inside it`, data.viewBox === '0 0 600 180'
    // Chromium rounds the responsive CSS height to 1/64 px; compare pixels.
    && closeTo(data.scene.height, data.scene.width * 180 / 600, .02)
    && f.x >= 0 && f.y >= 0 && f.x + f.width <= 600 && f.y + f.height <= 180
    && closeTo(data.rigRect.width, f.rect.width) && closeTo(data.rigRect.height, f.rect.height));
  check(`${label}: body and equipment retain one ground registration`, data.hunter.earthDuelHunterFoot === '170:150'
    && closeTo(f.x + f.width / 2, 170) && data.rig.rigFraming === 'none');
  check(`${label}: production panel and fixture controls fit without horizontal page overflow`,
    !data.horizontalOverflow && data.overflowingControls.length === 0);
  check(`${label}: capture keeps the equipped weapons stowed and never aims a laser`, data.hunter.earthDuelHunterStowed === 'true'
    && ['prepare', 'arming', 'armed', 'throw', 'recover', 'secured'].includes(data.netPresentation?.earthDuelNetPhase)
    && data.rig.aiming === 'false' && !data.laser
    && !data.images.some(image => /^(?:weapon-combistick|weapon-smart-disc|produced-weapon-)/.test(image.slot ?? '') && image.opacity > 0)
    && data.images.filter(image => image.slot === 'wristblades' || image.slot?.startsWith('produced-wristblades-')).every(image => image.opacity === 0));
  check(`${label}: native encounter text agrees with the current reducer state`, !!state.dialogue && data.dialogue === state.dialogue);
  return { state, data };
}

/** Observe actual RAFs, image alpha and CSS matrices. This neither advances a
 * game clock nor mutates the presentation. Coordinates are in the live SVG. */
async function startMotionTrace(label, durationMs = 1800) {
  await page.evaluate(({ label, durationMs }) => {
    const record = { label, durationMs, startedAt: performance.now(), done: false, frames: [], errors: [] };
    window.__reserveNetTraceV7 = record;
    // A native painted hand is a registered 256x384 plate. Modular hands may
    // instead be cropped surfaces. Measure the actual owner in its own pixels,
    // then use its DOM transform on every RAF, for both kinds of surface.
    const alphaCache = new WeakMap();
    const imagePoints = image => {
      const painted = image instanceof HTMLCanvasElement;
      if (!painted && (!image.complete || !image.naturalWidth)) return [];
      const width = painted ? image.width : image.naturalWidth;
      const height = painted ? image.height : image.naturalHeight;
      const source = painted ? image.dataset.rigCanvasSourceV7 : image.currentSrc;
      if (!source || !width || !height) return [];
      const cached = alphaCache.get(image);
      if (cached?.source === source && cached.width === width && cached.height === height) return cached.points;
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(image, 0, 0);
      const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data, points = [];
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        if (rgba[(y * canvas.width + x) * 4 + 3] >= 32) points.push([x / canvas.width, y / canvas.height]);
      }
      const sampled = points.filter((_, index) => index % Math.max(1, Math.ceil(points.length / 1500)) === 0);
      if (sampled.length) alphaCache.set(image, { source, width, height, points: sampled });
      return sampled;
    };
    const imageToRig = (image, rig) => {
      let node = image, matrix = new DOMMatrix(), count = 0;
      while (node && node !== rig && count++ < 20) {
        const style = getComputedStyle(node), transformed = style.transform === 'none' ? new DOMMatrix() : new DOMMatrix(style.transform);
        const origin = style.transformOrigin.split(' ').map(Number.parseFloat);
        const left = Number.parseFloat(style.left), top = Number.parseFloat(style.top);
        const x = Number.isFinite(left) ? left : node.offsetLeft, y = Number.isFinite(top) ? top : node.offsetTop;
        matrix = new DOMMatrix().translate(x, y).translate(origin[0] || 0, origin[1] || 0)
          .multiply(transformed).translate(-(origin[0] || 0), -(origin[1] || 0)).multiply(matrix);
        node = node.offsetParent;
      }
      return node === rig ? matrix : null;
    };
    const capture = () => {
      try {
        const scene = document.querySelector('[data-earth-duel-v208] > svg');
        const presentation = scene?.querySelector('[data-earth-duel-net-phase]');
        const rig = scene?.querySelector('[data-hunter-rig]'), foreign = scene?.querySelector('[data-earth-duel-hunter] foreignObject');
        if (!presentation || !rig || !foreign) throw new Error('Production net presentation is absent.');
        const gripRaw = scene.querySelector('[data-net-hand-grip]')?.getAttribute('data-net-hand-grip');
        const grip = gripRaw?.split(':').map(Number);
        const rearGrip = presentation.getAttribute('data-net-rear-grip')?.split(':').map(Number);
        const surfaces = [...rig.querySelectorAll('img[data-rig-slot], canvas[data-rig-slot][data-rig-canvas-source-v7]')];
        const hands = surfaces.filter(image => /^(?:body|user-variant)-(?:hand|glove)-(?:front|back)$/.test(image.dataset.rigSlot));
        const bounds = { x: Number(foreign.getAttribute('x')), y: Number(foreign.getAttribute('y')),
          width: Number(foreign.getAttribute('width')), height: Number(foreign.getAttribute('height')) };
        const handRows = hands.map(image => {
          const matrix = imageToRig(image, rig), style = getComputedStyle(image);
          const width = Number.parseFloat(style.width), height = Number.parseFloat(style.height);
          let distance = Infinity, rearDistance = Infinity, visiblePixels = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          if (matrix && grip?.length === 2 && grip.every(Number.isFinite)) {
            for (const [x, y] of imagePoints(image)) {
              const point = matrix.transformPoint(new DOMPoint(x * width, y * height));
              const worldX = bounds.x + point.x / rig.clientWidth * bounds.width;
              const worldY = bounds.y + point.y / rig.clientHeight * bounds.height;
              distance = Math.min(distance, Math.hypot(worldX - grip[0], worldY - grip[1])); visiblePixels++;
              if (rearGrip?.length === 2 && rearGrip.every(Number.isFinite)) {
                rearDistance = Math.min(rearDistance, Math.hypot(worldX - rearGrip[0], worldY - rearGrip[1]));
              }
              x0 = Math.min(x0, worldX); y0 = Math.min(y0, worldY); x1 = Math.max(x1, worldX); y1 = Math.max(y1, worldY);
            }
          }
          return { slot: image.dataset.rigSlot, surface: image.localName,
            src: image.dataset.rigCanvasSourceV7 ?? image.getAttribute('src'), distance: Number.isFinite(distance) ? distance : null,
            rearDistance: Number.isFinite(rearDistance) ? rearDistance : null,
            visiblePixels, bounds: visiblePixels ? { x0, y0, x1, y1 } : null, matrix: matrix?.toString() ?? null, imageTransform: style.transform };
        });
        const observed = window.__reserveEndgameHunterV7();
        record.frames.push({ at: performance.now() - record.startedAt, presentation: { ...presentation.dataset },
          commandCount: observed.commands.length, actionCount: observed.state.captureIntakeV1?.active?.actions.length ?? null,
          view: observed.view, grip: grip ?? null, rearGrip: rearGrip ?? null, hands: handRows,
          flight: scene.querySelector('[data-net-in-flight]')
            ? scene.querySelector('[data-net-flight-progress]')?.getAttribute('data-net-flight-progress') ?? null : null,
          arms: surfaces
            .filter(image => /^(?:body|user-variant)-(?:upper-arm|lower-arm|forearm|hand|glove)-(?:front|back)$/.test(image.dataset.rigSlot))
            .map(image => ({ slot: image.dataset.rigSlot, transform: imageToRig(image, rig)?.toString() ?? null })),
        });
      } catch (error) { record.errors.push(error.message); }
      if (performance.now() - record.startedAt < durationMs) requestAnimationFrame(capture);
      else record.done = true;
    };
    requestAnimationFrame(capture);
  }, { label, durationMs });
}
async function finishMotionTrace() {
  await page.waitForFunction(() => window.__reserveNetTraceV7?.done, null, { timeout: 10_000 });
  const record = await page.evaluate(() => window.__reserveNetTraceV7);
  motionTraces.push({ scenario, ...record });
  check(`${record.label}: actual browser frames are observed without a sampling error`, record.frames.length >= 10 && record.errors.length === 0);
  return record;
}
async function waitNetPhase(phase) {
  await page.waitForFunction(phase => document.querySelector('[data-earth-duel-net-phase]')?.getAttribute('data-earth-duel-net-phase') === phase, phase);
}
async function waitNetRest() {
  await page.waitForFunction(() => ['prepare', 'armed', 'secured'].includes(
    document.querySelector('[data-earth-duel-net-phase]')?.getAttribute('data-earth-duel-net-phase')));
}
async function waitNetAccepted() {
  const state = await observe(), attempt = state.state.captureIntakeV1?.active;
  assert(attempt, 'an accepted source ledger is required');
  const token = `${attempt.captureId}:${attempt.actions.length}`;
  await page.waitForFunction(token => document.querySelector('[data-earth-duel-net-phase]')?.getAttribute('data-earth-duel-net-token') === token, token);
  return token;
}
function verifyHandAttachment(record) {
  const holding = record.frames.filter(frame => frame.presentation.netHeld === 'true'
    && frame.grip && frame.hands.some(hand => hand.visiblePixels > 0));
  const distances = holding.map(frame => Math.min(...frame.hands
    .filter(hand => hand.slot.endsWith('-front') && hand.distance !== null).map(hand => hand.distance)));
  check(`${record.label}: the held net grip follows decoded hand pixels through the real DOM matrices`, distances.length >= 5
    && distances.every(distance => distance <= 5));
  const rearDistances = holding.map(frame => Math.min(...frame.hands
    .filter(hand => hand.slot.endsWith('-back') && hand.rearDistance !== null).map(hand => hand.rearDistance)));
  check(`${record.label}: the retaining line stays attached to the decoded rear hand`, rearDistances.length >= 5
    && rearDistances.every(distance => distance <= 5));
  const outlines = record.frames.flatMap(frame => frame.hands.map(hand => hand.bounds).filter(Boolean));
  check(`${record.label}: the animated opaque hands remain inside the scene frame`, outlines.length >= 10
    && outlines.every(bounds => bounds.x0 >= 0 && bounds.y0 >= 0 && bounds.x1 <= 600 && bounds.y1 <= 180));
}
async function chooseAppearance(name) {
  await page.locator('[data-qa-appearance]').selectOption(name);
  await page.waitForFunction(expected => window.__reserveEndgameHunterV7().appearanceChoice === expected, name);
  await ready();
}
async function play(method = 'keyboard', settle = true) {
  const before = await observe(), action = before.recommended;
  assert(action && before.view?.phase === 'duel', 'a real playable cue is required');
  if (method === 'click') await page.locator('[data-endgame-encounter]').getByRole('button', { name: before.actionLabels[action], exact: true }).click();
  else {
    const keys = { strike: 'f', parry: 'g', dodge: 'Space', feint: 'r', pursue: 't' };
    await page.locator('h1').click(); await page.keyboard.press(keys[action]);
  }
  await page.waitForFunction(count => window.__reserveEndgameHunterV7().commands.length === count + 1, before.commands.length);
  const after = await observe();
  const nativeProgress = action === 'strike'
    ? after.view.targetHealth === before.view.targetHealth - 1 && after.view.exchange === before.view.exchange
    : after.view.exchange === before.view.exchange + 1 && after.view.opening;
  check(`${method}: ${action} advances one native command`, after.commands.at(-1)?.ok && after.commands.at(-1)?.origin === 'production-ui'
    && after.commands.at(-1)?.command.action === action && nativeProgress);
  await waitNetAccepted();
  if (settle) await waitNetRest();
  return after;
}

async function startBrowser(reason) {
  browser = await chromium.launch({ executablePath: process.env.RESERVE_QA_CHROMIUM, headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion = browser.version();
  const browserProtocol = await browser.newBrowserCDPSession();
  browserProtocol.on('Target.targetCrashed', event => { browserCrashes.push(event); console.error('CHROMIUM_TARGET_CRASH', JSON.stringify(event)); });
  await browserProtocol.send('Target.setDiscoverTargets', { discover: true });
  browserLaunches.push({ reason, at: new Date().toISOString(), version: browserVersion });
}
async function restartBrowser(reason) {
  await close(); await browser?.close();
  assetCache.clear(); // Decoded textures and compressed response buffers need not coexist across independent appearance cases.
  await startBrowser(reason);
}

try {
  await startBrowser('played-desktop-encounter');
  await open('desktop', { width: 1000, height: 980 });
  let result = await verifyRig('classic-equipped'), data = result.data;
  check('native prelude opens a source-backed live encounter without an invented phase', result.state.commands.length === 1
    && result.state.commands[0].origin === 'initial-native-command' && result.state.view.phase === 'duel'
    && result.state.state.captureIntakeV1?.active?.captive === 'dune-burrower');
  check('the current native target source is decoded beside the modular hunter', data.targets.length === 1 && data.targets[0].width > 0);
  check('the Dune target uses the shared crop renderer and preserves its pending art review',
    data.targetRenderer.earthDuelFaunaV7 === 'dune-burrower'
    && data.targetRenderer.earthDuelFaunaRenderer === 'ReserveHuntActorArtV5'
    && data.targetArt.reserveArtSource === 'generated-original'
    && data.targetArt.reserveArtSource === data.targetRenderer.earthDuelArtOrigin
    && data.targetArt.reserveArtReview === 'human-review-pending'
    && data.targetArt.reserveArtReview === data.targetRenderer.earthDuelArtReview && data.targetWindow?.crop
    && data.targetWindow.backgroundImage.includes(data.targets[0].src));
  check('desktop viewport displays the full authored 600x180 frame', closeTo(data.scene.width, 600) && closeTo(data.scene.height, 180));
  check('actual heavy armor, gauntlet, both utility devices and wear are carried through', data.rig.armorEquipped === 'berserker'
    && data.rig.gauntletEquipped === 'city-hunter' && data.images.some(image => image.slot === 'gear-motion-sensor')
    && data.images.some(image => image.slot === 'gear-audio-decoy') && data.wear.some(row => row.pieceWear === 'chest' && row.wearLevel === '2'));
  check('combistick is folded on the body while wrist blades stay retracted', data.mounted.some(row => row.equipmentId === 'combistick' && row.carryState === 'folded')
    && data.images.some(image => image.slot === 'wristblades' && image.opacity === 0));
  await shot('classic-equipped');

  const staticBefore = await dom(), traceBefore = await observe();
  await page.waitForTimeout(700);
  const staticAfter = await dom();
  check('elapsed time alone advances neither the native pose nor the encounter', JSON.stringify(staticBefore.transitions) === JSON.stringify(staticAfter.transitions)
    && (await observe()).commands.length === traceBefore.commands.length && staticBefore.hunter.earthDuelHunterSample === staticAfter.hunter.earthDuelHunterSample);
  await page.locator('[data-qa-note]').fill('frgt');
  check('typing action letters in an input dispatches no combat command', (await observe()).commands.length === traceBefore.commands.length);
  await page.locator('h1').click(); await page.keyboard.press('Control+g');
  check('modified shortcuts dispatch no combat command', (await observe()).commands.length === traceBefore.commands.length);
  await page.locator('[data-qa-block]').check(); await page.locator('h1').click(); await page.keyboard.press('g');
  data = await dom();
  check('suspended controls block keyboard and production action buttons', (await observe()).commands.length === traceBefore.commands.length
    && await page.locator('[data-endgame-encounter] button:not(:disabled)').count() === 0 && data.hunter.earthDuelHunterSuspended === 'true');
  check('suspension removes interpolation on all transformed rig layers', data.transitions.length > 10 && data.transitions.every(row => row.duration === '0s'));
  await page.locator('[data-qa-block]').uncheck();
  await startMotionTrace('native-arming', 650);
  await play('click');
  const arming = await finishMotionTrace();
  check('a confirmed counter produces arming then an armed hold', arming.frames.some(frame => frame.presentation.earthDuelNetPhase === 'arming')
    && arming.frames.some(frame => frame.presentation.earthDuelNetPhase === 'armed'));
  verifyHandAttachment(arming);
  await shot('net-armed', page.locator('[data-earth-duel-v208]'));

  const beforeRefusal = await observe(), armedToken = (await dom()).netPresentation.earthDuelNetToken;
  await page.locator('[data-qa-fault-next]').check();
  await page.locator('[data-endgame-encounter]').getByRole('button', { name: beforeRefusal.actionLabels.strike, exact: true }).click();
  await page.locator('[data-reserve-write-pending="source"]').waitFor();
  await startMotionTrace('injected-ui-refusal', 300);
  const refusedTrace = await finishMotionTrace(), refused = await observe();
  check('the explicitly injected refusal preserves the source state and requests a UI retry', refused.commands.length === beforeRefusal.commands.length + 1
    && refused.commands.at(-1).faultInjected === true && !refused.commands.at(-1).ok
    && JSON.stringify(refused.state) === JSON.stringify(beforeRefusal.state));
  check('a refused confirmation cannot launch a net or advance its event token', refusedTrace.frames.every(frame => frame.presentation.earthDuelNetToken === armedToken
    && frame.presentation.earthDuelNetPhase === 'armed' && frame.presentation.earthDuelNetSuspended === 'true' && frame.flight === null));
  await shot('ui-refusal-before-retry');

  await startMotionTrace('confirmed-retry-throw', 2600);
  await page.locator('[data-reserve-write-retry]').click();
  const retryToken = await waitNetAccepted();
  await waitNetPhase('throw');
  await page.waitForFunction(() => {
    const raw = document.querySelector('[data-net-flight-progress]')?.getAttribute('data-net-flight-progress');
    return raw !== null && raw !== undefined && Number(raw) > .05 && Number(raw) < .7;
  });
  await page.locator('[data-qa-block]').check();
  await page.waitForFunction(() => document.querySelector('[data-earth-duel-net-phase]')?.getAttribute('data-earth-duel-net-suspended') === 'true');
  const pausedNet = await dom(), pausedState = await observe();
  await page.waitForTimeout(450);
  const stillPaused = await dom();
  check('suspending the flight freezes its progress and articulated image matrices', closeTo(Number(stillPaused.netPresentation.earthDuelNetProgress), Number(pausedNet.netPresentation.earthDuelNetProgress), .00001)
    && JSON.stringify(stillPaused.transitions) === JSON.stringify(pausedNet.transitions)
    && (await observe()).commands.length === pausedState.commands.length);
  await shot('net-flight-paused', page.locator('[data-earth-duel-v208]'));
  await page.locator('[data-qa-block]').uncheck();
  await waitNetPhase('recover');
  await shot('net-recover', page.locator('[data-earth-duel-v208]'));
  await waitNetRest();
  const retryTrace = await finishMotionTrace(), afterRetry = await observe();
  const retryFrames = retryTrace.frames.filter(frame => frame.presentation.earthDuelNetToken === retryToken);
  check('the production retry applies the native strike exactly once', afterRetry.commands.length === refused.commands.length + 1
    && afterRetry.commands.at(-1).ok && afterRetry.commands.at(-1).command.action === 'strike'
    && afterRetry.view.targetHealth === beforeRefusal.view.targetHealth - 1
    && afterRetry.state.captureIntakeV1.active.actions.length === beforeRefusal.state.captureIntakeV1.active.actions.length + 1);
  check('accepted capture animates throw, recovery and return using actual browser frames', ['throw', 'recover', 'prepare'].every(phase => retryFrames.some(frame => frame.presentation.earthDuelNetPhase === phase))
    && new Set(retryFrames.map(frame => JSON.stringify(frame.arms))).size >= 5
    && retryFrames.some(frame => frame.flight !== null && Number(frame.flight) > 0 && Number(frame.flight) < 1));
  check('the entire animation remains presentation-only after its one accepted action', retryFrames.length >= 10
    && retryFrames.every(frame => frame.commandCount === afterRetry.commands.length && frame.actionCount === afterRetry.state.captureIntakeV1.active.actions.length));
  const progressive = retryFrames.map(frame => Number(frame.presentation.earthDuelNetProgress));
  check('flight progress is bounded and resumes without replaying the blocked interval', progressive.every(value => value >= 0 && value <= 1)
    && progressive.every((value, index) => !index || value >= progressive[index - 1] - .00001)
    && progressive.every((value, index) => !index || value - progressive[index - 1] < .16));

  const beforeRemount = await observe();
  await page.locator('[data-qa-remount]').click();
  await page.waitForFunction(generation => window.__reserveEndgameHunterV7().panelGeneration === generation + 1, beforeRemount.panelGeneration);
  await ready(); await startMotionTrace('remount-observation', 350);
  const remount = await finishMotionTrace();
  check('remounting the panel observes the current ledger without replaying its old throw', (await observe()).commands.length === beforeRemount.commands.length
    && remount.frames.every(frame => frame.presentation.earthDuelNetPhase === 'prepare' && frame.flight === null));

  await chooseAppearance('rhino');
  const beforeBatch = await observe();
  await startMotionTrace('coalesced-native-actions', 1600);
  await page.locator('[data-qa-native-batch]').click(); await waitNetAccepted(); await waitNetRest();
  const batch = await finishMotionTrace(), afterBatch = await observe();
  check('two explicitly batched native actions retain their real reducer proof', afterBatch.commands.length === beforeBatch.commands.length + 2
    && afterBatch.commands.slice(-2).every(command => command.ok && command.origin === 'qa-native-batch')
    && afterBatch.view.targetHealth === beforeBatch.view.targetHealth - 1 && afterBatch.view.exchange === beforeBatch.view.exchange + 1
    && !beforeBatch.view.opening && !afterBatch.view.opening);
  check('a coalesced accepted counter and strike still produce the latest real throw', batch.frames.some(frame => frame.presentation.earthDuelNetPhase === 'throw')
    && batch.frames.some(frame => frame.presentation.earthDuelNetPhase === 'recover') && batch.frames.some(frame => frame.flight !== null && Number(frame.flight) > 0));
  verifyHandAttachment(batch);
  await chooseAppearance('classic'); await ready();
  data = await dom();
  check('the visual event token identifies the exact accepted ledger prefix', data.netPresentation.earthDuelNetToken
    === `${afterBatch.state.captureIntakeV1.active.captureId}:${afterBatch.state.captureIntakeV1.active.actions.length}`);
  check('rig layers avoid a second CSS interpolation behind the shared RAF pose', data.transitions.length > 10
    && data.transitions.every(row => row.duration === '0s'));
  await shot('classic-after-exchange');

  const masked = await dom();
  await page.locator('[data-qa-mask]').uncheck(); await ready();
  data = (await verifyRig('mask-removed')).data;
  check('removed biomask reveals the native face and removes its wear overlay', data.rig.mask === 'off' && data.face && !data.mask
    && data.hunter.earthDuelHunterMaskWorn === 'false' && !data.wear.some(row => row.pieceWear === 'biomask') && masked.rig.mask === 'jungle');
  await shot('native-face');
  await page.locator('[data-qa-mask]').check(); await page.locator('[data-qa-no-mask-asset]').check(); await ready();
  data = await dom(); check('no selected mask asset cannot invent a worn mask', data.rig.mask === 'off' && data.face && data.hunter.earthDuelHunterMaskWorn === 'false');
  await page.locator('[data-qa-no-mask-asset]').uncheck();

  await chooseAppearance('classic'); await page.locator('[data-qa-kit]').selectOption('caster'); await ready();
  data = (await verifyRig('alternate-kit')).data;
  check('changing equipment replaces armor and both gear slots with their decoded native assets', data.rig.armorEquipped === 'scout'
    && data.images.some(image => image.slot === 'caster-cannon') && data.images.some(image => image.slot === 'gear-netgun')
    && data.images.some(image => image.slot === 'gear-snare') && !data.images.some(image => ['wristblades', 'gear-motion-sensor', 'gear-audio-decoy'].includes(image.slot))
    && data.mounted.some(row => row.equipmentId === 'smart-disc'));
  await shot('alternate-kit');
  for (let turn = 0; (await observe()).view?.phase === 'duel' && turn < 30; turn++) await play(turn % 2 ? 'click' : 'keyboard');
  await ready(); result = await verifyRig('live-decision');
  check('real native exchanges reach a living net decision with the expected dialogue', result.state.view.phase === 'decision'
    && result.data.net && result.data.sceneLabel.includes('toujours en vie') && result.state.dialogue.includes('reste vivante'));
  check('no lethal or trophy action appears in the live capture decision', Object.keys(result.state.actionLabels).join(',') === 'spare'
    && await page.locator('[data-endgame-encounter]').getByRole('button', { name: /Tuer|Achever|Prélever/ }).count() === 0);
  await shot('live-net-decision');
  const decision = await observe(); await page.locator('h1').click(); await page.keyboard.press('e');
  check('unavailable lethal keyboard action has no effect at the capture decision', (await observe()).commands.length === decision.commands.length);
  await page.locator('[data-endgame-encounter]').getByRole('button', { name: 'Laisser repartir vivant', exact: true }).click();
  await page.waitForFunction(() => window.__reserveEndgameHunterV7().state.capture === null);
  const released = await observe();
  check('native release closes the capture without a captive, pending admission or dishonor', released.commands.at(-1).command.type === 'capture-release'
    && released.commands.at(-1).ok && released.state.captureIntakeV1?.active == null && released.state.captureIntakeV1?.pending == null
    && released.state.hold.length === 0 && released.state.reserve.length === 0 && released.state.dishonor === 0);
  await shot('released-alive'); await close();

  const sizes = {}, bodySources = {};
  for (const body of ['classic', 'elder', 'super', 'feral', 'huntress', 'young', 'assassin-proxy']) {
    await restartBrowser('independent-body-' + body);
    await open('body-gallery', { width: 1000, height: 980 });
    await chooseAppearance(body); result = await verifyRig(body); sizes[body] = result.data.foreign.height; bodySources[body] = result.data.sample.src;
    check(`${body}: selected body identity reaches the real rig`, result.data.rig.bodyMorph === (body === 'assassin-proxy' ? 'super' : body));
    await shot('body-' + body, page.locator('[data-earth-duel-v208]'));
  }
  check('six native morphologies load distinct body cutouts', new Set(Object.entries(bodySources).filter(([id]) => id !== 'assassin-proxy').map(([, src]) => src)).size === 6);
  check('authored tall and young statures remain different at one scene scale', sizes.super > sizes.classic * 1.17
    && sizes.young < sizes.classic * .77 && sizes['assassin-proxy'] > sizes.classic * 1.5);
  data = await dom();
  check('Assassin anatomy stays explicitly marked as a proxy awaiting dedicated art', data.hunter.earthDuelHunterMorphology === 'anatomical-proxy-awaiting-dedicated-digitigrade-body');
  await restartBrowser('independent-modular-gallery');
  await open('modular-gallery', { width: 1000, height: 980 });
  await chooseAppearance('rhino'); data = (await verifyRig('modular-rhino')).data;
  check('installed Rhino body and selected modular mask load without legacy fallback', data.rig.userVariant === 'series02-rhino-rider'
    && data.rig.userVariantStatus === 'modular' && data.rig.mask !== 'off' && data.hunter.earthDuelHunterMaskWorn === 'true');
  await shot('modular-rhino', page.locator('[data-earth-duel-v208]'));
  await chooseAppearance('rhino-bare'); data = (await verifyRig('modular-rhino-bare')).data;
  check('removing the modular mask is independent of the legacy mask id', (await observe()).presentation.appearance.biomaskId !== null
    && data.rig.mask === 'off' && data.rig.userVariantStatus === 'modular' && data.hunter.earthDuelHunterMaskWorn === 'false');
  await shot('modular-rhino-bare', page.locator('[data-earth-duel-v208]'));

  await restartBrowser('played-mobile-reduced-encounter');
  await open('mobile-reduced', { width: 390, height: 844 }, true);
  await chooseAppearance('assassin-proxy'); result = await verifyRig('mobile-largest');
  check('OS reduced-motion preference is forwarded into the production pose', result.state.reducedMotion
    && result.data.netPresentation.earthDuelNetReducedMotion === 'true'
    && result.data.netPresentation.earthDuelNetPhase === 'prepare' && result.data.flight === null
    && result.data.transitions.every(row => row.duration === '0s'));
  check('largest supported body preserves the 600x180 frame on a narrow viewport', result.data.scene.width < 390
    && result.data.foreign.rect.x >= result.data.scene.x && result.data.foreign.rect.right <= result.data.scene.right
    && result.data.foreign.rect.y >= result.data.scene.y && result.data.foreign.rect.bottom <= result.data.scene.bottom);
  // A long native select label overflowed only with the CI runner's system font
  // at 390 px. Also exercise the declared narrow viewport so the fixture itself
  // cannot hide that regression on a platform with narrower glyphs.
  await page.setViewportSize({ width: 320, height: 844 });
  viewports.push({ scenario, width: 320, height: 844, reducedMotion: true });
  result = await verifyRig('mobile-320-largest');
  check('largest supported body stays fully within its frame at 320 pixels', result.data.scene.width < 320
    && result.data.foreign.rect.x >= result.data.scene.x && result.data.foreign.rect.right <= result.data.scene.right
    && result.data.foreign.rect.y >= result.data.scene.y && result.data.foreign.rect.bottom <= result.data.scene.bottom);
  await shot('narrow-largest-reduced');
  await page.setViewportSize({ width: 390, height: 844 });
  viewports.push({ scenario, width: 390, height: 844, reducedMotion: true });
  await startMotionTrace('reduced-accepted-gestures', 700);
  await play('click'); await play('keyboard'); await ready(); data = await dom();
  const reducedTrace = await finishMotionTrace();
  check('reduced motion keeps pose sample fixed while real commands continue', (await observe()).view.exchange === 1
    && (await observe()).commands.length === 3 && data.netPresentation.earthDuelNetPhase === 'prepare'
    && reducedTrace.frames.every(frame => !['arming', 'throw', 'recover'].includes(frame.presentation.earthDuelNetPhase) && frame.flight === null)
    && data.transitions.every(row => row.duration === '0s'));
  await shot('largest-reduced');
  await chooseAppearance('rhino-bare'); await shot('modular-bare-reduced');
  for (let turn = 0; (await observe()).view?.phase === 'duel' && turn < 30; turn++) await play(turn % 2 ? 'click' : 'keyboard');
  await ready(); result = await verifyRig('mobile-decision');
  check('mobile native capture reaches the same living decision', result.state.view.phase === 'decision' && result.data.net && result.data.rig.mask === 'off');
  await shot('live-net-decision'); await close();

  scenario = 'integrity';
  check('no browser exception, HTTP failure or missing native resource', errors.length === 0 && missing.length === 0 && requestFailures.length === 0 && assetFailures.length === 0);
  for (const [name, expected] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, name))) !== expected) changedSources.push(name);
  for (const [name, expected] of Object.entries(assetHashes)) if (hash((await nativeAsset(name, true)).bytes) !== expected) changedAssets.push(name);
  check('all executed source and served asset hashes remain unchanged through the recipe', changedSources.length === 0 && changedAssets.length === 0);
} catch (error) {
  failure = { message: error.message, stack: error.stack, scenario };
  console.error(error);
  console.error(JSON.stringify({ errors, missing, requestFailures, assetFailures }));
  if (page && !page.isClosed()) {
    await page.content().then(content => fs.writeFile(path.join(out, 'failure-dom.html'), content))
      .catch(error => console.error('Failure DOM could not be saved:', error.message));
    await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: true }).catch(() => {});
    traces.push({ scenario, stage: 'failure', snapshot: await observe().catch(() => null) });
  }
} finally {
  await context?.close(); await browser?.close();
  await new Promise(resolve => server.close(resolve));
  const report = { recipe: 'reserve-endgame-hunter-browser-v7', startedAt, finishedAt: new Date().toISOString(), gitHead, worktreeStatus,
    passed: !failure, checks, failure, browserVersion, viewports, screenshots, traces, geometry, motionTraces, browserLaunches,
    sourceHashes, bundleHashes, assetHashes, assetOrigins, changedSources, changedAssets, peakGitReaders,
    errors, missing, requestFailures, assetFailures, browserCrashes,
    scope: 'Real Chromium, production EndgamePanel/EarthDuelScene/HunterRig, decoded original assets, native reducer and real keyboard/click controls. Campaign prerequisites and costumes declared; initial capture starts through the native reducer in memory. A separately marked confirmation refusal tests UI retry, and two native commands are explicitly coalesced to test renderer observation.',
    limitations: ['No full GameClient campaign navigation, persisted save or reserve admission was exercised.',
      'The desktop gesture and capture are played in one continuous native encounter. Independent body gallery cases use fresh browser processes to release decoded textures; they do not represent one continuous campaign.',
      'The ordinary encounter path calls the native reducer. One explicitly injected confirmation refusal exercises the retry UI; it is not evidence of the real save writer or its recovery protocol.',
      'Loaded pixels, frame bounds and tracked joint transforms do not certify canonical 1:1 anatomy or artwork quality.',
      'Net motion uses the existing articulated rig and a procedural SVG mesh; Assassin remains an explicit anatomical proxy.',
      'Visual review must use the attached screenshots at their native scale.'],
  };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: !failure, checks: checks.length, screenshots: screenshots.length,
    sourceHashes: Object.keys(sourceHashes).length, assetHashes: Object.keys(assetHashes).length, out, failure }));
}
if (failure) process.exitCode = 1;
