import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'outputs/rts-v238-source-gallery-20261204'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const manifest = JSON.parse(await fs.readFile(root + '/app/game/data/rtsV238SourceRecovery20261204.json', 'utf8'));
const withLot10 = process.argv.includes('--with-lot10');
const withLighting = process.argv.includes('--with-lighting') || withLot10;
const lighting = withLighting ? JSON.parse(await fs.readFile(root + '/app/game/data/badlandsLightingStudies20261204.json', 'utf8')) : null;
const lot10 = withLot10 ? JSON.parse(await fs.readFile(root + '/app/game/data/archiveRecoveredCustomisationPr257Lot10.json', 'utf8')) : null;
await fs.mkdir(out, { recursive: true });
const bundle = await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import Library from './app/game/RecentSpriteLibraryV85'; createRoot(document.getElementById('root')).render(<Library onClose={()=>{document.getElementById('root').textContent='Archives fermées';}}/>);`, resolveDir: root, loader: 'tsx' }, bundle: true, outfile: out + '/preview.js', platform: 'browser', format: 'esm', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', metafile: true });
const executedInputs = await Promise.all([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('<') && !file.includes('node_modules/')), 'scripts/qa-rts-v238-source-gallery-20261204.mjs'].sort().map(async file => {
  const bytes = await fs.readFile(path.resolve(root, file));
  return { path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}));
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/preview.css"><div id="root"></div><script type="module" src="/preview.js"></script></html>');
      return;
    }
    if (url.pathname === '/native-compositing' || url.pathname === '/lot10-compositing') {
      const isLot10 = url.pathname === '/lot10-compositing';
      const originals = isLot10 ? (lot10?.assets ?? []) : [...manifest.assets.filter(asset => asset.sourceImageRole === 'original'), ...(lighting?.assets ?? [])];
      const rows = originals.map(asset => '<section><h2>' + asset.label + '</h2><div class="row">' + ['light', 'dark', 'magenta'].map(background => '<figure class="' + background + '"><img src="' + asset.src + '" alt="' + asset.label + '"></figure>').join('') + '</div></section>').join('');
      res.setHeader('content-type', 'text/html');
      const title = isLot10 ? 'LOT10 · huit angles de trois études et deux modèles d’équipement' : withLighting ? 'Sept originaux RTS V238 et deux études Badlands' : 'Sept sources originales V238';
      res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Sources natives · compositing</title><style>body{font:16px sans-serif;background:#d9dde1;margin:20px}h1{font-size:22px}h2{font-size:16px;margin:12px 0 6px}.row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0;height:260px;display:grid;place-items:center;border:1px solid #999}img{max-width:96%;max-height:250px;object-fit:contain}.light{background:#fff}.dark{background:#101820}.magenta{background:#ff00cc}</style><h1>' + title + ' · clair, sombre, magenta</h1>' + rows + '</html>');
      return;
    }
    const base = url.pathname.startsWith('/preview.') ? out : root + '/public';
    const filename = path.resolve(base, '.' + decodeURIComponent(url.pathname));
    if (!filename.startsWith(base + '/')) { res.writeHead(403); res.end(); return; }
    const bytes = await fs.readFile(filename);
    res.setHeader('content-type', filename.endsWith('.js') ? 'text/javascript' : filename.endsWith('.css') ? 'text/css' : /\.jpe?g$/i.test(filename) ? 'image/jpeg' : 'image/png');
    res.end(bytes);
  } catch { res.writeHead(404); res.end('Absent'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}), args: ['--no-sandbox'], headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1500 } });
const errors = [], httpErrors = [], checks = [], decoded = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
const shortcut = () => page.locator('[data-recovered-pack="rts-v238-sources"]');
const count = (n, current = 1) => page.getByText(`${n} fiche(s) · page ${n ? current : 0} sur ${Math.ceil(n / 18)}`, { exact: true });
const openDetails = async details => { if ((await details.getAttribute('open')) === null) await details.locator('summary').click(); };
const closeDetails = async selected => {
  while (await selected.locator('details[open]').count()) await selected.locator('details[open]').first().locator('summary').click();
};
const captureComparison = async (selected, filename) => {
  await closeDetails(selected);
  await openDetails(selected.locator('[data-source-references-v85]'));
  await selected.evaluate(element => element.scrollIntoView({ block: 'start' }));
  if ((await selected.boundingBox()).height > 1500) throw Error('Comparison exceeds the screenshot viewport');
  await selected.screenshot({ path: out + '/' + filename });
};
const captureOverview = async filename => {
  const selected = page.locator('[data-selected-sprite-v85]');
  await closeDetails(selected);
  await selected.locator('[data-source-status-v85] img').waitFor({ state: 'visible' });
  await selected.locator('[data-source-status-v85] img').evaluate(async image => { await image.decode(); });
  await page.getByRole('heading', { name: 'Personnages, équipements et décors', exact: true }).evaluate(element => element.closest('section').parentElement.scrollTo(0, 0));
  await page.locator('button[aria-pressed] img').evaluateAll(async images => {
    await Promise.all(images.filter(image => {
      const bounds = image.parentElement.getBoundingClientRect();
      return bounds.bottom > 0 && bounds.top < window.innerHeight;
    }).map(image => image.decode()));
  });
  await page.waitForFunction(() => Array.from(document.querySelectorAll('button[aria-pressed] img')).filter(image => {
    const bounds = image.parentElement.getBoundingClientRect();
    return bounds.bottom > 0 && bounds.top < window.innerHeight;
  }).every(image => !image.hidden && image.complete && image.naturalWidth > 0));
  await page.screenshot({ path: out + '/' + filename, fullPage: false });
};
try {
  await page.goto(origin, { waitUntil: 'networkidle' });
  await shortcut().click();
  await count(32).waitFor();
  if ((await shortcut().textContent()).trim() !== 'RTS V238 · 7 originaux / 25 images') throw Error('Source/crop counters conflated');
  await page.getByRole('button', { name: 'Page suivante', exact: true }).click();
  await count(32, 2).waitFor();
  if (await page.locator('button[aria-pressed]').count() !== 14) throw Error('Second source page incomplete');
  await page.getByRole('button', { name: 'Page précédente', exact: true }).click();
  await count(32).waitFor();
  checks.push('32-images-separated-as-7-originals-and-25-crops-with-two-page-navigation');
  for (const [group, expected] of [['rts-v238-originals', 7], ['rts-v238-support', 16], ['rts-v238-mission-objects', 9]]) {
    await page.getByLabel('Clan ou groupe').selectOption(group);
    await count(expected).waitFor();
    checks.push(group + '-filter-' + expected);
  }
  await shortcut().click();
  await page.getByLabel('Famille').selectOption('npc');
  await count(0).waitFor();
  checks.push('new-reference-poses-and-props-excluded-from-npc-filter');
  await shortcut().click();
  for (const asset of manifest.assets) {
    await page.getByRole('searchbox').fill(asset.identityId);
    await count(1).waitFor();
    const selected = page.locator('[data-selected-sprite-v85="' + asset.id + '"]');
    const image = selected.locator('[data-source-status-v85] img');
    await image.evaluate(async image => { await image.decode(); });
    const dimensions = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
    if (dimensions.width !== asset.width || dimensions.height !== asset.height) throw Error('Native dimensions differ: ' + asset.id);
    await openDetails(selected.locator('details').first());
    const delivery = selected.getByRole('link', { name: 'Livraison Git publiée · PR #254', exact: true });
    if (await delivery.getAttribute('href') !== manifest.sourceDelivery.url) throw Error('Wrong delivery commit');
    const references = selected.locator('[data-source-references-v85]');
    await openDetails(references);
    for (const ref of asset.sourceReferences) {
      if (typeof ref === 'string') {
        if (await references.locator('a[data-source-reference-url-v85][href="' + ref + '"]').count() !== 1) throw Error('Original project reference missing');
      } else {
        const source = references.locator('img[src="' + ref.src + '"]');
        await source.scrollIntoViewIfNeeded();
        await source.evaluate(async image => { await image.decode(); });
        const size = await source.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
        if (size.width !== ref.width || size.height !== ref.height) throw Error('Original comparison source differs');
      }
    }
    decoded.push({ id: asset.id, role: asset.sourceImageRole, ...dimensions, references: asset.sourceReferences.length });
    checks.push(asset.id + '-native-bytes-decoded-and-provenance-visible');
    if (asset.sourcePath.endsWith('/u17/left/carry-00.png')) await captureComparison(selected, 'u17-carry-source-comparison.png');
    if (asset.sourcePath.endsWith('/terrain/mission-relay-panel-broken.png')) await captureComparison(selected, 'relay-panel-source-comparison.png');
  }
  for (const [name, expected] of [['customisation', 88], ['customisation-pr257', 5], ['customisation-pr257-lot09', 8], ['xeno-reconstructed-states', 8], ['badlands-reconstructed-sources', 5], ['badlands-v15-native', 2]]) {
    await page.locator('[data-recovered-pack="' + name + '"]').click();
    await count(expected).waitFor();
    checks.push('preserved-shortcut-' + name + '-' + expected);
  }
  if (lighting) {
    const lightingShortcut = () => page.locator('[data-recovered-pack="badlands-lighting-studies"]');
    await lightingShortcut().click();
    await count(2).waitFor();
    if ((await lightingShortcut().textContent()).trim() !== 'Badlands · 2 luminaires documentés') throw Error('New studies counter differs');
    if (await page.getByRole('searchbox').inputValue() !== '' || await page.getByLabel('Famille').inputValue() !== '' || await page.getByLabel('Clan ou groupe').inputValue() !== '') throw Error('Lighting shortcut retained stale filters');
    checks.push('two-new-lighting-studies-in-their-own-pack-and-shortcut');
    await page.getByLabel('Clan ou groupe').selectOption('badlands-lighting-20261204');
    await count(2).waitFor();
    await page.getByLabel('Famille').selectOption('decor');
    await count(2).waitFor();
    checks.push('lighting-group-and-decor-filter-keep-both-studies');
    await page.getByLabel('Famille').selectOption('npc');
    await count(0).waitFor();
    checks.push('lighting-studies-excluded-from-npc-filter');
    await lightingShortcut().click();
    for (const asset of lighting.assets) {
      await page.getByRole('searchbox').fill(asset.identityId);
      await count(1).waitFor();
      const selected = page.locator('[data-selected-sprite-v85="' + asset.id + '"]');
      const image = selected.locator('[data-source-status-v85] img');
      await image.evaluate(async image => { await image.decode(); });
      const dimensions = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
      if (dimensions.width !== asset.width || dimensions.height !== asset.height) throw Error('Lighting native dimensions differ');
      await openDetails(selected.locator('details').first());
      for (const limit of asset.sourceLimits) await selected.getByText(limit, { exact: true }).waitFor();
      if (!(await selected.textContent()).includes('aucun original historique retrouvé')) throw Error('New production is misrepresented as a recovered original');
      const references = selected.locator('[data-source-references-v85]');
      await openDetails(references);
      for (const ref of asset.sourceReferences) {
        const source = references.locator('img[src="' + ref.src + '"]');
        await source.scrollIntoViewIfNeeded();
        await source.evaluate(async image => { await image.decode(); });
        const size = await source.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
        if (size.width !== ref.width || size.height !== ref.height) throw Error('Lighting photograph dimensions differ');
        if (await references.locator('[data-source-reference-publication-v85]').getAttribute('href') !== ref.publicationUrl) throw Error('Lighting photograph publication missing');
      }
      decoded.push({ id: asset.id, role: 'new-reference-source-study', ...dimensions, references: asset.sourceReferences.length });
      checks.push(asset.id + '-native-image-photo-and-limits-visible');
      await captureComparison(selected, asset.id.split(':')[1] + '-source-comparison.png');
    }
    await lightingShortcut().click();
    await count(2).waitFor();
    await captureOverview('badlands-lighting-gallery.png');
    checks.push('lighting-shortcut-clears-search-after-both-native-comparisons');
  }
  if (lot10) {
    const lot10Shortcut = () => page.locator('[data-recovered-pack="customisation-pr257-lot10"]');
    await lot10Shortcut().click();
    await count(10).waitFor();
    if ((await lot10Shortcut().textContent()).trim() !== 'Customisation · LOT10 · 8 vues / 2 équipements') throw Error('LOT10 view/model counts conflated');
    checks.push('lot10-ten-source-images-separated-as-eight-views-and-two-equipment-models');
    for (const [kind, expected] of [['reference', 8], ['equipment', 2], ['npc', 0]]) {
      await page.getByLabel('Famille').selectOption(kind);
      await count(expected).waitFor();
      checks.push('lot10-kind-' + kind + '-' + expected);
    }
    await lot10Shortcut().click();
    for (const [group, expected] of [['customisation-ahab', 1], ['customisation-exiled', 1], ['customisation-elder', 3], ['customisation-huntress', 2], ['customisation-young', 3]]) {
      await page.getByLabel('Clan ou groupe').selectOption(group);
      await count(expected).waitFor();
      checks.push('lot10-group-' + group + '-' + expected);
    }
    await lot10Shortcut().click();
    const comparisonIds = new Set(['ahab-wrist-blades-neca', 'exiled-hook-war-club-phg', 'elder-balanced-training-rear-lot10', 'huntress-balanced-training-profile-right-lot10', 'young-lean-training-profile-left-lot10']);
    for (const asset of lot10.assets) {
      await page.getByRole('searchbox').fill(asset.identityId);
      await count(1).waitFor();
      const selected = page.locator('[data-selected-sprite-v85="' + asset.id + '"]');
      const image = selected.locator('[data-source-status-v85] img');
      await image.evaluate(async image => { await image.decode(); });
      const dimensions = await image.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
      if (dimensions.width !== asset.width || dimensions.height !== asset.height) throw Error('LOT10 native dimensions differ: ' + asset.id);
      await openDetails(selected.locator('details').first());
      const delivery = selected.getByRole('link', { name: 'Livraison Git publiée · PR #257', exact: true });
      if (await delivery.getAttribute('href') !== lot10.sourceDelivery.url) throw Error('LOT10 source commit differs');
      for (const limit of asset.sourceLimits) await selected.getByText(limit, { exact: true }).waitFor();
      const references = selected.locator('[data-source-references-v85]');
      await openDetails(references);
      for (const ref of asset.sourceReferences) {
        if (typeof ref === 'string') {
          if (await references.locator('a[data-source-reference-url-v85][href="' + ref + '"]').count() !== 1) throw Error('LOT10 official reference link missing');
        } else {
          const source = references.locator('img[src="' + ref.src + '"]');
          await source.scrollIntoViewIfNeeded();
          await source.evaluate(async image => { await image.decode(); });
          const size = await source.evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight }));
          if (size.width !== ref.width || size.height !== ref.height) throw Error('Retained LOT09 front dimensions differ');
          if (await references.locator('[data-source-reference-publication-v85]').getAttribute('href') !== ref.publicationUrl) throw Error('Retained front publication missing');
        }
      }
      decoded.push({ id: asset.id, role: asset.kind === 'reference' ? 'lot10-existing-body-study-view' : 'lot10-equipment-model', ...dimensions, references: asset.sourceReferences.length, studyId: asset.sourceStudyId, view: asset.sourceView });
      checks.push(asset.id + '-native-source-angle-reference-and-limits-visible');
      if (comparisonIds.has(asset.sourceAssetId)) await captureComparison(selected, 'lot10-' + asset.sourceAssetId + '-comparison.png');
    }
    await lot10Shortcut().click();
    await count(10).waitFor();
    if (await page.getByRole('searchbox').inputValue() !== '' || await page.getByLabel('Famille').inputValue() !== '' || await page.getByLabel('Clan ou groupe').inputValue() !== '') throw Error('LOT10 shortcut retained stale filters');
    await captureOverview('customisation-lot10-gallery.png');
    checks.push('lot10-shortcut-clears-search-kind-and-group-after-all-ten-sources');
  }
  await shortcut().click();
  await count(32).waitFor();
  if (await page.getByRole('searchbox').inputValue() !== '' || await page.getByLabel('Famille').inputValue() !== '' || await page.getByLabel('Clan ou groupe').inputValue() !== '') throw Error('Shortcut retained stale filters');
  checks.push('rts-shortcut-clears-prior-search-and-filters');
  await captureOverview('rts-v238-source-gallery.png');
  await page.keyboard.press('Escape');
  await page.getByText('Archives fermées', { exact: true }).waitFor();
  checks.push('escape-closes-real-library-component');
  await page.goto(origin + '/native-compositing', { waitUntil: 'networkidle' });
  await page.locator('img').evaluateAll(async images => { await Promise.all(images.map(image => image.decode())); });
  if (await page.locator('img').count() !== (withLighting ? 27 : 21)) throw Error('Native source alpha sheet incomplete');
  await page.screenshot({ path: out + '/' + (withLighting ? 'rts-and-lighting-alpha-three-backgrounds.png' : 'originals-alpha-three-backgrounds.png'), fullPage: true });
  checks.push(withLighting ? 'seven-rts-originals-and-two-new-lighting-studies-composited-on-light-dark-magenta' : 'seven-native-originals-composited-on-light-dark-magenta');
  if (lot10) {
    await page.goto(origin + '/lot10-compositing', { waitUntil: 'networkidle' });
    await page.locator('img').evaluateAll(async images => { await Promise.all(images.map(image => image.decode())); });
    if (await page.locator('img').count() !== 30) throw Error('LOT10 native alpha sheet incomplete');
    await page.screenshot({ path: out + '/customisation-lot10-alpha-three-backgrounds.png', fullPage: true });
    checks.push('ten-lot10-native-sources-composited-on-light-dark-magenta');
  }
  if (errors.length || httpErrors.length) throw Error(JSON.stringify({ errors, httpErrors }));
  const result = { schema: withLot10 ? 'yautja.customisation-lot10-recovery.source-gallery.browser.20261204.v1' : withLighting ? 'yautja.recovery-continuation.source-gallery.browser.20261204.v1' : 'yautja.rts-v238-source-gallery.browser.20261204.v1', status: 'PASS', checks, pageErrors: errors, httpErrors,
    executedInputs, nativeImagesDecoded: decoded, browserBundleSha256: createHash('sha256').update(await fs.readFile(out + '/preview.js')).digest('hex'),
    viewport: { width: 1440, height: 1500 }, scope: 'Real V85 source-library component and V238 filter' + (withLighting ? ' plus two new Badlands lighting studies and native reference photographs' : '') + (withLot10 ? ' plus ten LOT10 native sources, their retained LOT09 fronts and official reference links' : '') + '. Native images, source comparisons, pagination and previous pack counters; no external gameplay, animation playback or canonical artistic certification.' };
  await fs.writeFile(out + '/result.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ status: result.status, checks: checks.length, decoded: decoded.length, errors, httpErrors }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
