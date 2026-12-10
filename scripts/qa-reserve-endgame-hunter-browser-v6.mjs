/** Real Chromium recipe for the production Endgame hunter renderer and controls.
 * Campaign prerequisites are declared in the fixture, using the native reducer.
 * No GameClient traversal, save write, inventory admission or artistic approval. */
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
const out = path.resolve(process.env.RESERVE_ENDGAME_HUNTER_QA_OUTPUT ?? path.join(root, 'outputs/reserve-endgame-hunter-v6'));
await fs.mkdir(out, { recursive: true });
const startedAt = new Date().toISOString();
const gitHead = (await execFile('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
const worktreeStatus = (await execFile('git', ['status', '--short'], { cwd: root })).stdout.trim();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-endgame-hunter-v6-fixture.tsx'],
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
for (const name of new Set(['scripts/qa-reserve-endgame-hunter-browser-v6.mjs', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
}
const bundled = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve V6 · Chasseur Endgame</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const publicRoot = path.join(root, 'public'), assetCache = new Map(), assetFailures = [], changedSources = [], changedAssets = [];
let gitReaders = 0, peakGitReaders = 0; const gitQueue = [];
async function nativeAsset(pathname, fresh = false) {
  assert(/^\/(?:game|assets\/user-variants)\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes('..'), 'native resource path');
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
const checks = [], errors = [], missing = [], requestFailures = [], screenshots = [], traces = [], geometry = [], viewports = [];
let browser, context, page, scenario, failure, browserVersion;
const check = (name, value) => { assert.ok(value, name); checks.push({ scenario, name }); console.log('PASS ' + scenario + ': ' + name); };
const closeTo = (actual, expected, tolerance = .1) => Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
const observe = () => page.evaluate(() => window.__reserveEndgameHunterV6());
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
  await page.waitForTimeout(250); // finish the production 180 ms interpolation
}
async function open(name, viewport, reduce = false) {
  scenario = name; viewports.push({ scenario, ...viewport, reducedMotion: reduce });
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  page = await context.newPage(); page.setDefaultTimeout(40_000);
  page.on('pageerror', error => errors.push({ scenario: name, message: error.message }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  page.on('requestfailed', request => requestFailures.push({ scenario: name, url: request.url(), failure: request.failure()?.errorText }));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => !!window.__reserveEndgameHunterV6);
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
    const images = [...rig.querySelectorAll('img')].map(image => ({
      src: image.getAttribute('src'), slot: image.dataset.rigSlot ?? null,
      loaded: image.complete && image.naturalWidth > 0, width: image.naturalWidth, height: image.naturalHeight,
      opacity: Number(getComputedStyle(image).opacity), transform: getComputedStyle(image).transform,
    }));
    const sampled = rig.querySelector('img[data-rig-slot="body-torso"]') ?? rig.querySelector('img[data-rig-slot]');
    const canvas = document.createElement('canvas'); canvas.width = sampled.naturalWidth; canvas.height = sampled.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(sampled, 0, 0);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let opaque = 0, digest = 2166136261;
    for (let i = 0; i < rgba.length; i++) { digest = Math.imul(digest ^ rgba[i], 16777619) >>> 0; if (i % 4 === 3 && rgba[i] >= 8) opaque++; }
    const targetSources = [...scene.querySelectorAll('[data-earth-duel-native-target] image')].map(image => image.getAttribute('href'));
    const targets = await Promise.all(targetSources.map(async src => {
      const image = new Image(); image.src = src; await image.decode(); return { src, width: image.naturalWidth, height: image.naturalHeight };
    }));
    return {
      hunter: { ...hunter.dataset }, rig: { ...rig.dataset }, scene: rect(scene), viewBox: scene.getAttribute('viewBox'),
      foreign: { rect: rect(foreign), x: Number(foreign.getAttribute('x')), y: Number(foreign.getAttribute('y')),
        width: Number(foreign.getAttribute('width')), height: Number(foreign.getAttribute('height')) },
      rigRect: rect(rig), images, targets, sample: { src: sampled.getAttribute('src'), opaque, digest: digest.toString(16) },
      mounted: [...rig.querySelectorAll('[data-mounted-carry]')].map(node => ({ ...node.dataset })),
      face: !!rig.querySelector('[data-hunter-face-surface]'), mask: !!rig.querySelector('[data-rig-biomask-pigment-v131]'),
      laser: !!rig.querySelector('[data-hunter-laser-beam], [data-rig-slot="laser-beam"]'),
      wear: [...rig.querySelectorAll('[data-piece-wear]')].map(node => ({ ...node.dataset })),
      transitions: [...rig.querySelectorAll('[style]')].filter(node => node.style.transform).map(node => ({
        slot: node.dataset.rigSlot, duration: getComputedStyle(node).transitionDuration, property: getComputedStyle(node).transitionProperty,
        transform: getComputedStyle(node).transform,
      })),
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      dialogue: document.querySelector('[data-endgame-encounter] > [role="status"]')?.textContent,
      sceneLabel: scene.getAttribute('aria-label'), net: !!scene.querySelector('[data-earth-duel-net]'),
    };
  });
}
async function verifyRig(label) {
  const state = await observe(), data = await dom(); geometry.push({ scenario, label, appearanceChoice: state.appearanceChoice, data });
  const f = data.foreign;
  check(`${label}: production native rig replaces the schematic hunter`, data.hunter.earthDuelHunter === 'native-rig' && data.rig.rigPoseSource === 'native');
  check(`${label}: all equipped image layers are decoded and a body source has visible pixels`, data.images.length > 10 && data.images.every(image => image.loaded) && data.sample.opaque > 0);
  check(`${label}: scene remains 600x180 and the registered body stays inside it`, data.viewBox === '0 0 600 180'
    // Chromium rounds the responsive CSS height to 1/64 px; compare pixels.
    && closeTo(data.scene.height, data.scene.width * 180 / 600, .02)
    && f.x >= 0 && f.y >= 0 && f.x + f.width <= 600 && f.y + f.height <= 180
    && closeTo(data.rigRect.width, f.rect.width) && closeTo(data.rigRect.height, f.rect.height));
  check(`${label}: body and equipment retain one ground registration and no horizontal page overflow`, data.hunter.earthDuelHunterFoot === '170:150'
    && closeTo(f.x + f.width / 2, 170) && !data.horizontalOverflow && data.rig.rigFraming === 'none');
  check(`${label}: capture keeps the equipped weapons stowed and never aims a laser`, data.hunter.earthDuelHunterStowed === 'true'
    && data.hunter.earthDuelHunterActionArt === 'native-hold-net-clip-unavailable' && data.rig.aiming === 'false' && !data.laser
    && !data.images.some(image => /^(?:weapon-combistick|weapon-smart-disc|produced-weapon-)/.test(image.slot ?? '') && image.opacity > 0)
    && data.images.filter(image => image.slot === 'wristblades' || image.slot?.startsWith('produced-wristblades-')).every(image => image.opacity === 0));
  check(`${label}: native encounter text agrees with the current reducer state`, !!state.dialogue && data.dialogue === state.dialogue);
  return { state, data };
}
async function chooseAppearance(name) {
  await page.locator('[data-qa-appearance]').selectOption(name);
  await page.waitForFunction(expected => window.__reserveEndgameHunterV6().appearanceChoice === expected, name);
  await ready();
}
async function play(method = 'keyboard') {
  const before = await observe(), action = before.recommended;
  assert(action && before.view?.phase === 'duel', 'a real playable cue is required');
  if (method === 'click') await page.locator('[data-endgame-encounter]').getByRole('button', { name: before.actionLabels[action], exact: true }).click();
  else {
    const keys = { strike: 'f', parry: 'g', dodge: 'Space', feint: 'r', pursue: 't' };
    await page.locator('h1').click(); await page.keyboard.press(keys[action]);
  }
  await page.waitForFunction(count => window.__reserveEndgameHunterV6().commands.length === count + 1, before.commands.length);
  const after = await observe();
  const nativeProgress = action === 'strike'
    ? after.view.targetHealth === before.view.targetHealth - 1 && after.view.exchange === before.view.exchange
    : after.view.exchange === before.view.exchange + 1 && after.view.opening;
  check(`${method}: ${action} advances one native command`, after.commands.at(-1)?.ok && after.commands.at(-1)?.origin === 'production-ui'
    && after.commands.at(-1)?.command.action === action && nativeProgress);
  return after;
}

try {
  browser = await chromium.launch({ executablePath: process.env.RESERVE_QA_CHROMIUM ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
  browserVersion = browser.version();
  await open('desktop', { width: 1000, height: 980 });
  let result = await verifyRig('classic-equipped'), data = result.data;
  check('native prelude opens a source-backed live encounter without an invented phase', result.state.commands.length === 1
    && result.state.commands[0].origin === 'initial-native-command' && result.state.view.phase === 'duel'
    && result.state.state.captureIntakeV1?.active?.captive === 'dune-burrower');
  check('original target image is decoded beside the modular hunter', data.targets.length === 1 && data.targets[0].width > 0);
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
  await play('click'); await play('keyboard'); await ready();
  data = await dom();
  check('confirmed exchanges drive the authored hold sample', Number(data.hunter.earthDuelHunterSample) === ((await observe()).view.exchange % 8) / 8);
  check('body, equipped layers, painted surfaces and wear share the same easing', data.transitions.length > 10
    && data.transitions.every(row => row.duration === '0.18s' && row.property === 'transform'));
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

  const sizes = {}, bodySources = {};
  for (const body of ['classic', 'elder', 'super', 'feral', 'huntress', 'young', 'assassin-proxy']) {
    await chooseAppearance(body); result = await verifyRig(body); sizes[body] = result.data.foreign.height; bodySources[body] = result.data.sample.src;
    check(`${body}: selected body identity reaches the real rig`, result.data.rig.bodyMorph === (body === 'assassin-proxy' ? 'super' : body));
    await shot('body-' + body, page.locator('[data-earth-duel-v208]'));
  }
  check('six native morphologies load distinct body cutouts', new Set(Object.entries(bodySources).filter(([id]) => id !== 'assassin-proxy').map(([, src]) => src)).size === 6);
  check('authored tall and young statures remain different at one scene scale', sizes.super > sizes.classic * 1.17
    && sizes.young < sizes.classic * .77 && sizes['assassin-proxy'] > sizes.classic * 1.5);
  data = await dom();
  check('Assassin anatomy stays explicitly marked as a proxy awaiting dedicated art', data.hunter.earthDuelHunterMorphology === 'anatomical-proxy-awaiting-dedicated-digitigrade-body');
  await chooseAppearance('rhino'); data = (await verifyRig('modular-rhino')).data;
  check('installed Rhino body and selected modular mask load without legacy fallback', data.rig.userVariant === 'series02-rhino-rider'
    && data.rig.userVariantStatus === 'modular' && data.rig.mask !== 'off' && data.hunter.earthDuelHunterMaskWorn === 'true');
  await shot('modular-rhino', page.locator('[data-earth-duel-v208]'));
  await chooseAppearance('rhino-bare'); data = (await verifyRig('modular-rhino-bare')).data;
  check('removing the modular mask is independent of the legacy mask id', (await observe()).presentation.appearance.biomaskId !== null
    && data.rig.mask === 'off' && data.rig.userVariantStatus === 'modular' && data.hunter.earthDuelHunterMaskWorn === 'false');
  await shot('modular-rhino-bare', page.locator('[data-earth-duel-v208]'));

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
  await page.waitForFunction(() => window.__reserveEndgameHunterV6().state.capture === null);
  const released = await observe();
  check('native release closes the capture without a captive, pending admission or dishonor', released.commands.at(-1).command.type === 'capture-release'
    && released.commands.at(-1).ok && released.state.captureIntakeV1?.active == null && released.state.captureIntakeV1?.pending == null
    && released.state.hold.length === 0 && released.state.reserve.length === 0 && released.state.dishonor === 0);
  await shot('released-alive'); await close();

  await open('mobile-reduced', { width: 390, height: 844 }, true);
  await chooseAppearance('assassin-proxy'); result = await verifyRig('mobile-largest');
  check('OS reduced-motion preference is forwarded into the production pose', result.state.reducedMotion
    && result.data.hunter.earthDuelHunterReducedMotion === 'true' && result.data.hunter.earthDuelHunterSample === '0'
    && result.data.transitions.every(row => row.duration === '0s'));
  check('largest supported body preserves the 600x180 frame on a narrow viewport', result.data.scene.width < 390
    && result.data.foreign.rect.x >= result.data.scene.x && result.data.foreign.rect.right <= result.data.scene.right
    && result.data.foreign.rect.y >= result.data.scene.y && result.data.foreign.rect.bottom <= result.data.scene.bottom);
  await play('click'); await play('keyboard'); await ready(); data = await dom();
  check('reduced motion keeps pose sample fixed while real commands continue', (await observe()).view.exchange === 1
    && (await observe()).commands.length === 3 && data.hunter.earthDuelHunterSample === '0'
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
    await fs.writeFile(path.join(out, 'failure-dom.html'), await page.content()).catch(error => console.error('Failure DOM could not be saved:', error.message));
    await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: true }).catch(() => {});
    traces.push({ scenario, stage: 'failure', snapshot: await observe().catch(() => null) });
  }
} finally {
  await context?.close(); await browser?.close();
  await new Promise(resolve => server.close(resolve));
  const report = { recipe: 'reserve-endgame-hunter-browser-v6', startedAt, finishedAt: new Date().toISOString(), gitHead, worktreeStatus,
    passed: !failure, checks, failure, browserVersion, viewports, screenshots, traces, geometry,
    sourceHashes, bundleHashes, assetHashes, assetOrigins, changedSources, changedAssets, peakGitReaders,
    errors, missing, requestFailures, assetFailures,
    scope: 'Real Chromium, production EndgamePanel/EarthDuelScene/HunterRig, decoded original assets, native reducer and real keyboard/click controls. Campaign prerequisites and costumes declared in the fixture; initial capture started by the native reducer in memory.',
    limitations: ['No full GameClient campaign navigation, persisted save or reserve admission was exercised.',
      'No network service or inventory writer is stubbed into the exercised path; the fixture supplies campaign prerequisites and holds reducer state in React memory.',
      'Loaded pixels, frame bounds and shared easing do not certify canonical 1:1 anatomy or artwork quality.',
      'The native hold pose has no authored net-throw clip; Assassin remains an explicit anatomical proxy.',
      'Visual review must use the attached screenshots at their native scale.'],
  };
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: !failure, checks: checks.length, screenshots: screenshots.length,
    sourceHashes: Object.keys(sourceHashes).length, assetHashes: Object.keys(assetHashes).length, out, failure }));
}
if (failure) process.exitCode = 1;
