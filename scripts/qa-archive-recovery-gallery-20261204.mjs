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
  await page.keyboard.press('Escape');
  await page.getByText('Archives fermées', { exact: true }).waitFor();
  checks.push('escape-closes-panel');
  if (errors.length || httpErrors.length) throw Error(JSON.stringify({ errors, httpErrors }));
  await fs.writeFile(out + '/result.json', JSON.stringify({ status: 'passed', checks, pageErrors: errors, httpErrors, addedNativePngsDecoded: decoded,
    scope: 'Actual existing library component and selected public PNGs in an isolated browser harness; full game navigation not exercised.',
    viewport: { width: 1440, height: 1100 } }, null, 2));
  console.log(JSON.stringify({ status: 'passed', checks, pageErrors: errors, httpErrors }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
