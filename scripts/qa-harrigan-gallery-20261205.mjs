import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

// Focused browser receipt. This mounts the production archive component and its
// CSS; the launcher is a harness, not a claim about full campaign navigation.
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'production/harrigan-portrait-recovery-20261205/browser'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const read = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const manifest = await read('app/game/data/predator2HarriganPortraitRecovery20261205.json');
const ursaManifest = await read('app/game/data/kokUrsaPortraitRecovery20261205.json');
const v182Manifest = await read('app/game/data/phgV182ArchiveRecovery20261205.json');
assert.equal(manifest.assets.length, 1);
assert.equal(v182Manifest.assets.length, 10);
assert(v182Manifest.assets.every(source => source.preferredVersion === false));
const asset = manifest.assets[0], reference = asset.sourceReferences[0];
assert.deepEqual([asset.width, asset.height, asset.sha256], [1426, 1103, '909fa0ed67247acecc66bb8498ca86761c3b69542f78f143fa4c9059f640a3c6']);
assert.equal(asset.sourceReferences.length, 1);
assert.deepEqual([reference.width, reference.height, reference.sha256], [1800, 968, '4252f8b4ea97acf4e389a32952c20b777128c8c7be00cecb9aaa84b05d241c80']);
const library = homeworldSceneSsrV78().load('app/game/systems/recentSpriteLibraryV85.ts');
const checks = [], decoded = new Map(), screenshots = [], httpErrors = [], pageErrors = [], servedAssets = new Map();
const record = (name, detail = {}) => checks.push({ name, ...detail });
await fs.mkdir(out, { recursive: true });
const bundleDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yautja-harrigan-gallery-'));
const globalStyles = (await fs.readFile(path.join(root, 'app/globals.css'), 'utf8')).split('\nbutton,\n')[0].replace(/^@import.*;\s*/m, '');
const harness = `import React,{useState,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import Library from './app/game/RecentSpriteLibraryV85';
function Harness(){const[open,setOpen]=useState(false);const close=useCallback(()=>setOpen(false),[]);return <><button id="open-library" onClick={()=>setOpen(true)}>Ouvrir les archives</button>{open?<Library onClose={close}/>:<p id="closed-library">Archives fermées</p>}</>;}
createRoot(document.getElementById('root')).render(<Harness/>);`;
const bundle = await build({ stdin: { contents: harness, resolveDir: root, loader: 'tsx' }, bundle: true,
  outfile: path.join(bundleDir, 'preview.js'), platform: 'browser', format: 'esm', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', metafile: true });
const inputPaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')), 'scripts/qa-harrigan-gallery-20261205.mjs', 'app/globals.css'])].sort();
const executedInputs = await Promise.all(inputPaths.map(async file => { const bytes = await fs.readFile(path.resolve(root, file)); return { path: file, bytes: bytes.length, sha256: digest(bytes) }; }));
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Archives — portrait de Harrigan</title><style>${globalStyles}</style><link rel="stylesheet" href="/preview.css"></head><body><div id="root"></div><script type="module" src="/preview.js"></script></body></html>`);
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
const launchArgs = ['--no-sandbox', ...JSON.parse(process.env.CHROMIUM_ARGS_JSON || '[]')];
const browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}), args: launchArgs, headless: true });
const browserVersion = browser.version();
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
page.setDefaultTimeout(15_000);
page.on('pageerror', error => pageErrors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
const count = amount => page.getByText(`${amount.toLocaleString('fr')} fiche(s) · page ${amount ? 1 : 0} sur ${Math.ceil(amount / 18)}`, { exact: true });
const shortcut = key => page.locator(`[data-recovered-pack="${key}"]`);
const harriganShortcut = () => shortcut('predator2-harrigan-portrait-sources');
const selected = () => page.locator(`[data-selected-sprite-v85="${asset.id}"]`);
const history = () => page.getByLabel('Inclure les anciennes versions et sources provisoires', { exact: true });
const closeDetails = async () => {
  while (await selected().locator('details[open]').count()) await selected().locator('details[open]').first().locator('summary').click();
};
const decodeImage = async (image, expected, purpose) => {
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(async image => { await image.decode(); });
  const actual = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight, src: new URL(image.currentSrc).pathname }));
  assert.deepEqual(actual, { width: expected.width, height: expected.height, src: expected.src });
  assert.equal(servedAssets.get(expected.src)?.sha256, expected.sha256);
  decoded.set(expected.src, { purpose, ...actual, sha256: expected.sha256 });
  return actual;
};
const assertInViewport = async (target, name) => {
  const box = await target.boundingBox(), viewport = page.viewportSize();
  assert(box && box.x >= -0.5 && box.y >= -0.5 && box.x + box.width <= viewport.width + 0.5 && box.y + box.height <= viewport.height + 0.5, `${name}: ${JSON.stringify({ box, viewport })}`);
  return box;
};
const assertNoHorizontalOverflow = async state => {
  const dimensions = await page.getByRole('dialog').evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth, overlayClient: element.parentElement.clientWidth, overlayScroll: element.parentElement.scrollWidth, documentClient: document.documentElement.clientWidth, documentScroll: document.documentElement.scrollWidth }));
  assert(dimensions.scroll <= dimensions.client + 1 && dimensions.overlayScroll <= dimensions.overlayClient + 1 && dimensions.documentScroll <= dimensions.documentClient + 1, JSON.stringify(dimensions));
  record('no-horizontal-overflow', { state, viewport: page.viewportSize(), ...dimensions });
};
const capture = async (filename, target, purpose) => {
  await target.scrollIntoViewIfNeeded();
  const box = await assertInViewport(target, purpose);
  const file = path.join(out, filename);
  // Always capture the actual viewport. Tall cards are covered by separate
  // image, closed-caption and opened-reference views, never clipped element captures.
  await page.screenshot({ path: file, fullPage: false });
  const bytes = await fs.readFile(file);
  screenshots.push({ file: filename, bytes: bytes.length, sha256: digest(bytes), viewport: page.viewportSize(), purpose, observedBox: box, captureMode: 'actual-viewport' });
};
const openNativeLink = async (link, expected, purpose) => {
  assert.equal(await link.getAttribute('href'), expected.src);
  assert.equal(await link.getAttribute('target'), '_blank');
  assert.match(await link.getAttribute('rel'), /noopener/);
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await popup.waitForLoadState('domcontentloaded');
  assert.equal(new URL(popup.url()).pathname, expected.src);
  const dimensions = await popup.locator('img').evaluate(async image => { await image.decode(); return { width: image.naturalWidth, height: image.naturalHeight }; });
  assert.deepEqual(dimensions, { width: expected.width, height: expected.height });
  assert.equal(servedAssets.get(expected.src)?.sha256, expected.sha256);
  await popup.close();
  record('native-link-opens-intact-image', { purpose, src: expected.src, sha256: expected.sha256, ...dimensions });
};
const selectHarrigan = async () => {
  await harriganShortcut().click();
  await count(1).waitFor();
  await selected().waitFor();
  assert.equal(await page.getByLabel('Pack').inputValue(), manifest.packs[0].id);
};

let result;
try {
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.locator('#open-library').click();
  await page.getByRole('dialog').waitFor();
  await count(library.RECENT_SPRITE_PREFERRED_V85.length).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Fermer la bibliothèque');
  record('real-library-opens-with-close-focus', { currentSources: library.RECENT_SPRITE_PREFERRED_V85.length });
  const mergedCatalogue = { records: library.RECENT_SPRITE_ASSETS_V85.length, preferred: library.RECENT_SPRITE_PREFERRED_V85.length, packs: library.RECENT_SPRITE_LIBRARY_V85.packs.length };
  assert.deepEqual(mergedCatalogue, { records: 3169, preferred: 2785, packs: 80 });
  record('combined-harrigan-and-v182-catalogue-preserved', mergedCatalogue);
  assert.equal(await harriganShortcut().textContent(), 'Predator 2 · portrait de Harrigan');
  await capture('desktop-harrigan-shortcut.png', harriganShortcut(), 'New Harrigan shortcut in current archive navigation');
  await selectHarrigan();
  assert.equal(await history().isChecked(), false);
  assert.equal(await page.locator('button[aria-pressed]').count(), 1);
  assert.equal(await page.locator('button[aria-pressed="true"]').count(), 1);
  assert.match(await page.locator('[data-predator2-harrigan-portrait-summary]').textContent(), /portrait candidat/);
  assert.equal(asset.fullBody, false);
  assert.equal(asset.runtimeUse, 'source-library-review');
  record('harrigan-shortcut-selects-exactly-one-portrait-candidate', { pack: manifest.packs[0].id, id: asset.id });
  const nativeImage = selected().locator('[data-source-status-v85] img');
  await decodeImage(nativeImage, asset, 'Harrigan native portrait');
  const imageStyles = await nativeImage.evaluate(image => ({ objectFit: getComputedStyle(image).objectFit, padding: getComputedStyle(image).padding }));
  assert.equal(imageStyles.objectFit, 'contain');
  record('portrait-keeps-native-canvas-in-contain-viewer', imageStyles);
  await capture('desktop-harrigan-image.png', selected().locator('[data-source-status-v85]'), 'Whole native Harrigan image surface');
  await capture('desktop-harrigan-details.png', selected().locator(':scope > figcaption'), 'Closed Harrigan caption and original-image link');
  await openNativeLink(selected().getByRole('link', { name: 'Image originale', exact: true }), asset, 'portrait original');
  const provenance = selected().locator('details').first();
  await provenance.locator('summary').click();
  assert((await provenance.textContent()).includes(asset.sha256));
  assert((await provenance.textContent()).includes(asset.sourcePath));
  record('portrait-identity-provenance-and-native-hash-visible');
  await closeDetails();
  const refs = selected().locator('[data-source-references-v85]');
  await refs.locator('summary').click();
  const refImage = refs.locator(`img[src="${reference.src}"]`);
  await decodeImage(refImage, reference, 'Harrigan studio comparison still');
  const publication = refs.locator('[data-source-reference-publication-v85]');
  assert.equal(await publication.getAttribute('href'), 'https://www.20thcenturystudios.com/movies/predator-2');
  assert.equal(await publication.getAttribute('target'), '_blank');
  record('official-publication-link-preserved', { url: reference.publicationUrl, externalNavigationPerformed: false });
  await capture('desktop-harrigan-reference.png', refImage, 'Whole official comparison still in opened reference section');
  await openNativeLink(refs.getByRole('link', { name: 'Ouvrir cette base native', exact: true }), reference, 'studio reference');
  await closeDetails();
  await assertNoHorizontalOverflow('desktop-harrigan');

  await page.getByRole('searchbox').fill('source-inexistante-harrigan-20261205');
  await count(0).waitFor();
  assert.equal(await page.locator('[data-selected-sprite-v85]').count(), 0);
  await page.getByRole('button', { name: 'Réinitialiser', exact: true }).click();
  await count(library.RECENT_SPRITE_PREFERRED_V85.length).waitFor();
  assert.equal(await page.getByRole('searchbox').inputValue(), '');
  assert.equal(await page.getByLabel('Pack').inputValue(), '');
  record('empty-search-reset-restores-current-library');
  await selectHarrigan();
  await page.getByLabel('Famille').selectOption('equipment');
  await page.getByLabel('Clan ou groupe').selectOption(asset.groupId);
  await history().check();
  await page.getByRole('searchbox').fill('source-inexistante-harrigan-20261205');
  await count(0).waitFor();
  await selectHarrigan();
  assert.equal(await page.getByRole('searchbox').inputValue(), '');
  assert.equal(await page.getByLabel('Famille').inputValue(), '');
  assert.equal(await page.getByLabel('Clan ou groupe').inputValue(), '');
  assert.equal(await history().isChecked(), false);
  record('harrigan-shortcut-clears-search-family-group-and-history');
  await shortcut('kok-ursa-portrait-sources').click();
  await count(1).waitFor();
  assert.equal(await page.getByLabel('Pack').inputValue(), ursaManifest.packs[0].id);
  const ursa = ursaManifest.assets[0];
  await decodeImage(page.locator(`[data-selected-sprite-v85="${ursa.id}"] [data-source-status-v85] img`), ursa, 'Ursa return-pack smoke check');
  await selectHarrigan();
  await decodeImage(selected().locator('[data-source-status-v85] img'), asset, 'Harrigan native portrait');
  record('ursa-return-and-harrigan-reselection-preserve-identities', { ursa: ursa.id, harrigan: asset.id });

  // The concurrent V182 contribution is historical. Exercise its selection and
  // return filters only; do not infer a new visual/native audit of its ten PNGs.
  const v182Shortcut = shortcut('phg-v182-archive-sources');
  await v182Shortcut.click();
  await count(10).waitFor();
  assert.equal(await page.getByLabel('Pack').inputValue(), v182Manifest.packs[0].id);
  assert.equal(await history().isChecked(), true);
  assert.equal(await page.locator('button[aria-pressed]').count(), 10);
  assert((await page.locator('[data-selected-sprite-v85]').getAttribute('data-selected-sprite-v85')).startsWith('phg-v182-archive-20261205:'));
  await page.locator('[data-selected-sprite-v85] [data-source-status-v85="ready"]').waitFor();
  await capture('desktop-v182-historical-pack.png', count(10), 'V182 historical pack selection and ten-record count; no new V182 art approval');
  record('v182-shortcut-preserves-ten-historical-records', { pack: v182Manifest.packs[0].id, history: true, count: 10 });
  await history().uncheck();
  await count(0).waitFor();
  assert.equal(await page.locator('[data-selected-sprite-v85]').count(), 0);
  record('v182-records-remain-hidden-with-history-disabled');
  await page.getByRole('searchbox').fill('source-inexistante-v182-harrigan-20261205');
  await selectHarrigan();
  assert.equal(await history().isChecked(), false);
  assert.equal(await page.getByRole('searchbox').inputValue(), '');
  await v182Shortcut.click();
  await count(10).waitFor();
  assert.equal(await history().isChecked(), true);
  assert.equal(await page.getByLabel('Pack').inputValue(), v182Manifest.packs[0].id);
  assert.equal(await page.getByRole('searchbox').inputValue(), '');
  await selectHarrigan();
  assert.equal(await history().isChecked(), false);
  record('harrigan-v182-round-trip-restores-each-packs-history-policy', { harrigan: { count: 1, history: false }, v182: { count: 10, history: true } });

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await selectHarrigan();
    await closeDetails();
    await harriganShortcut().scrollIntoViewIfNeeded();
    await assertInViewport(harriganShortcut(), 'Mobile Harrigan shortcut');
    await decodeImage(selected().locator('[data-source-status-v85] img'), asset, 'Harrigan native portrait');
    await assertNoHorizontalOverflow('mobile-harrigan-closed');
    await capture(`mobile-${width}-harrigan-image.png`, selected().locator('[data-source-status-v85]'), 'Whole portrait surface in actual mobile viewport');
    await capture(`mobile-${width}-harrigan-details.png`, selected().locator(':scope > figcaption'), 'Complete closed caption and original link in actual mobile viewport');
    const thumb = page.locator('button[aria-pressed="true"] img');
    await thumb.scrollIntoViewIfNeeded();
    await thumb.evaluate(async image => { await image.decode(); });
    assert.equal(await thumb.evaluate(image => image.naturalWidth), asset.width);
    record('mobile-selected-thumbnail-decoded', { width, src: asset.src });
    await selected().locator('[data-source-references-v85] > summary').click();
    const mobileReference = selected().locator(`[data-source-references-v85] img[src="${reference.src}"]`);
    await decodeImage(mobileReference, reference, 'Harrigan studio comparison still');
    await assertNoHorizontalOverflow('mobile-harrigan-reference-open');
    await capture(`mobile-${width}-harrigan-reference.png`, mobileReference, 'Whole comparison photo in actual mobile viewport');
    const mobilePublication = selected().locator('[data-source-reference-publication-v85]');
    await capture(`mobile-${width}-harrigan-reference-links.png`, mobilePublication, 'Source publication link and lower reference controls in actual mobile viewport');
    await assertInViewport(selected().getByRole('link', { name: 'Ouvrir cette base native', exact: true }), 'Mobile native reference link');
    record('mobile-native-reference-and-publication-links-visible', { width });
    await closeDetails();
    record('mobile-portrait-caption-reference-and-shortcut-visible', { width, height: 844 });
  }

  await page.getByRole('button', { name: 'Fermer la bibliothèque', exact: true }).click();
  await page.locator('#closed-library').waitFor();
  assert.equal(await page.locator('#open-library').evaluate(element => element === document.activeElement), true);
  record('close-button-restores-launcher-focus');
  await page.locator('#open-library').click();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Fermer la bibliothèque');
  await page.keyboard.press('Escape');
  await page.locator('#closed-library').waitFor();
  assert.equal(await page.locator('#open-library').evaluate(element => element === document.activeElement), true);
  record('escape-closes-reopened-library-and-restores-focus');
  assert.equal(decoded.size, 3);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(httpErrors, []);
  const changedInputs = [];
  for (const input of executedInputs) if (digest(await fs.readFile(path.join(root, input.path))) !== input.sha256) changedInputs.push(input.path);
  assert.deepEqual(changedInputs, []);
  record('executed-component-css-and-data-inputs-remained-stable');
  result = { status: 'PASS', scope: 'Focused production React archive component and CSS in an isolated launcher. Harrigan portrait, its studio reference, one Ursa return-pack smoke check, and selection/history round trips for the ten historical V182 records. The three explicitly decoded and hash-checked images do not constitute a native audit of V182. No full application navigation, campaign, gameplay, 72-asset rerun or canonical art approval is inferred.', checkedAt: new Date().toISOString(), browserVersion, mergedCatalogue, launch: { executablePath: process.env.CHROMIUM_EXECUTABLE || 'Playwright default', args: launchArgs }, checks, decoded: [...decoded.values()], screenshots, pageErrors, httpErrors, executedInputs, servedAssets: [...servedAssets.values()] };
} catch (error) {
  result = { status: 'FAIL', checkedAt: new Date().toISOString(), browserVersion, error: error.stack, checks, decoded: [...decoded.values()], screenshots, pageErrors, httpErrors, executedInputs, servedAssets: [...servedAssets.values()] };
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(result, null, 2) + '\n');
  await fs.rm(bundleDir, { recursive: true, force: true });
}
console.log(JSON.stringify({ status: result.status, checks: checks.length, decoded: decoded.size, screenshots: screenshots.length, pageErrors, httpErrors, error: result.error }, null, 2));
