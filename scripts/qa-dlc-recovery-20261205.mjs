import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'production/dlc-recovery-20261205/browser'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const read = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const rts = await read('app/game/data/rtsV239V241SourceRecovery20261205.json');
const customisation = await read('app/game/data/archiveRecoveredCustomisationPr257Lot12.json');
const legacy = await Promise.all(['archiveRecoveredCustomisationPr257.json', 'archiveRecoveredCustomisationPr257Lot09.json', 'archiveRecoveredCustomisationPr257Lot10.json'].map(name => read('app/game/data/' + name)));
const optionalFile = 'app/game/data/predator2018SourceRecovery20261205.json';
let predator2018 = null;
try { predator2018 = await read(optionalFile); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const newAssets = [...customisation.assets, ...rts.assets, ...(predator2018?.assets ?? [])];
const newPacks = [...customisation.packs, ...rts.packs, ...(predator2018?.packs ?? [])];
const archivedIds = new Set(customisation.existingRecordsToArchive.map(asset => asset.id));
const baselineAssets = legacy.flatMap(manifest => manifest.assets);
await fs.mkdir(out, { recursive: true });
const bundleDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-dlc-recovery-browser-'));
const globalStyles = (await fs.readFile(path.join(root, 'app/globals.css'), 'utf8')).split('\nbutton,\n')[0].replace(/^@import.*;\s*/m, '');
const harness = `import React,{useState,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import Library from './app/game/RecentSpriteLibraryV85';
function Harness(){const[open,setOpen]=useState(false);const close=useCallback(()=>setOpen(false),[]);return <><button id="open-library" onClick={()=>setOpen(true)}>Ouvrir les archives</button>{open?<Library onClose={close}/>:<p id="closed-library">Archives fermées</p>}</>;}
createRoot(document.getElementById('root')).render(<Harness/>);`;
const bundle = await build({ stdin: { contents: harness, resolveDir: root, loader: 'tsx' }, bundle: true,
  outfile: path.join(bundleDir, 'preview.js'), platform: 'browser', format: 'esm', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', metafile: true });
const inputPaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')),
  'scripts/qa-dlc-recovery-20261205.mjs', 'app/globals.css'])].sort();
const executedInputs = await Promise.all(inputPaths.map(async file => {
  const bytes = await fs.readFile(path.resolve(root, file));
  return { path: file, bytes: bytes.length, sha256: digest(bytes) };
}));
const checks = [], decoded = [], historicalDecoded = [], comparisons = [], screenshots = [], httpErrors = [], pageErrors = [], servedAssets = new Map();
const record = (name, detail = {}) => checks.push({ name, ...detail });
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Archives — reprise DLC</title><style>${globalStyles}</style><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script type="module" src="/preview.js"></script></body></html>`);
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
    // Missing public files must remain observable. This harness never substitutes
    // an image, ignores a failed request, or fetches a different remote version.
    res.writeHead(error.code === 'ENOENT' ? 404 : 500);
    res.end(error.code === 'ENOENT' ? 'Absent' : 'Read failed');
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || '/usr/bin/chromium', args: ['--no-sandbox'], headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
page.setDefaultTimeout(15_000);
page.on('pageerror', error => pageErrors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
const count = (amount, current = 1) => page.getByText(`${amount.toLocaleString('fr')} fiche(s) · page ${amount ? current : 0} sur ${Math.ceil(amount / 18)}`, { exact: true });
const history = () => page.getByLabel('Inclure les anciennes versions et sources provisoires', { exact: true });
const shortcut = key => page.locator(`[data-recovered-pack="${key}"]`);
const selectPack = async packId => {
  await page.getByRole('searchbox').fill('');
  await page.getByLabel('Famille').selectOption('');
  await page.getByLabel('Clan ou groupe').selectOption('');
  await history().uncheck();
  await page.getByLabel('Pack').selectOption(packId);
};
const openDetails = async details => { if ((await details.getAttribute('open')) === null) await details.locator('summary').click(); };
const closeDetails = async selected => {
  while (await selected.locator('details[open]').count()) await selected.locator('details[open]').first().locator('summary').click();
};
const nativeImage = async (asset, output = decoded) => {
  await page.getByRole('searchbox').fill(asset.identityId ?? asset.id);
  await count(1).waitFor();
  const selected = page.locator(`[data-selected-sprite-v85="${asset.id}"]`);
  const image = selected.locator('[data-source-status-v85] img');
  await image.evaluate(async image => { await image.decode(); });
  const size = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight, currentSrc: new URL(image.currentSrc).pathname }));
  assert.equal(size.width, asset.width, asset.id);
  assert.equal(size.height, asset.height, asset.id);
  assert.equal(size.currentSrc, asset.src);
  await selected.locator('[data-source-status-v85="ready"]').waitFor();
  output.push({ id: asset.id, src: asset.src, sha256: asset.sha256, width: size.width, height: size.height });
  return selected;
};
const capture = async (filename, target) => {
  const screenshotPath = path.join(out, filename);
  if (target) await target.screenshot({ path: screenshotPath });
  else await page.screenshot({ path: screenshotPath, fullPage: false });
  const bytes = await fs.readFile(screenshotPath);
  screenshots.push({ file: filename, bytes: bytes.length, sha256: digest(bytes), viewport: page.viewportSize() });
};
const captureViewer = async (filename, selected) => {
  await closeDetails(selected);
  await selected.scrollIntoViewIfNeeded();
  await capture(filename, selected);
};
const captureComparison = async (filename, selected) => {
  await closeDetails(selected);
  await openDetails(selected.locator('[data-source-references-v85]'));
  await selected.evaluate(element => element.scrollIntoView({ block: 'start' }));
  const height = Math.ceil((await selected.boundingBox()).height);
  const previous = page.viewportSize();
  if (height + 40 > previous.height) await page.setViewportSize({ width: previous.width, height: height + 40 });
  await capture(filename, selected);
  if (height + 40 > previous.height) await page.setViewportSize(previous);
};
let result;
try {
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.locator('#open-library').click();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Fermer la bibliothèque');
  await count(2711 + (predator2018?.assets.length ?? 0)).waitFor();
  record('opens-current-selection-and-focuses-close-control');

  const shortcuts = [
    { key: 'customisation-pr257-lot12', manifest: customisation, pack: customisation.packs[0], size: 2 },
    ...rts.packs.map((pack, index) => ({ key: `rts-v${239 + index}-sources`, manifest: rts, pack, size: [41, 26, 40][index] })),
    ...(predator2018 ? predator2018.packs.map(pack => ({ key: 'predator-2018-reconstructed-sources', manifest: predator2018, pack, size: predator2018.assets.filter(asset => asset.packId === pack.id).length })) : []),
  ];
  for (const { key, pack, size } of shortcuts) {
    await shortcut(key).click();
    await count(size).waitFor();
    assert.equal(await page.getByRole('searchbox').inputValue(), '');
    assert.equal(await page.getByLabel('Famille').inputValue(), '');
    assert.equal(await page.getByLabel('Clan ou groupe').inputValue(), '');
    assert.equal(await history().isChecked(), false);
    assert.equal(await page.getByLabel('Pack').inputValue(), pack.id);
    record('current-pack-shortcut', { key, count: size });
    if (size > 18) {
      for (let current = 2; current <= Math.ceil(size / 18); current++) {
        await page.getByRole('button', { name: 'Page suivante', exact: true }).click();
        await count(size, current).waitFor();
        assert.equal(await page.locator('button[aria-pressed]').count(), Math.min(18, size - (current - 1) * 18));
      }
      assert.equal(await page.getByRole('button', { name: 'Page suivante', exact: true }).isDisabled(), true);
      for (let current = Math.ceil(size / 18) - 1; current >= 1; current--) {
        await page.getByRole('button', { name: 'Page précédente', exact: true }).click();
        await count(size, current).waitFor();
      }
      assert.equal(await page.getByRole('button', { name: 'Page précédente', exact: true }).isDisabled(), true);
      record('pagination-covers-every-record-and-disables-boundaries', { pack: pack.id, pages: Math.ceil(size / 18) });
    }
    const assets = newAssets.filter(asset => asset.packId === pack.id);
    const groupCounts = new Map();
    for (const asset of assets) groupCounts.set(asset.groupId, (groupCounts.get(asset.groupId) ?? 0) + 1);
    for (const [group, expected] of groupCounts) {
      await page.getByLabel('Clan ou groupe').selectOption(group);
      await count(expected).waitFor();
      record('group-filter', { pack: pack.id, group, expected });
    }
    await shortcut(key).click();
    for (const kind of ['reference', 'decor', 'equipment', 'npc']) {
      const expected = assets.filter(asset => asset.kind === kind).length;
      await page.getByLabel('Famille').selectOption(kind);
      await count(expected).waitFor();
      record('family-filter', { pack: pack.id, kind, expected });
    }
    await shortcut(key).click();
    await page.getByRole('searchbox').fill('source-inexistante-20261205');
    await count(0).waitFor();
    await shortcut(key).click();
    await count(size).waitFor();
    record('shortcut-clears-empty-search-and-resets-page', { key });
  }

  for (const pack of newPacks) {
    await selectPack(pack.id);
    for (const asset of newAssets.filter(item => item.packId === pack.id)) {
      const selected = await nativeImage(asset);
      await openDetails(selected.locator('details').first());
      const delivery = asset.sourceDelivery;
      if (delivery) {
        const link = selected.getByRole('link', { name: `Livraison Git publiée · PR #${delivery.pullRequest}`, exact: true });
        assert.equal(await link.getAttribute('href'), delivery.url);
      }
      assert((await selected.textContent()).includes(asset.sha256));
      assert.equal(await selected.getByRole('link', { name: 'Image originale', exact: true }).getAttribute('href'), asset.src);
      if (asset.sourceReferences?.length) {
        const references = selected.locator('[data-source-references-v85]');
        await openDetails(references);
        for (const reference of asset.sourceReferences) {
          if (typeof reference === 'string') {
            assert.equal(await references.locator(`a[data-source-reference-url-v85][href="${reference}"]`).count(), 1);
            if (reference.startsWith('/')) {
              const expected = await fs.readFile(path.join(root, 'public', reference));
              const size = await page.evaluate(async src => {
                const image = new Image(); image.src = src; await image.decode();
                return { width: image.naturalWidth, height: image.naturalHeight };
              }, reference);
              const served = servedAssets.get(reference);
              assert(served, 'local reference bytes requested: ' + reference);
              assert.equal(served.sha256, digest(expected));
              comparisons.push({ asset: asset.id, src: reference, sha256: served.sha256, ...size, linkedLocalReference: true });
            }
          } else {
            const image = references.locator(`img[src="${reference.src}"]`);
            await image.scrollIntoViewIfNeeded();
            await image.evaluate(async image => { await image.decode(); });
            const size = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
            assert.equal(size.width, reference.width);
            assert.equal(size.height, reference.height);
            const raw = servedAssets.get(reference.src);
            assert(raw);
            assert.equal(raw.sha256, reference.sha256);
            if (reference.publicationUrl) assert.equal(await references.locator('[data-source-reference-publication-v85]').getAttribute('href'), reference.publicationUrl);
            comparisons.push({ asset: asset.id, src: reference.src, sha256: reference.sha256, ...size });
          }
        }
      }
      record('new-source-image-decoded-and-provenance-linked', { id: asset.id });
      if (asset.id.includes('greyback-equipped-front')) await captureViewer('desktop-greyback-equipped.png', selected);
      if (asset.id.includes('assassin-wrist-cannon')) await captureViewer('desktop-assassin-wrist-cannon.png', selected);
      if (asset.sourcePath.endsWith('/v240/units/u01/left/attack-00.png')) {
        await captureComparison('desktop-u01-original-comparison.png', selected);
      }
      if (asset.sourcePath.endsWith('/v241/terrain/mission-beacon-tower-empty.png')) {
        await captureComparison('desktop-empty-beacon-comparison.png', selected);
      }
      if (predator2018?.assets.some(item => item.id === asset.id)) await captureViewer('desktop-predator-2018-' + asset.id.replace(/[^a-z0-9-]/gi, '-') + '.png', selected);
    }
  }

  for (const [key, packId, expected, historicalCount] of [
    ['customisation-pr257', 'customisation-lot08-pr257-sources', 4, 5],
    ['customisation-pr257-lot09', 'customisation-lot09-pr257-sources', 3, 8],
    ['customisation-pr257-lot10', 'customisation-lot10-pr257-sources', 2, 10],
  ]) {
    await shortcut(key).click();
    await count(expected).waitFor();
    assert((await shortcut(key).textContent()).includes(String(expected)));
    const selectionNotice = await page.locator('[data-customisation-current-selection]').textContent();
    assert.match(selectionNotice, /^14 anciennes /);
    assert(selectionNotice.includes('retirées de la sélection courante'));
    await history().check();
    await count(historicalCount).waitFor();
    await shortcut(key).click();
    await count(expected).waitFor();
    assert.equal(await history().isChecked(), false);
    record('legacy-pack-current-versus-history', { pack: packId, current: expected, history: historicalCount });
    for (const asset of baselineAssets.filter(item => item.packId === packId && archivedIds.has(item.id))) {
      await page.getByRole('searchbox').fill(asset.identityId);
      await count(0).waitFor();
      await history().check();
      const selected = await nativeImage(asset, historicalDecoded);
      const disposition = customisation.existingRecordsToArchive.find(item => item.id === asset.id);
      const notice = selected.locator('[data-archived-source-selection]');
      await notice.waitFor();
      assert((await notice.textContent()).includes(disposition.reason));
      assert((await selected.textContent()).includes(asset.sourceNote));
      await history().uncheck();
      await count(0).waitFor();
      record('archived-body-is-hidden-until-history-and-retains-reason-and-native-bytes', { id: asset.id });
    }
  }
  assert.equal(historicalDecoded.length, 14);

  await shortcut('customisation-pr257-lot12').click();
  await count(2).waitFor();
  await page.getByRole('searchbox').fill('GREYBACK');
  await count(1).waitFor();
  await page.getByRole('searchbox').fill('equipee');
  await count(1).waitFor();
  record('search-normalizes-case-and-accents');
  const close = page.getByRole('button', { name: 'Fermer la bibliothèque', exact: true });
  const last = page.locator('button[aria-pressed]').last();
  await close.focus();
  await page.keyboard.press('Shift+Tab');
  assert.equal(await last.evaluate(element => element === document.activeElement), true);
  await page.keyboard.press('Tab');
  assert.equal(await close.evaluate(element => element === document.activeElement), true);
  await page.keyboard.press('Escape');
  await page.locator('#closed-library').waitFor();
  assert.equal(await page.locator('#open-library').evaluate(element => element === document.activeElement), true);
  record('focus-trap-escape-close-and-return-to-opener');

  await page.locator('#open-library').click();
  await shortcut('rts-v241-sources').click();
  await count(40).waitFor();
  await page.getByRole('heading', { name: 'Personnages, équipements et décors', exact: true }).evaluate(element => element.closest('section').parentElement.scrollTo(0, 0));
  await capture('desktop-rts-v241-overview.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await shortcut('customisation-pr257-lot12').click();
  const greyback = customisation.assets.find(asset => asset.id.includes('greyback-equipped-front'));
  const mobileSelected = await nativeImage(greyback, []);
  await closeDetails(mobileSelected);
  await mobileSelected.evaluate(element => element.scrollIntoView({ block: 'start' }));
  assert(await page.getByRole('dialog').evaluate(element => element.scrollWidth <= element.clientWidth + 1), 'no horizontal overflow in mobile dialog');
  await capture('mobile-greyback-source.png');
  await page.getByRole('heading', { name: 'Personnages, équipements et décors', exact: true }).evaluate(element => element.closest('section').parentElement.scrollTo(0, 0));
  await capture('mobile-pack-navigation.png');
  record('mobile-layout-visible-without-horizontal-overflow', { viewport: page.viewportSize() });
  await page.getByRole('button', { name: 'Fermer la bibliothèque', exact: true }).click();
  await page.locator('#closed-library').waitFor();
  assert.equal(await page.locator('#open-library').evaluate(element => element === document.activeElement), true);
  record('mobile-close-button-returns-focus');

  for (const asset of [...newAssets, ...baselineAssets.filter(asset => archivedIds.has(asset.id))]) {
    const served = servedAssets.get(asset.src);
    assert(served, 'public bytes actually requested: ' + asset.src);
    assert.equal(served.sha256, asset.sha256, asset.id);
    assert.equal(served.bytes, asset.bytes, asset.id);
  }
  for (const input of executedInputs) {
    assert.equal(digest(await fs.readFile(path.resolve(root, input.path))), input.sha256, 'Input changed during browser run: ' + input.path);
  }
  assert.equal(pageErrors.length, 0, JSON.stringify(pageErrors));
  assert.equal(httpErrors.length, 0, JSON.stringify(httpErrors));
  assert.equal(decoded.length, newAssets.length);
  result = { schema: 'yautja.dlc-recovery-source-gallery.browser.20261205.v1', status: 'PASS',
    generatedAt: new Date().toISOString(), scope: 'Real V85 component, current LOT11–12 and RTS V239–V241 selections, historical exclusions, responsive layout and native source comparisons. Isolated React/browser harness; no gameplay, full Next build, animation or human artistic validation is claimed.',
    supplementalPredator2018: predator2018 ? { manifest: optionalFile, assets: predator2018.assets.length } : null,
    checks, nativeImagesDecoded: decoded, historicalImagesDecoded: historicalDecoded, originalComparisonsDecoded: comparisons,
    executedInputs, servedAssetBytes: [...servedAssets.values()], screenshots, pageErrors, httpErrors,
    harnessSha256: digest(harness), browserBundleSha256: digest(await fs.readFile(path.join(bundleDir, 'preview.js'))),
    browserCssSha256: digest(await fs.readFile(path.join(bundleDir, 'preview.css'))),
    viewports: [{ width: 1440, height: 1100 }, { width: 390, height: 844 }], browser: await browser.version() };
  await fs.writeFile(path.join(out, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ status: result.status, checks: checks.length, decoded: decoded.length, historical: historicalDecoded.length, comparisons: comparisons.length, screenshots: screenshots.length, inputs: executedInputs.length, servedImages: servedAssets.size, pageErrors, httpErrors }));
} catch (error) {
  const failure = { schema: 'yautja.dlc-recovery-source-gallery.browser-failure.20261205.v1', status: 'FAIL',
    generatedAt: new Date().toISOString(), error: error.stack, checks, pageErrors, httpErrors,
    nativeImagesDecoded: decoded, historicalImagesDecoded: historicalDecoded, executedInputs };
  await fs.writeFile(path.join(out, 'failure-' + Date.now() + '.json'), JSON.stringify(failure, null, 2) + '\n');
  throw error;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  await fs.rm(bundleDir, { recursive: true, force: true });
}
