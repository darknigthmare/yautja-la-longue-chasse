import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, process.env.MOUNT_CARRY_QA_OUTPUT ?? 'production/mounted-refinement-20261206/carry/browser');
mkdirSync(output, { recursive: true });
const bundle = await build({ entryPoints: [resolve(root, 'tests/browser/mounted-carry-refinement.fixture.tsx')], bundle: true,
  write: false, platform: 'browser', target: 'es2022', jsx: 'automatic', outfile: '/tmp/yautja-carry-review/fixture.js', logLevel: 'silent',
  external: ['/game/*', '/assets/*'] });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = resolve(root, 'public'), errors = [], missing = new Set(), checks = [];
const check = (name, details = {}) => { checks.push({ name, status: 'PASS', ...details }); console.log(name); };
const server = createServer((request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:16px;background:#0a1410;color:#e2f3e7;font:16px Arial}*{box-sizing:border-box}button{font:inherit;padding:.45rem}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return;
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
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(url);
  await page.locator('[data-mounted-status="ready"]').waitFor();
  await page.clock.install();
  const state = () => page.locator('[data-carry-saved-state]').textContent();
  const actor = () => page.locator('[data-mounted-preview]').first();
  const pause = async () => {
    if (await page.locator('[data-mounted-pause]').getAttribute('aria-pressed') !== 'true') await page.locator('[data-mounted-pause]').click();
  };
  const waitImages = async () => {
    await page.locator('[data-mounted-status="ready"]').waitFor();
    const failed = await page.locator('[data-mounted-preview] img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode().catch(() => {})));
      return images.filter(image => !image.naturalWidth).map(image => image.getAttribute('src'));
    });
    assert.deepEqual(failed, []);
  };
  const cases = { native: ['combistick', 'smart-disc'], rhino: ['polearm'], biomech: ['polearm', 'sword'], bow: ['smart-disc', 'yautja-bow'], empty: [] };
  for (const [kind, expected] of Object.entries(cases)) {
    await page.locator(`[data-qa-carry="${kind}"]`).click();
    await waitImages(); await pause();
    const assets = await page.locator('[data-mounted-carry]').evaluateAll(nodes => nodes.map(node => ({
      weapon: node.getAttribute('data-equipment-id'),
      state: node.getAttribute('data-carry-state'), asset: node.getAttribute('data-asset-id'),
    })));
    assert.deepEqual(assets.map(a => a.weapon).sort(), [...expected].sort());
    if (kind === 'native') assert.equal(assets.find(a => a.weapon === 'combistick').state, 'folded');
    if (kind === 'rhino') assert.equal(assets[0].asset, 'user-series02-rhino-rider-weapon-1');
    if (kind === 'biomech') assert.ok(assets.every(a => a.asset.startsWith('user-series02-biomech-rider-weapon-')));
    const saved = await state();
    await actor().screenshot({ path: resolve(output, `${kind}-carry-right.png`) });
    await page.locator('[data-mounted-direction]').click();
    await actor().screenshot({ path: resolve(output, `${kind}-carry-left.png`) });
    await page.locator('[data-mounted-action-control="walk"]').click();
    await page.locator('[data-mounted-next-frame]').click();
    assert.equal(await state(), saved, 'view and action changes must not edit equipped identities');
    await page.locator('[data-mounted-direction]').click();
    check('Actual equipped models remain visible and unchanged while riding', { kind, assets });
  }
  await page.route('**/weapons/registered/combistick-folded.webp', route => route.abort('failed'));
  await page.locator('[data-qa-carry="native"]').click();
  await page.locator('[data-mounted-status="error"]').waitFor();
  const beforeRetry = await state();
  await page.unroute('**/weapons/registered/combistick-folded.webp');
  await page.locator('[data-mounted-retry]').click();
  await waitImages();
  assert.equal(await state(), beforeRetry);
  check('Missing carried image enters the shared error state and retry preserves the save', { intentionalAborts: 1 });
  await page.locator('[data-qa-carry="rhino"]').click();
  await waitImages();
  const persisted = await state();
  await page.reload();
  await page.locator('[data-mounted-status="ready"]').waitFor();
  assert.equal(await state(), persisted);
  check('Both appearance and real loadout survive save and reload');
  await page.locator('[data-qa-editor]').click();
  await page.locator('[data-user-falmer-view]').click();
  await page.locator('[data-falmer-equip="closed"]').click();
  await page.locator('[data-falmer-status="ready"]').waitFor();
  await page.waitForFunction(() => {
    const box = document.querySelector('[data-falmer-worn] [data-hunter-rig]')?.getBoundingClientRect();
    return box && box.width > 100 && box.height > 200;
  });
  const closedSave = await state();
  await page.locator('[data-falmer-action="open"]').click();
  await page.clock.runFor(2500);
  assert.equal(await page.locator('[data-falmer-status]').getAttribute('data-falmer-frame-index'), '7');
  assert.equal(await state(), closedSave, 'playing an opening does not silently equip a different saved endpoint');
  await page.locator('[data-falmer-workbench]').screenshot({ path: resolve(output, 'falmer-in-collection-open.png') });
  await page.locator('[data-falmer-slider]').press('Home');
  for (let i = 0; i < 4; i++) await page.locator('[data-falmer-slider]').press('ArrowRight');
  assert.equal(await page.locator('[data-falmer-status]').getAttribute('data-falmer-frame-index'), '4');
  await page.locator('[data-falmer-workbench]').screenshot({ path: resolve(output, 'falmer-in-collection-intermediate.png') });
  assert.equal(await state(), closedSave);
  await page.locator('[data-falmer-equip="open"]').click();
  await page.locator('[data-falmer-status="ready"]').waitFor();
  const openSave = await state();
  assert.notEqual(openSave, closedSave);
  await page.reload();
  assert.equal(await state(), openSave);
  check('Collection entry plays Falmer on the visible hunter and only explicit equip persists an endpoint');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-qa-editor]').click(); await page.locator('[data-user-falmer-view]').click();
  await page.locator('[data-falmer-status="ready"]').waitFor();
  await page.locator('[data-falmer-workbench]').screenshot({ path: resolve(output, 'falmer-collection-mobile.png') });
  check('Integrated Falmer collection renders at mobile width');
  assert.deepEqual([...missing], []); assert.deepEqual(errors, []);
  const sources = ['app/game/hunterMountedCarry.ts', 'app/game/mountedGripHands.ts', 'app/game/MountedHunterPreview.tsx',
    'app/game/hunterMountedPose.ts', 'app/game/HunterRigPreview.tsx', 'app/game/UserMountedAnimationWorkbench.tsx',
    'app/game/userHunterMountAnimations.ts', 'app/game/UserHunterVariantEditor.tsx', 'app/game/UserFalmerAnimationWorkbench.tsx',
    'tests/browser/mounted-carry-refinement.fixture.tsx', 'scripts/qa-mounted-carry-refinement.mjs'];
  writeFileSync(resolve(output, 'report.json'), JSON.stringify({ status: 'PASS', checks, errors, missing: [...missing],
    browser: await browser.version(), sourceHashes: Object.fromEntries(sources.map(path => [path, createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex')])) }, null, 2) + '\n');
} catch (error) {
  writeFileSync(resolve(output, 'failure.json'), JSON.stringify({ status: 'FAIL', checks, errors, missing: [...missing], error: String(error.stack ?? error) }, null, 2) + '\n');
  throw error;
} finally {
  await browser?.close();
  server.close();
}
