import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'outputs/archive-recovery-gallery-20261204'));
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
await fs.mkdir(out, { recursive: true });
await build({
  stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import Library from './app/game/RecentSpriteLibraryV85'; createRoot(document.getElementById('root')).render(<Library onClose={()=>{document.getElementById('root').textContent='Archives fermées';}}/>);`, resolveDir: root, loader: 'tsx' },
  bundle: true, outfile: out + '/preview.js', platform: 'browser', format: 'esm', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
});
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.setHeader('content-type', 'text/html');
      res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/preview.css"><div id="root"></div><script type="module" src="/preview.js"></script></html>');
      return;
    }
    const base = url.pathname.startsWith('/preview.') ? out : root + '/public';
    const filename = path.resolve(base, '.' + decodeURIComponent(url.pathname));
    if (!filename.startsWith(base + '/')) { res.writeHead(403); res.end(); return; }
    const bytes = await fs.readFile(filename);
    res.setHeader('content-type', filename.endsWith('.js') ? 'text/javascript' : filename.endsWith('.css') ? 'text/css' : 'image/png');
    res.end(bytes);
  } catch { res.writeHead(404); res.end('Absent'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}), args: ['--no-sandbox'], headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [];
const httpErrors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push({ url: new URL(response.url()).pathname, status: response.status() }); });
const checks = [];
try {
  await page.goto('http://127.0.0.1:' + port, { waitUntil: 'networkidle' });
  await page.locator('[data-recovered-pack="customisation"]').click();
  await page.getByText('88 fiche(s) · page 1 sur 5', { exact: true }).waitFor();
  const nativeImage = page.locator('[data-selected-sprite-v85] img');
  await nativeImage.waitFor();
  await page.waitForFunction(() => { const image=document.querySelector('[data-selected-sprite-v85] img'); return image && image.complete && image.naturalWidth > 0; });
  checks.push('customisation-lot07-filter-88-native-image-loaded');
  await nativeImage.evaluate(async image => { await image.decode(); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  await page.screenshot({ path: out + '/customisation.png', fullPage: false });
  await page.getByRole('searchbox').fill('feral-hand-pose-a-neca');
  await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await page.locator('[data-selected-sprite-v85="archive-20261204:feral-hand-pose-a-neca-r3"]').waitFor();
  await page.getByRole('checkbox').check();
  await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); });
  if (!(await page.getByRole('link', { name: 'Image originale', exact: true }).getAttribute('href')).endsWith('/feral-hand-pose-a-neca-r3.png')) throw Error('Wrong Feral working version');
  checks.push('feral-r3-selected-rejected-r2-absent-even-with-history');
  await page.screenshot({ path: out + '/customisation-feral-r3.png', fullPage: false });
  await page.locator('[data-recovered-pack="customisation"]').click();
  await page.getByLabel('Clan ou groupe').selectOption('customisation-snake');
  await page.getByText('2 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); });
  checks.push('lot07-snake-group-two-sources');
  await page.screenshot({ path: out + '/customisation-snake.png', fullPage: false });
  const latest = JSON.parse(await fs.readFile(root + '/production/archive-recovery-20261204/customisation-lot07.json', 'utf8'));
  const previous = JSON.parse(await fs.readFile(root + '/production/archive-recovery-20261204/customisation-lot05.json', 'utf8'));
  const previousIds = new Set(previous.selected.map(item => item.source.id));
  const added = latest.selected.filter(item => !previousIds.has(item.source.id));
  const decoded = await page.evaluate(async assets => Promise.all(assets.map(asset => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ id: asset.id, width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(Error('Failed native PNG: ' + asset.id));
    image.src = asset.src;
  }))), added.map(item => ({ id: item.source.id, src: item.installed.src })));
  if (decoded.length !== 23 || decoded.some((item, index) => item.width !== added[index].installed.width || item.height !== added[index].installed.height)) throw Error('Added PNG dimensions mismatch');
  checks.push('all-23-added-selected-pngs-decode-at-native-dimensions');
  await page.locator('[data-recovered-pack="homeworld"]').click();
  await page.getByText('150 fiche(s) · page 1 sur 9', { exact: true }).waitFor();
  checks.push('homeworld-filter-150');
  await page.getByLabel('Clan ou groupe').selectOption('homeworld-kennels');
  await page.getByText('50 fiche(s) · page 1 sur 3', { exact: true }).waitFor();
  checks.push('kennels-sector-50');
  await page.getByRole('button', { name: 'Page suivante', exact: true }).click();
  await page.getByText('50 fiche(s) · page 2 sur 3', { exact: true }).waitFor();
  checks.push('pagination-next');
  await page.getByRole('searchbox').fill('HWM162-K42');
  await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('identity-search');
  await page.locator('[data-recovered-pack="homeworld"]').click();
  await page.getByText('150 fiche(s) · page 1 sur 9', { exact: true }).waitFor();
  await page.waitForFunction(() => { const image=document.querySelector('[data-selected-sprite-v85] img'); return image && image.complete && image.naturalWidth > 0; });
  await nativeImage.evaluate(async image => { await image.decode(); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  await page.screenshot({ path: out + '/homeworld.png', fullPage: false });
  checks.push('shortcut-clears-previous-filters');
  await page.locator('[data-recovered-pack="trophy-gallery"]').click();
  await page.getByText('128 fiche(s) · page 1 sur 8', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  if ((await nativeImage.evaluate(image => image.naturalWidth)) > 212) throw Error('Trophy source was resized');
  await page.screenshot({ path: out + '/trophy-gallery.png', fullPage: false });
  checks.push('trophy-gallery-128-native-small-png');
  await page.locator('[data-recovered-pack="pit-references"]').click();
  await page.getByText('12 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  await page.screenshot({ path: out + '/pit-references.png', fullPage: false });
  checks.push('pit-12-static-references-native-png');
  await page.locator('[data-recovered-pack="customisation-pr257"]').click();
  await page.getByText('5 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); });
  await page.getByText('Identité et provenance', { exact: true }).click();
  const gitLink = page.getByRole('link', { name: 'Livraison Git publiée · PR #257', exact: true });
  await gitLink.waitFor();
  if ((await gitLink.getAttribute('href')) !== 'https://github.com/darknigthmare/yautja-la-longue-chasse/tree/e814f6f5bd9855f59f5b08282e9a32e3fd6bdd9f') throw Error('LOT08 provenance is not pinned to its published commit');
  checks.push('lot08-distinct-filter-five-sources-pinned-git-provenance');
  await page.screenshot({ path: out + '/customisation-lot08.png', fullPage: false });
  await page.getByRole('searchbox').fill('city-hand-open');
  await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await page.locator('[data-selected-sprite-v85="archive-20261204:city-hand-open-r2"]').waitFor();
  await page.getByRole('checkbox').check();
  await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); });
  if (!(await page.getByRole('link', { name: 'Image originale', exact: true }).getAttribute('href')).endsWith('/city-hand-open-lot08-r2.png')) throw Error('Rejected City hand replaced the published R2');
  checks.push('lot08-city-corrected-r2-only-even-with-history');
  await page.screenshot({ path: out + '/customisation-lot08-city-r2.png', fullPage: false });
  await page.locator('[data-recovered-pack="customisation-pr257"]').click();
  await page.getByLabel('Famille').selectOption('reference');
  await page.getByText('2 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('lot08-two-body-studies-filtered-as-reference');
  const continuation = JSON.parse(await fs.readFile(root + '/app/game/data/archiveRecoveredCustomisationPr257.json', 'utf8'));
  const continuationDecoded = await page.evaluate(async assets => Promise.all(assets.map(asset => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ id: asset.id, width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(Error('Failed LOT08 native PNG: ' + asset.id));
    image.src = asset.src;
  }))), continuation.assets.map(asset => ({ id: asset.id, src: asset.src })));
  if (continuationDecoded.length !== 5 || continuationDecoded.some((item, index) => item.width !== continuation.assets[index].width || item.height !== continuation.assets[index].height)) throw Error('LOT08 PNG dimensions mismatch');
  checks.push('lot08-all-five-published-pngs-decode-at-native-dimensions');
  await page.locator('[data-recovered-pack="customisation-pr257-lot09"]').click();
  await page.getByText('8 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); });
  if ((await page.locator('[data-selected-sprite-v85] details').getAttribute('open')) === null) {
    await page.getByText('Identité et provenance', { exact: true }).click();
  }
  await gitLink.waitFor();
  if ((await gitLink.getAttribute('href')) !== 'https://github.com/darknigthmare/yautja-la-longue-chasse/tree/c741751e83c3b1f02a070aea1dd7ec6308de453c') throw Error('LOT09 provenance is not pinned to its published commit');
  checks.push('lot09-distinct-filter-eight-sources-pinned-git-provenance');
  await page.screenshot({ path: out + '/customisation-lot09.png', fullPage: false });
  await page.getByLabel('Famille').selectOption('reference');
  await page.getByText('5 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  await nativeImage.evaluate(async image => { await image.decode(); });
  checks.push('lot09-five-clothed-body-studies-filtered-as-reference');
  await page.getByLabel('Famille').selectOption('equipment');
  await page.getByText('3 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('lot09-three-weapon-studies-filtered-as-equipment');
  const lot09 = JSON.parse(await fs.readFile(root + '/app/game/data/archiveRecoveredCustomisationPr257Lot09.json', 'utf8'));
  const lot09Decoded = await page.evaluate(async assets => Promise.all(assets.map(asset => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ id: asset.id, width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(Error('Failed LOT09 native PNG: ' + asset.id));
    image.src = asset.src;
  }))), lot09.assets.map(asset => ({ id: asset.id, src: asset.src })));
  if (lot09Decoded.length !== 8 || lot09Decoded.some((item, index) => item.width !== lot09.assets[index].width || item.height !== lot09.assets[index].height)) throw Error('LOT09 PNG dimensions mismatch');
  checks.push('lot09-all-eight-published-pngs-decode-at-native-dimensions');
  await page.keyboard.press('Escape');
  await page.getByText('Archives fermées', { exact: true }).waitFor();
  checks.push('escape-closes-panel');
  if (errors.length || httpErrors.length) throw Error(JSON.stringify({ errors, httpErrors }));
  await fs.writeFile(out + '/result.json', JSON.stringify({ status: 'passed', checks, pageErrors: errors, httpErrors, addedNativePngsDecoded: decoded, gitContinuationNativePngsDecoded: continuationDecoded, lot09NativePngsDecoded: lot09Decoded,
    scope: 'Actual existing library component and selected public PNGs in an isolated browser harness; full game navigation not exercised.',
    viewport: { width: 1440, height: 1100 } }, null, 2));
  console.log(JSON.stringify({ status: 'passed', checks, pageErrors: errors, httpErrors }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
