/** Browser proof of the worn Falmer frames, actual save owner, controls and loading recovery. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'production/mounted-refinement-20261206/falmer/browser');
mkdirSync(output, { recursive: true });
const frames = JSON.parse(readFileSync(resolve(root, 'app/game/data/userFalmerMaskAnimation.json'), 'utf8')).frames;
const built = await build({ absWorkingDir: root, entryPoints: ['tests/browser/falmer-mask-animation.fixture.tsx'],
  bundle: true, write: false, jsx: 'automatic', platform: 'browser', target: 'es2022',
  outfile: '/tmp/yautja-falmer-review/fixture.js', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = built.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = resolve(root, 'public');
const missing = new Set(), errors = [], checks = [];
const server = createServer((request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:16px;background:#0a1410;color:#e2f3e7;font:16px Arial}*{box-sizing:border-box}button{font:inherit;padding:.45rem}a{color:#c7eab9}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return;
  }
  if (pathname === '/fixture.js' || pathname === '/fixture.css') {
    response.writeHead(200, { 'Content-Type': pathname.endsWith('.js') ? 'text/javascript' : 'text/css' });
    response.end(pathname.endsWith('.js') ? js : css); return;
  }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, '.' + decodeURIComponent(pathname));
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
    response.writeHead(200, { 'Content-Type': { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[extname(path)] ?? 'application/octet-stream' });
    response.end(readFileSync(path)); return;
  }
  missing.add(pathname); response.writeHead(404); response.end();
});
let browser;
const check = (name, details = {}) => { checks.push({ name, status: 'PASS', ...details }); console.log(name, JSON.stringify(details)); };
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(`${url}?reset=1`);
  await page.locator('[data-falmer-status="ready"]').waitFor();
  await page.clock.install();
  const preview = () => page.locator('[data-falmer-status]');
  const state = () => page.locator('[data-falmer-save]').textContent();
  const waitImages = async () => {
    await page.locator('[data-falmer-worn] [data-rig-frame-ready="true"]').waitFor();
    const box = await page.locator('[data-falmer-worn] [data-hunter-rig]').boundingBox();
    assert.ok(box && box.width > 100 && box.height > 200, 'the worn character needs a real visible viewport');
    return page.locator('[data-falmer-worn] img').evaluateAll(async images => {
    await Promise.all(images.map(image => image.decode().catch(() => {})));
    return images.filter(image => !image.naturalWidth).map(image => image.getAttribute('src'));
    });
  };
  const maskSrc = () => page.locator('[data-falmer-worn] [data-rig-slot="user-variant-mask"]').getAttribute('src');
  for (const rider of ['rhino', 'biomech']) {
    await page.locator(`[data-falmer-rider="${rider}"]`).click();
    const saved = await state();
    const slider = page.locator('[data-falmer-slider]');
    await slider.focus(); await slider.press('Home');
    for (let index = 0; index < frames.length; index++) {
      if (index) await slider.press('ArrowRight');
      assert.deepEqual(await waitImages(), []);
      assert.equal(Number(await preview().getAttribute('data-falmer-frame-index')), index);
      assert.equal(await maskSrc(), frames[index].src);
      await page.locator('[data-falmer-comparison]').screenshot({ path: resolve(output, `${rider}-frame-${index}.png`) });
    }
    assert.equal(await state(), saved);
    check('Eight worn authored images render without changing equipped parts', { rider, images: frames.length });
    await page.locator('[data-falmer-direction]').click();
    assert.equal(await preview().getAttribute('data-falmer-facing'), '-1');
    assert.deepEqual(await waitImages(), []);
    await page.locator('[data-falmer-comparison]').screenshot({ path: resolve(output, `${rider}-open-left.png`) });
    await page.locator('[data-falmer-direction]').click();
    check('The worn mask follows the actual mirrored head', { rider });
  }
  const saved = await state();
  await page.locator('[data-falmer-action="close"]').click();
  await page.clock.runFor(450);
  const during = Number(await preview().getAttribute('data-falmer-frame-index'));
  assert.ok(during > 0 && during < 7);
  await page.locator('[data-falmer-pause]').click();
  await page.clock.runFor(600);
  assert.equal(Number(await preview().getAttribute('data-falmer-frame-index')), during);
  await page.locator('[data-falmer-pause]').click();
  await page.clock.runFor(1500);
  assert.equal(await maskSrc(), frames[0].src);
  await page.locator('[data-falmer-action="open"]').click();
  await page.clock.runFor(1500);
  assert.equal(await maskSrc(), frames[7].src);
  assert.equal(await state(), saved);
  check('Open, close and pause use real frames and leave the save untouched');
  await page.locator('[data-falmer-action="cycle"]').click();
  await page.clock.runFor(1000);
  assert.ok(Number(await preview().getAttribute('data-falmer-frame-index')) < 7);
  await page.locator('[data-falmer-pause]').click();
  check('Continuous opening and closing progresses beyond its held endpoint');
  await page.locator('[data-falmer-equip="open"]').click();
  assert.equal(JSON.parse(await state()).userVariant.partOverrides.mask, 'series02-mask-falmer-open');
  await page.goto(url);
  await page.locator('[data-falmer-status="ready"]').waitFor();
  assert.equal(await maskSrc(), frames[7].src);
  assert.equal(JSON.parse(await state()).userVariant.partOverrides.mask, 'series02-mask-falmer-open');
  check('Explicitly equipped endpoint survives the real save reload');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.runFor(50);
  await page.locator('[data-falmer-action="close"]').click();
  const held = await preview().getAttribute('data-falmer-frame-index');
  await page.clock.runFor(1500);
  assert.equal(await preview().getAttribute('data-falmer-frame-index'), held);
  await page.locator('[data-falmer-step]').click();
  assert.notEqual(await preview().getAttribute('data-falmer-frame-index'), held);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({ path: resolve(output, 'mobile-reduced-motion.png'), fullPage: true });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check('Reduced motion holds the pose; explicit image stepping and mobile remain usable');
  await page.locator('[data-falmer-remove]').click();
  assert.equal(await page.locator('[data-falmer-worn]').count(), 0);
  assert.equal(JSON.parse(await state()).userVariant.partOverrides.mask, null);
  check('A removed mask stays removed and cannot be reintroduced by the preview frame');
  await page.locator('[data-falmer-equip="closed"]').click();
  let blocked = true;
  await page.route('**/animation/opening-03.png', route => blocked ? route.fulfill({ status: 404 }) : route.continue());
  await page.goto(url);
  await page.locator('[data-falmer-status="error"]').waitFor();
  const failedSave = await state();
  blocked = false;
  await page.locator('[data-falmer-retry]').click();
  await page.locator('[data-falmer-status="ready"]').waitFor();
  assert.equal(await state(), failedSave);
  check('A deliberately failed intermediate can be retried without losing equipped parts');
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  execFileSync('python3', ['-c', `from PIL import Image\nfrom pathlib import Path\nr=Path(${JSON.stringify(output)})\nfor rider in ['rhino','biomech']:\n frames=[Image.open(r/f'{rider}-frame-{i}.png').convert('RGB') for i in list(range(8))+list(range(6,0,-1))]\n durations=[625 if i in (0,7) else 125 for i in list(range(8))+list(range(6,0,-1))]\n frames[0].save(r/f'{rider}-falmer-worn.gif',save_all=True,append_images=frames[1:],duration=durations,loop=0,disposal=2)\n`]);
  const sources = ['app/game/UserFalmerAnimationWorkbench.tsx', 'app/game/UserFalmerAnimationWorkbench.module.css',
    'app/game/userFalmerMaskAnimation.ts', 'app/game/data/userFalmerMaskAnimation.json', 'app/game/HunterRigPreview.tsx',
    'scripts/qa-falmer-mask-animation.mjs', 'tests/browser/falmer-mask-animation.fixture.tsx'];
  writeFileSync(resolve(output, 'report.json'), JSON.stringify({ status: 'PASS', checks, errors, missing: [...missing],
    browser: await browser.version(), sourceHashes: Object.fromEntries(sources.map(path => [path,
      createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex')])) }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: checks.length, output }));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
