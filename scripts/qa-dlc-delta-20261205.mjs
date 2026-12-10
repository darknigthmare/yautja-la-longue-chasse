import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'production/dlc-delta-recovery-20261205/browser'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const read = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const manifests = await Promise.all(['rtsV242SourceRecovery20261205.json', 'archiveRecoveredCustomisationPr257Lot13.json'].map(file => read('app/game/data/' + file)));
try { manifests.push(await read('app/game/data/kokUrsaPortraitRecovery20261205.json')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const assets = manifests.flatMap(manifest => manifest.assets);
const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
const shortcuts = ['rts-v242-sources', 'customisation-pr257-lot13', ...(manifests.length > 2 ? ['kok-ursa-portrait-sources'] : [])];
const checks = [], decoded = [], comparisons = [], screenshots = [], httpErrors = [], pageErrors = [], servedAssets = new Map();
const record = (name, detail = {}) => checks.push({ name, ...detail });
await fs.mkdir(out, { recursive: true });
const bundleDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-dlc-delta-'));
const globalStyles = (await fs.readFile(path.join(root, 'app/globals.css'), 'utf8')).split('\nbutton,\n')[0].replace(/^@import.*;\s*/m, '');
const harness = `import React,{useState,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import Library from './app/game/RecentSpriteLibraryV85';
function Harness(){const[open,setOpen]=useState(false);const close=useCallback(()=>setOpen(false),[]);return <><button id="open-library" onClick={()=>setOpen(true)}>Ouvrir les archives</button>{open?<Library onClose={close}/>:<p id="closed-library">Archives fermées</p>}</>;}
createRoot(document.getElementById('root')).render(<Harness/>);`;
const bundle = await build({ stdin: { contents: harness, resolveDir: root, loader: 'tsx' }, bundle: true,
  outfile: path.join(bundleDir, 'preview.js'), platform: 'browser', format: 'esm', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', metafile: true });
const inputPaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')), 'scripts/qa-dlc-delta-20261205.mjs', 'app/globals.css'])].sort();
const executedInputs = await Promise.all(inputPaths.map(async file => { const bytes = await fs.readFile(path.resolve(root, file)); return { path: file, bytes: bytes.length, sha256: digest(bytes) }; }));
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Archives — dernières sources DLC</title><style>${globalStyles}</style><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script type="module" src="/preview.js"></script></body></html>`);
      return;
    }
    const base = /^\/preview\.(js|css)$/.test(url.pathname) ? bundleDir : path.join(root, 'public');
    const filename = path.resolve(base, '.' + decodeURIComponent(url.pathname));
    if (!filename.startsWith(base + '/')) { res.writeHead(403); res.end('Outside allowed source root'); return; }
    const bytes = await fs.readFile(filename);
    res.setHeader('content-type', filename.endsWith('.js') ? 'text/javascript' : filename.endsWith('.css') ? 'text/css' : filename.endsWith('.webp') ? 'image/webp' : /\.jpe?g$/i.test(filename) ? 'image/jpeg' : 'image/png');
    res.setHeader('content-length', bytes.length);
    if (base !== bundleDir) servedAssets.set(url.pathname, { src: url.pathname, bytes: bytes.length, sha256: digest(bytes) });
    res.end(bytes);
  } catch (error) { res.writeHead(error.code === 'ENOENT' ? 404 : 500); res.end('Source unavailable'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}), args: ['--no-sandbox', ...JSON.parse(process.env.CHROMIUM_ARGS_JSON || '[]')], headless: true });
const browserVersion = browser.version();
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
page.setDefaultTimeout(15_000);
page.on('pageerror', error => pageErrors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
const count = (amount, current = 1) => page.getByText(`${amount.toLocaleString('fr')} fiche(s) · page ${amount ? current : 0} sur ${Math.ceil(amount / 18)}`, { exact: true });
const history = () => page.getByLabel('Inclure les anciennes versions et sources provisoires', { exact: true });
const shortcut = key => page.locator(`[data-recovered-pack="${key}"]`);
const capture = async (filename, target) => {
  const file = path.join(out, filename);
  if (target) { await target.scrollIntoViewIfNeeded(); await target.screenshot({ path: file }); }
  else await page.screenshot({ path: file, fullPage: false });
  const bytes = await fs.readFile(file);
  screenshots.push({ file: filename, bytes: bytes.length, sha256: digest(bytes), viewport: page.viewportSize() });
};
let result;
try {
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.locator('#open-library').click();
  await page.getByRole('dialog').waitFor();
  await count(library.RECENT_SPRITE_PREFERRED_V85.length).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Fermer la bibliothèque');
  record('opens-current-library-and-focuses-close-control');
  for (const [index, manifest] of manifests.entries()) {
    const pack = manifest.packs[0];
    await shortcut(shortcuts[index]).click();
    await count(manifest.assets.length).waitFor();
    assert.equal(await page.getByLabel('Pack').inputValue(), pack.id);
    assert.equal(await history().isChecked(), false);
    record('new-pack-shortcut', { pack: pack.id, count: manifest.assets.length });
    if (manifest.assets.length > 18) {
      for (let current = 2; current <= Math.ceil(manifest.assets.length / 18); current++) {
        await page.getByRole('button', { name: 'Page suivante', exact: true }).click();
        await count(manifest.assets.length, current).waitFor();
        assert.equal(await page.locator('button[aria-pressed]').count(), Math.min(18, manifest.assets.length - (current - 1) * 18));
      }
      assert.equal(await page.getByRole('button', { name: 'Page suivante', exact: true }).isDisabled(), true);
      record('pagination-covers-new-pack', { pack: pack.id });
    }
    await page.getByRole('searchbox').fill('source-inexistante-20261205-delta');
    await count(0).waitFor();
    await shortcut(shortcuts[index]).click();
    await count(manifest.assets.length).waitFor();
    assert.equal(await page.getByRole('searchbox').inputValue(), '');
    record('shortcut-clears-search-and-resets-page', { pack: pack.id });
    for (const kind of ['reference', 'decor', 'equipment', 'npc']) {
      await page.getByLabel('Famille').selectOption(kind);
      await count(manifest.assets.filter(asset => asset.kind === kind).length).waitFor();
      record('family-filter', { pack: pack.id, kind });
    }
    await shortcut(shortcuts[index]).click();
    for (const group of [...new Set(manifest.assets.map(asset => asset.groupId))]) {
      await page.getByLabel('Clan ou groupe').selectOption(group);
      await count(manifest.assets.filter(asset => asset.groupId === group).length).waitFor();
    }
    await shortcut(shortcuts[index]).click();
    for (const asset of manifest.assets) {
      await page.getByRole('searchbox').fill(asset.identityId);
      await count(1).waitFor();
      const selected = page.locator(`[data-selected-sprite-v85="${asset.id}"]`);
      const image = selected.locator('[data-source-status-v85] img');
      await image.evaluate(async image => { await image.decode(); });
      const size = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight, src: new URL(image.currentSrc).pathname }));
      assert.deepEqual(size, { width: asset.width, height: asset.height, src: asset.src });
      assert.equal(servedAssets.get(asset.src)?.sha256, asset.sha256);
      assert.equal(await selected.getByRole('link', { name: 'Image originale', exact: true }).getAttribute('href'), asset.src);
      await selected.locator('details').first().locator('summary').click();
      if (asset.sourceDelivery) assert.equal(await selected.getByRole('link', { name: `Livraison Git publiée · PR #${asset.sourceDelivery.pullRequest}`, exact: true }).getAttribute('href'), asset.sourceDelivery.url);
      assert((await selected.textContent()).includes(asset.sha256));
      if (asset.sourceReferences?.length) {
        const refs = selected.locator('[data-source-references-v85]');
        await refs.locator('summary').click();
        for (const reference of asset.sourceReferences) {
          if (typeof reference === 'string') {
            assert.equal(await refs.locator(`a[data-source-reference-url-v85][href="${reference}"]`).count(), 1);
          } else {
            const refImage = refs.locator(`img[src="${reference.src}"]`);
            await refImage.scrollIntoViewIfNeeded();
            await refImage.evaluate(async image => { await image.decode(); });
            assert.equal(servedAssets.get(reference.src)?.sha256, reference.sha256);
            const refSize = await refImage.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
            assert.deepEqual(refSize, { width: reference.width, height: reference.height });
            if (reference.publicationUrl) assert.equal(await refImage.locator('xpath=ancestor::figure[1]').locator(`a[data-source-reference-publication-v85][href="${reference.publicationUrl}"]`).count(), 1);
            comparisons.push({ asset: asset.id, src: reference.src, sha256: reference.sha256, ...refSize });
          }
        }
      }
      while (await selected.locator('details[open]').count()) await selected.locator('details[open]').first().locator('summary').click();
      decoded.push({ id: asset.id, ...size, sha256: asset.sha256 });
      record('native-source-decoded-with-matching-provenance', { id: asset.id });
      if (index === 1 || index === 2 || /carry-left-corrected|beacon.*active|rescue.*evac/.test(asset.sourcePath)) await capture('desktop-' + asset.id.replace(/[^a-z0-9-]/gi, '-') + '.png', selected);
    }
  }
  for (const [key, packId, expected, historicalCount] of [
    ['customisation-pr257', 'customisation-lot08-pr257-sources', 4, 5],
    ['customisation-pr257-lot09', 'customisation-lot09-pr257-sources', 3, 8],
    ['customisation-pr257-lot10', 'customisation-lot10-pr257-sources', 2, 10],
  ]) {
    await shortcut(key).click();
    await count(expected).waitFor();
    await history().check();
    await count(historicalCount).waitFor();
    await shortcut(key).click();
    await count(expected).waitFor();
    assert.equal(await history().isChecked(), false);
    record('historical-selection-policy-preserved', { pack: packId, current: expected, history: historicalCount });
  }
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [index, manifest] of manifests.entries()) {
      await shortcut(shortcuts[index]).click();
      await count(manifest.assets.length).waitFor();
      const selected = page.locator('[data-selected-sprite-v85]');
      await selected.locator('[data-source-status-v85] img').evaluate(async image => { await image.decode(); });
      const overflow = await page.getByRole('dialog').evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
      assert(overflow.scroll <= overflow.client + 1, JSON.stringify(overflow));
      if (index === 1) {
        // A tall card extends beyond the overlay scrollport. Capture its image
        // and its final controls in the actual viewport, instead of requesting
        // one clipped element screenshot of the whole card.
        const source = selected.locator('[data-source-status-v85]');
        await source.scrollIntoViewIfNeeded();
        const sourceBox = await source.boundingBox();
        assert(sourceBox && sourceBox.y >= 0 && sourceBox.y + sourceBox.height <= page.viewportSize().height);
        await capture(`mobile-${width}-${shortcuts[index]}-image.png`);
        const original = selected.getByRole('link', { name: 'Image originale', exact: true });
        await original.scrollIntoViewIfNeeded();
        const linkBox = await original.boundingBox();
        assert(linkBox && linkBox.y >= 0 && linkBox.y + linkBox.height <= page.viewportSize().height);
        await capture(`mobile-${width}-${shortcuts[index]}-details.png`);
      } else {
        await capture(`mobile-${width}-${shortcuts[index]}.png`, selected);
      }
      record('mobile-image-and-layout', { width, pack: manifest.packs[0].id });
    }
  }
  await page.keyboard.press('Escape');
  await page.locator('#closed-library').waitFor();
  assert.equal(await page.locator('#open-library').evaluate(element => element === document.activeElement), true);
  assert.equal(decoded.length, assets.length);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(httpErrors, []);
  record('escape-closes-and-restores-focus');
  result = { status: 'PASS', scope: 'Real React archive component, CSS and native sources in an isolated browser harness; no complete campaign or production build is inferred.', checkedAt: new Date().toISOString(), browserVersion, assets: assets.length, checks, decoded, comparisons, screenshots, pageErrors, httpErrors, executedInputs, servedAssets: [...servedAssets.values()] };
} catch (error) {
  result = { status: 'FAIL', checkedAt: new Date().toISOString(), browserVersion, error: error.stack, checks, decoded, comparisons, screenshots, pageErrors, httpErrors, executedInputs, servedAssets: [...servedAssets.values()] };
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(result, null, 2) + '\n');
  await fs.rm(bundleDir, { recursive: true, force: true });
}
console.log(JSON.stringify({ status: result.status, checks: checks.length, decoded: decoded.length, comparisons: comparisons.length, screenshots: screenshots.length, pageErrors, httpErrors, error: result.error }, null, 2));
