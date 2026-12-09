import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

// Exercise the real read-only gallery and native V182 archive sources. This
// harness does not substitute game logic, missing files, images or API results.
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output = path.resolve(process.argv[2] || path.join(root, 'production/dlc-v182-recovery-20261205/browser'));
const require = createRequire(path.join(root, 'package.json'));
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const digest = value => createHash('sha256').update(value).digest('hex');
const read = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const manifestPath = 'app/game/data/phgV182ArchiveRecovery20261205.json';
const manifest = await read(manifestPath);
const baseline = await read('production/dlc-v182-recovery-20261205/baseline.json');
const library = homeworldSceneSsrV78(root).load('app/game/systems/recentSpriteLibraryV85.ts');
const packId = 'phg-v182-archive-sources-20261205';
const assets = manifest.assets;
const original = assets.find(asset => /original-3q-alpha-DRAFT\.png$/.test(asset.insideArchive || asset.sourcePath));
assert(original, 'The archived principal concept must have an explicit record');
assert.equal(assets.length, 10);
assert.equal(new Set(assets.map(asset => asset.sha256)).size, 9);
assert(assets.every(asset => asset.packId === packId && asset.preferredVersion === false));
assert.equal(library.RECENT_SPRITE_PREFERRED_V85.length, baseline.preferred.count);
assert.equal(library.RECENT_SPRITE_PREFERRED_V85.length, 2784);
assert.equal(library.RECENT_SPRITE_ASSETS_V85.length, baseline.assets.count + 10);
assert.equal(library.RECENT_SPRITE_LIBRARY_V85.packs.length, baseline.packs.count + 1);
const checks = [], decoded = [], comparisons = [], screenshots = [];
const pageErrors = [], consoleErrors = [], httpErrors = [], failedRequests = [];
const servedAssets = new Map();
const record = (name, detail = {}) => checks.push({ name, ...detail });
record('archive-only-records-and-unchanged-preferred-count', {
  records: assets.length, distinctPngContents: 9, preferred: 2784,
  total: library.RECENT_SPRITE_ASSETS_V85.length, packs: library.RECENT_SPRITE_LIBRARY_V85.packs.length,
});
await fs.mkdir(output, { recursive: true });
const bundleDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-phg-v182-gallery-'));
const globalStyles = (await fs.readFile(path.join(root, 'app/globals.css'), 'utf8')).split('\nbutton,\n')[0].replace(/^@import.*;\s*/m, '');
const harness = `import React,{useState,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import Library from './app/game/RecentSpriteLibraryV85';
function Harness(){const[open,setOpen]=useState(false);const close=useCallback(()=>setOpen(false),[]);return <><button id="open-library" onClick={()=>setOpen(true)}>Ouvrir les archives</button>{open?<Library onClose={close}/>:<p id="closed-library">Archives fermées</p>}</>;}
createRoot(document.getElementById('root')).render(<Harness/>);`;
const bundle = await build({
  stdin: { contents: harness, resolveDir: root, loader: 'tsx' }, bundle: true,
  outfile: path.join(bundleDir, 'preview.js'), platform: 'browser', format: 'esm', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', metafile: true,
});
const inputPaths = [...new Set([
  ...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')),
  'scripts/qa-phg-v182-gallery-20261205.mjs', 'app/globals.css',
])].sort();
const executedInputs = await Promise.all(inputPaths.map(async file => {
  const bytes = await fs.readFile(path.resolve(root, file));
  return { path: file, bytes: bytes.length, sha256: digest(bytes) };
}));
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Archives — PHG V182</title><style>${globalStyles}</style><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script type="module" src="/preview.js"></script></body></html>`);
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
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500);
    res.end('Source unavailable');
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  args: ['--no-sandbox', ...JSON.parse(process.env.CHROMIUM_ARGS_JSON || '[]')], headless: true,
});
const browserVersion = browser.version();
const page = await browser.newPage({ viewport: { width: 1440, height: 1400 } });
page.setDefaultTimeout(15_000);
page.on('pageerror', error => pageErrors.push(error.message));
page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
page.on('response', response => {
  if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() });
});
page.on('requestfailed', request => failedRequests.push({ path: new URL(request.url()).pathname, error: request.failure()?.errorText }));
const count = amount => page.getByText(`${amount.toLocaleString('fr')} fiche(s) · page ${amount ? 1 : 0} sur ${Math.ceil(amount / 18)}`, { exact: true });
const history = () => page.getByLabel('Inclure les anciennes versions et sources provisoires', { exact: true });
const shortcut = key => page.locator(`[data-recovered-pack="${key}"]`);
const newShortcut = () => shortcut('phg-v182-archive-sources');
const selected = () => page.locator('[data-selected-sprite-v85]');
const summary = () => page.locator('[data-phg-v182-archive-summary]');
const capture = async (filename, target) => {
  const file = path.join(output, filename);
  if (target) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= page.viewportSize().height + 1,
      'Capture target must fit inside the actual overlay viewport: ' + JSON.stringify(box));
    await target.screenshot({ path: file });
  } else {
    await page.screenshot({ path: file, fullPage: false });
  }
  const bytes = await fs.readFile(file);
  screenshots.push({ file: filename, bytes: bytes.length, sha256: digest(bytes), viewport: page.viewportSize() });
};
const selectAsset = async asset => {
  await page.getByRole('searchbox').fill(asset.identityId);
  await count(1).waitFor();
  assert.equal(await selected().getAttribute('data-selected-sprite-v85'), asset.id);
  await selected().locator('[data-source-status-v85] img').evaluate(image => image.decode());
};
let result;
try {
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.locator('#open-library').click();
  await page.getByRole('dialog').waitFor();
  await count(2784).waitFor();
  assert.equal(await history().isChecked(), false);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Fermer la bibliothèque');
  record('opens-current-library-with-history-off-and-close-focused');

  await newShortcut().click();
  await count(10).waitFor();
  assert.equal(await page.getByLabel('Pack').inputValue(), packId);
  assert.equal(await history().isChecked(), true);
  const packText = await summary().textContent();
  assert.match(packText, /1 concept/);
  assert.match(packText, /9 dérivés/);
  assert.match(packText, /10 fichiers pour 9 images distinctes/);
  assert.match(packText, /non équipables/);
  assert.match(packText, /phase 04 et le masque rouge sont identiques/);
  record('historical-shortcut-and-honest-pack-summary');

  await history().uncheck();
  await count(0).waitFor();
  await summary().getByText('Activez l’historique pour consulter ce lot.', { exact: false }).waitFor();
  assert.equal(await selected().count(), 0);
  record('history-off-hides-all-ten-drafts-and-explains-how-to-open-them');
  await history().check();
  await count(10).waitFor();
  record('history-on-restores-ten-drafts');

  for (const kind of ['reference', 'decor', 'equipment', 'npc']) {
    await page.getByLabel('Famille').selectOption(kind);
    await count(assets.filter(asset => asset.kind === kind).length).waitFor();
    record('family-filter', { kind });
  }
  await newShortcut().click();
  for (const group of [...new Set(assets.map(asset => asset.groupId))]) {
    await page.getByLabel('Clan ou groupe').selectOption(group);
    await count(assets.filter(asset => asset.groupId === group).length).waitFor();
    record('group-filter', { group });
  }
  await page.getByRole('searchbox').fill('v182-source-inexistante-20261205');
  await count(0).waitFor();
  await newShortcut().click();
  await count(10).waitFor();
  assert.equal(await page.getByRole('searchbox').inputValue(), '');
  assert.equal(await page.getByLabel('Famille').inputValue(), '');
  assert.equal(await page.getByLabel('Clan ou groupe').inputValue(), '');
  assert.equal(await history().isChecked(), true);
  record('shortcut-clears-all-filters-and-restores-historical-scope');

  for (const asset of assets) {
    await selectAsset(asset);
    const card = selected();
    const image = card.locator('[data-source-status-v85] img');
    const size = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight, src: new URL(image.currentSrc).pathname }));
    assert.deepEqual(size, { width: asset.width, height: asset.height, src: asset.src });
    assert.equal(servedAssets.get(asset.src)?.sha256, asset.sha256);
    assert.equal(await card.getByRole('link', { name: 'Image originale', exact: true }).getAttribute('href'), asset.src);
    assert.equal(await page.getByRole('button', { pressed: true }).getByText('Version conservée ou provisoire', { exact: true }).count(), 1);
    await card.locator('details').first().locator('summary').click();
    assert((await card.textContent()).includes(asset.sha256));
    assert((await card.textContent()).includes(asset.identityId));
    assert((await card.textContent()).includes(asset.sourcePath));
    if (asset.sourceDelivery) {
      assert.equal(await card.getByRole('link', { name: `Livraison Git publiée · PR #${asset.sourceDelivery.pullRequest}`, exact: true }).getAttribute('href'), asset.sourceDelivery.url);
    }
    const references = (asset.sourceReferences || []).filter(reference => typeof reference !== 'string');
    if (asset.id !== original.id) {
      assert.equal(references.length, 1, 'Each derived view must compare to its principal concept');
      assert.equal(references[0].sha256, original.sha256);
      assert.equal(references[0].src, original.src);
    }
    if (asset.sourceReferences?.length) {
      const refs = card.locator('[data-source-references-v85]');
      await refs.locator('summary').click();
      for (const reference of asset.sourceReferences) {
        if (typeof reference === 'string') {
          assert.equal(await refs.locator(`a[data-source-reference-url-v85][href="${reference}"]`).count(), 1);
        } else {
          const refImage = refs.locator(`img[src="${reference.src}"]`);
          await refImage.scrollIntoViewIfNeeded();
          await refImage.evaluate(image => image.decode());
          const refSize = await refImage.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
          assert.deepEqual(refSize, { width: reference.width, height: reference.height });
          assert.equal(servedAssets.get(reference.src)?.sha256, reference.sha256);
          if (reference.publicationUrl) {
            assert.equal(await refImage.locator('xpath=ancestor::figure[1]').locator(`a[data-source-reference-publication-v85][href="${reference.publicationUrl}"]`).count(), 1);
          }
          comparisons.push({ asset: asset.id, src: reference.src, sha256: reference.sha256, ...refSize });
        }
      }
    }
    decoded.push({ id: asset.id, ...size, sha256: asset.sha256 });
    record('native-archive-source-decoded-with-provenance-and-draft-status', { id: asset.id });
    await card.locator('details').first().locator('summary').click();
    if (/emitter-front-CROP-ONLY\.png$/.test(asset.insideArchive || asset.sourcePath)) {
      await capture('desktop-crop-original-comparison.png', card);
    }
    while (await card.locator('details[open]').count()) await card.locator('details[open]').first().locator('summary').click();
    if (asset.id === original.id) await capture('desktop-original-concept.png', card);
    if (/emissive-red-mask-study\.png$/.test(asset.insideArchive || asset.sourcePath)) await capture('desktop-red-mask-study.png', card);
  }
  assert.equal(decoded.length, 10);
  assert.equal(comparisons.length, 9);
  const mask = assets.find(asset => /emissive-red-mask-study\.png$/.test(asset.insideArchive || asset.sourcePath));
  const phase04 = assets.find(asset => /light-pulse-phase-04\.png$/.test(asset.insideArchive || asset.sourcePath));
  assert(mask && phase04 && mask.id !== phase04.id && mask.sha256 === phase04.sha256);
  assert.equal(servedAssets.get(mask.src)?.sha256, servedAssets.get(phase04.src)?.sha256);
  record('mask-and-phase04-remain-distinct-records-for-identical-pixels');

  await shortcut('customisation-pr257-lot13').click();
  await count(3).waitFor();
  assert.equal(await history().isChecked(), false);
  assert.equal(await page.getByLabel('Pack').inputValue(), 'customisation-lot13-pr257-sources-20261205');
  record('existing-current-shortcut-resets-history-off');
  await page.getByLabel('Pack').selectOption(packId);
  await count(0).waitFor();
  await summary().getByText('Activez l’historique pour consulter ce lot.', { exact: false }).waitFor();
  record('manual-pack-selection-respects-current-history-setting');

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await newShortcut().click();
    await count(10).waitFor();
    await selectAsset(original);
    const overflow = await page.getByRole('dialog').evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
    assert(overflow.scroll <= overflow.client + 1, JSON.stringify(overflow));
    const source = selected().locator('[data-source-status-v85]');
    await source.scrollIntoViewIfNeeded();
    const box = await source.boundingBox();
    assert(box && box.x >= 0 && box.x + box.width <= width + 1 && box.y >= 0 && box.y + box.height <= 844 + 1);
    if (width === 390) await capture('mobile-390-original-image.png');
    const originalLink = selected().getByRole('link', { name: 'Image originale', exact: true });
    await originalLink.scrollIntoViewIfNeeded();
    const linkBox = await originalLink.boundingBox();
    assert(linkBox && linkBox.x >= 0 && linkBox.x + linkBox.width <= width + 1 && linkBox.y >= 0 && linkBox.y + linkBox.height <= 844 + 1);
    if (width === 320) await capture('mobile-320-source-details.png');
    record('mobile-image-controls-and-no-horizontal-overflow', { width, height: 844, overflow });
  }
  await page.keyboard.press('Escape');
  await page.locator('#closed-library').waitFor();
  assert.equal(await page.locator('#open-library').evaluate(element => element === document.activeElement), true);
  record('escape-closes-and-restores-invoker-focus');
  await page.locator('#open-library').click();
  await count(2784).waitFor();
  assert.equal(await history().isChecked(), false);
  assert.equal(await page.getByLabel('Pack').inputValue(), '');
  record('reopening-restores-current-default-selection');
  await page.keyboard.press('Escape');
  await page.locator('#closed-library').waitFor();

  // Verify that the result still describes exactly the sources bundled at start.
  const changedInputs = [];
  for (const input of executedInputs) {
    if (digest(await fs.readFile(path.resolve(root, input.path))) !== input.sha256) changedInputs.push(input.path);
  }
  assert.deepEqual(changedInputs, []);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(consoleErrors, []);
  assert.deepEqual(httpErrors, []);
  assert.deepEqual(failedRequests, []);
  record('executed-inputs-unchanged-and-no-browser-or-http-errors');
  result = {
    status: 'PASS', checkedAt: new Date().toISOString(), baselineCommit: baseline.commit,
    scope: 'Real React archive component, CSS and native sources in an isolated browser harness; no full game, campaign, animation, artistic certification or production build is inferred.',
    browserVersion, preferredCount: 2784, archiveRecords: 10, distinctPngContents: 9,
    checks, decoded, comparisons, screenshots, pageErrors, consoleErrors, httpErrors, failedRequests,
    executedInputs, servedAssets: [...servedAssets.values()],
  };
} catch (error) {
  result = {
    status: 'FAIL', checkedAt: new Date().toISOString(), browserVersion, error: error.stack,
    checks, decoded, comparisons, screenshots, pageErrors, consoleErrors, httpErrors, failedRequests,
    executedInputs, servedAssets: [...servedAssets.values()],
  };
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(result, null, 2) + '\n');
  await fs.rm(bundleDir, { recursive: true, force: true });
}
console.log(JSON.stringify({
  status: result.status, checks: checks.length, decoded: decoded.length, comparisons: comparisons.length,
  screenshots: screenshots.length, pageErrors, consoleErrors, httpErrors, failedRequests, error: result.error,
}, null, 2));
