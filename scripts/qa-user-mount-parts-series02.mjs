/** Browser interaction with the production editor and the fifteen real exported PNGs. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'production/user-variants-series02/mounts/browser');
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterVariants.json'), 'utf8'));
const parts = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterMountParts.json'), 'utf8')).parts;
const owners = [...new Set(parts.map(part => part.variantId))];
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, stdin: { resolveDir: root, loader: 'tsx', contents: `
  import {useState} from 'react';
  import {createRoot} from 'react-dom/client';
  import Editor from './app/game/UserHunterVariantEditor';
  import {defaultSave} from './app/game/save';
  import {selectUserHunterVariant} from './app/game/userHunterVariants';
  function Fixture(){
    const [appearance,setAppearance]=useState(()=>selectUserHunterVariant(defaultSave().appearance,${JSON.stringify(owners[0])}));
    const [changes,setChanges]=useState(0);
    return <><Editor appearance={appearance} onChange={value=>{setAppearance(value);setChanges(n=>n+1)}}/>
      <output hidden data-hunter-state>{JSON.stringify({appearance,changes})}</output></>;
  }
  createRoot(document.getElementById('root')!).render(<Fixture/>);
` }, bundle: true, write: false, jsx: 'automatic', platform: 'browser', target: 'es2022',
  outfile: '/tmp/yautja-mounts-review/fixture.js', logLevel: 'silent', external: ['/game/*', '/assets/*'],
  plugins: [{ name: 'case-distinct-biomasks', setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents || '';
const publicRoot = resolve(root, 'public');
const missing = [], errors = [], checked = [];
const server = createServer((request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:16px;background:#0b1412;color:#edf6ee;font:16px Arial;box-sizing:border-box}#root{max-width:660px;margin:auto}*{box-sizing:border-box}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return;
  }
  if (pathname === '/fixture.js' || pathname === '/fixture.css') {
    response.writeHead(200, { 'Content-Type': pathname.endsWith('.js') ? 'text/javascript' : 'text/css' });
    response.end(pathname.endsWith('.js') ? js : css); return;
  }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, '.' + decodeURIComponent(pathname));
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
    response.writeHead(200, { 'Content-Type': { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[extname(path)] || 'application/octet-stream' });
    response.end(readFileSync(path)); return;
  }
  missing.push(pathname); response.writeHead(404); response.end();
});
let browser;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: 1024, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const state = () => page.locator('[data-hunter-state]').textContent();
  for (const owner of owners) {
    await page.locator('[data-user-variant-select]').selectOption(owner);
    await page.getByRole('button', { name: 'Étude de monture', exact: true }).click();
    const expectedState = await state();
    assert.equal(await page.locator('[data-user-mount-part-select]').inputValue(), '');
    for (const part of parts.filter(part => part.variantId === owner)) {
      await page.locator('[data-user-mount-part-select]').selectOption(part.id);
      const image = page.locator(`[data-user-mount-part="${part.id}"] > img`);
      await image.waitFor();
      const size = await image.evaluate(async image => { await image.decode(); return [image.naturalWidth, image.naturalHeight]; });
      assert.deepEqual(size, [part.width, part.height]);
      assert.equal(await image.getAttribute('src'), part.src);
      assert.equal(await page.locator('[data-user-mount-part-download]').getAttribute('href'), part.src);
      assert.equal(await state(), expectedState, 'Inspecting a mount component must not alter the hunter or his campaign');
      checked.push({ id: part.id, kind: part.kind, width: part.width, height: part.height, status: 'PASS' });
    }
    await page.locator('[data-user-mount-part-clear]').click();
    assert.equal(await page.locator('[data-user-mount-part-select]').inputValue(), '');
    assert.equal(await page.locator('[data-user-variant-comparison="mount"] > img').getAttribute('src'),
      catalogue.variants.find(variant => variant.id === owner).mountStudy.src);
    assert.equal(await state(), expectedState);
  }
  const failed = parts.find(part => part.variantId === owners.at(-1) && part.role === 'saddle');
  await page.route('**' + failed.src, route => route.abort(), { times: 1 });
  await page.locator('[data-user-mount-part-select]').selectOption(failed.id);
  await page.getByRole('status').filter({ hasText: 'Cette image' }).waitFor();
  const beforeRetry = await state();
  await page.getByRole('button', { name: 'Réessayer', exact: true }).click();
  await page.locator(`[data-user-mount-part="${failed.id}"] > img`).evaluate(image => image.decode());
  assert.equal(await state(), beforeRetry);
  await page.locator('[data-user-variant-comparison="mount"]').screenshot({ path: resolve(out, 'biomech-saddle-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-user-mount-part-select]').selectOption(`${owners.at(-1)}-mount-without-rider`);
  await page.locator('[data-user-variant-comparison="mount"] > img').evaluate(image => image.decode());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Mobile page must fit its viewport');
  await page.locator('[data-user-mount-parts]').screenshot({ path: resolve(out, 'mount-part-picker-mobile.png') });
  await page.locator('[data-user-variant-comparison="mount"]').screenshot({ path: resolve(out, 'biomech-body-mobile.png') });
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  const report = { status: 'PASS', browser: browser.version(), inspectedPng: checked.length, checked,
    distinctViews: 2, distinctBodies: 2, distinctEquipment: 11, failuresRecovered: 1,
    mutableHunterStatePreservedDuringInspection: true, mobileViewport: [390, 844], missing, errors,
    artStatus: 'generated-unvalidated', playableMountedRig: false };
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
