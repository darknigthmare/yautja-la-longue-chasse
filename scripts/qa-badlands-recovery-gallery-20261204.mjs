import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'outputs/badlands-recovery-gallery-20261204'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const manifest = JSON.parse(await fs.readFile(root + '/app/game/data/badlandsSourceRecovery20261204.json', 'utf8'));
const xeno = JSON.parse(await fs.readFile(root + '/app/game/data/buriedCradleRecoveredStates20261204.json', 'utf8'));
const nativeV15 = JSON.parse(await fs.readFile(root + '/app/game/data/badlandsNativeV15Sources20261204.json', 'utf8'));
await fs.mkdir(out, { recursive: true });
const bundleResult = await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import Library from './app/game/RecentSpriteLibraryV85'; createRoot(document.getElementById('root')).render(<Library onClose={()=>{document.getElementById('root').textContent='Archives fermées';}}/>);`, resolveDir: root, loader: 'tsx' }, bundle: true, outfile: out + '/preview.js', platform: 'browser', format: 'esm', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', metafile: true });
const executedInputs = await Promise.all([...Object.keys(bundleResult.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')), 'scripts/qa-badlands-recovery-gallery-20261204.mjs'].sort().map(async file => {
  const bytes = await fs.readFile(path.resolve(root, file));
  return { path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}));
const browserBundleSha256 = createHash('sha256').update(await fs.readFile(out + '/preview.js')).digest('hex');
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/preview.css"><div id="root"></div><script type="module" src="/preview.js"></script></html>');
      return;
    }
    if (url.pathname === '/native-compositing') {
      res.setHeader('content-type', 'text/html');
      const rows = manifest.assets.map(asset => '<section><h2>' + asset.label + '</h2><div class="row">' + ['light', 'dark', 'checker'].map(background => '<figure class="' + background + '"><img src="' + asset.src + '" alt="' + asset.label + '"></figure>').join('') + '</div></section>').join('');
      res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>PNG natifs · comparaison alpha</title><style>body{font:16px sans-serif;background:#d9dde1;margin:20px}h1{font-size:22px}h2{font-size:16px;margin:12px 0 6px}.row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0;height:270px;display:grid;place-items:center;border:1px solid #9a9a9a}img{max-width:96%;max-height:260px;object-fit:contain}.light{background:#fff}.dark{background:#101820}.checker{background-color:#fff;background-image:linear-gradient(45deg,#c5c5c5 25%,transparent 25%),linear-gradient(-45deg,#c5c5c5 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#c5c5c5 75%),linear-gradient(-45deg,transparent 75%,#c5c5c5 75%);background-size:24px 24px;background-position:0 0,0 12px,12px -12px,-12px 0}</style><h1>PNG natifs · fond clair, fond sombre, damier</h1>' + rows + '</html>');
      return;
    }
    const base = url.pathname.startsWith('/preview.') ? out : root + '/public';
    const filename = path.resolve(base, '.' + decodeURIComponent(url.pathname));
    if (!filename.startsWith(base + '/')) { res.writeHead(403); res.end(); return; }
    const bytes = await fs.readFile(filename);
    res.setHeader('content-type', filename.endsWith('.js') ? 'text/javascript' : filename.endsWith('.css') ? 'text/css' : filename.endsWith('.jpg') ? 'image/jpeg' : 'image/png');
    res.end(bytes);
  } catch { res.writeHead(404); res.end('Absent'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}), args: ['--no-sandbox'], headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [], httpErrors = [], checks = [], decoded = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push({ url: new URL(response.url()).pathname, status: response.status() }); });
const openReferences = async () => {
  const details = page.locator('[data-source-references-v85]');
  if ((await details.getAttribute('open')) === null) await details.locator('summary').click();
  return details;
};
try {
  await page.goto('http://127.0.0.1:' + port, { waitUntil: 'networkidle' });
  await page.locator('[data-recovered-pack="badlands-reconstructed-sources"]').click();
  await page.getByText('5 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('separate-badlands-filter-five-studies');
  for (const asset of manifest.assets) {
    await page.locator('button[aria-pressed]').filter({ hasText: asset.label }).click();
    const selected = page.locator('[data-selected-sprite-v85="' + asset.id + '"]');
    await selected.waitFor();
    const image = selected.locator('[data-source-status-v85] img');
    await image.evaluate(async image => { await image.decode(); });
    const dimensions = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
    if (dimensions.width !== asset.width || dimensions.height !== asset.height) throw Error('Wrong native dimensions: ' + asset.id);
    const references = await openReferences();
    for (const reference of asset.sourceReferences) {
      const image = references.locator('img[src="' + reference.src + '"]');
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(async image => { await image.decode(); });
      const dimensions = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
      if (dimensions.width !== reference.width || dimensions.height !== reference.height) throw Error('Wrong reference dimensions: ' + reference.id);
      if (reference.publicationUrl) {
        const link = references.locator('a[data-source-reference-publication-v85][href="' + reference.publicationUrl + '"]').first();
        await link.waitFor({ state: 'visible' });
      }
    }
    decoded.push({ id: asset.id, ...dimensions, references: asset.sourceReferences.map(ref => ref.id) });
    checks.push(asset.id + '-native-image-and-reference-loaded');
    if (asset.id.endsWith(':puffer-discharge') || asset.id.endsWith(':njohrr-greaves')) {
      await selected.scrollIntoViewIfNeeded();
      await page.screenshot({ path: out + '/' + asset.id.split(':')[1] + '.png', fullPage: false });
    }
  }
  await page.locator('[data-recovered-pack="badlands-reconstructed-sources"]').click();
  await page.getByLabel('Famille').selectOption('decor');
  await page.getByText('3 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('three-props-filtered-as-decor');
  await page.locator('[data-recovered-pack="badlands-v15-native"]').click();
  await page.getByText('2 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  for (const asset of nativeV15.assets) {
    await page.locator('button[aria-pressed]').filter({ hasText: asset.label }).click();
    const selected = page.locator('[data-selected-sprite-v85="' + asset.id + '"]');
    await selected.locator('[data-source-status-v85] img').evaluate(async image => { await image.decode(); });
    const size = await selected.locator('[data-source-status-v85] img').evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
    if (size.width !== asset.width || size.height !== asset.height) throw Error('V15 native dimensions changed');
    const provenance = selected.locator('details').first();
    if ((await provenance.getAttribute('open')) === null) await provenance.locator('summary').click();
    const link = selected.getByRole('link', { name: 'Livraison Git publiée · PR #146', exact: true });
    if (await link.getAttribute('href') !== nativeV15.sourceDelivery.url) throw Error('V15 origin commit lost');
    const references = await openReferences();
    if (await references.locator('[data-source-reference-url-v85]').count() !== asset.sourceReferences.length) throw Error('V15 historical references missing');
    checks.push(asset.id + '-published-native-png-provenance-and-references');
  }
  await page.locator('[data-selected-sprite-v85]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: out + '/v15-native-sources.png', fullPage: false });
  // An existing URL-only Badlands record exercises the historical representation.
  // Apply its unique search before clearing the pack to avoid loading unrelated
  // images in this deliberately partial checkout.
  await page.getByRole('searchbox').fill('badlands-120');
  await page.getByLabel('Famille').selectOption('');
  await page.getByLabel('Pack').selectOption('');
  await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  const legacy = page.locator('[data-selected-sprite-v85="badlands-latest-v85:120:8bcaec7984d3"]');
  await legacy.locator('[data-source-status-v85] img').evaluate(async image => { await image.decode(); });
  const legacyReferences = await openReferences();
  const legacyLinks = legacyReferences.locator('a[data-source-reference-url-v85]');
  if (await legacyLinks.count() !== 2) throw Error('Legacy URL-only references missing');
  const legacyUrls = await legacyLinks.evaluateAll(links => links.map(link => ({ href: link.getAttribute('href'), text: link.textContent })));
  if (!legacyUrls.every(link => link.href === link.text && link.href.startsWith('https://'))) throw Error('Legacy source links unreadable');
  if (await legacyReferences.locator('img').count() !== 0) throw Error('URL-only references incorrectly converted to empty images');
  checks.push('legacy-wy120-url-references-readable-without-image-or-react-errors');
  await legacyReferences.scrollIntoViewIfNeeded();
  await page.screenshot({ path: out + '/legacy-wy120-references.png', fullPage: false });
  await page.locator('[data-recovered-pack="xeno-reconstructed-states"]').click();
  await page.getByText('8 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await page.locator('[data-selected-sprite-v85] [data-source-status-v85] img').evaluate(async image => { await image.decode(); });
  const xenoReferences = await openReferences();
  await xenoReferences.locator('img').first().scrollIntoViewIfNeeded();
  await xenoReferences.locator('img').first().evaluate(async image => { await image.decode(); });
  const allXenoSources = [...new Map(xeno.assets.flatMap(asset => [asset, ...asset.sourceReferences]).map(asset => [asset.src, asset])).values()];
  const xenoDecoded = await page.evaluate(async assets => Promise.all(assets.map(asset => new Promise((resolve, reject) => {
    const image = new Image(); image.onload = () => resolve({ id: asset.id, width: image.naturalWidth, height: image.naturalHeight }); image.onerror = () => reject(Error('Failed native Xeno source: ' + asset.id)); image.src = asset.src;
  }))), allXenoSources.map(asset => ({ id: asset.id, src: asset.src })));
  if (xenoDecoded.some((item, index) => item.width !== allXenoSources[index].width || item.height !== allXenoSources[index].height)) throw Error('Xeno source dimensions changed');
  checks.push('xeno-eight-states-and-all-native-bases-still-decode');
  for (const [pack, count] of [['customisation', 88], ['customisation-pr257', 5], ['customisation-pr257-lot09', 8]]) {
    await page.locator('[data-recovered-pack="' + pack + '"]').click();
    await page.getByText(count + ' fiche(s) · page 1 sur ' + Math.ceil(count / 18), { exact: true }).waitFor();
  }
  checks.push('lot07-lot08-lot09-counts-preserved');
  await page.keyboard.press('Escape');
  await page.getByText('Archives fermées', { exact: true }).waitFor();
  checks.push('escape-closes-panel');
  await page.goto('http://127.0.0.1:' + port + '/native-compositing', { waitUntil: 'networkidle' });
  await page.locator('img').evaluateAll(async images => { await Promise.all(images.map(image => image.decode())); });
  await page.screenshot({ path: out + '/native-alpha-three-backgrounds.png', fullPage: true });
  if (await page.locator('img').count() !== 15) throw Error('Compositing samples incomplete');
  checks.push('all-five-native-pngs-composited-on-light-dark-checker-backgrounds');
  if (errors.length || httpErrors.length) throw Error(JSON.stringify({ errors, httpErrors }));
  const result = { status: 'passed', checks, pageErrors: errors, httpErrors, executedInputs, browserBundleSha256, nativePngsDecoded: decoded, nativeV15Decoded: nativeV15.assets.map(asset => ({ id: asset.id, src: asset.src, width: asset.width, height: asset.height, sha256: asset.sha256 })), xenoNativeSourcesDecoded: xenoDecoded, legacyReferenceUrls: legacyUrls, viewport: { width: 1440, height: 1100 }, scope: 'Actual source library component and native image bytes in an isolated browser harness; native compositing snapshots for visual review. Full game navigation and artistic 1:1 certification are outside this check.' };
  await fs.writeFile(out + '/result.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ status: result.status, checks: checks.length, pageErrors: errors, httpErrors }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
