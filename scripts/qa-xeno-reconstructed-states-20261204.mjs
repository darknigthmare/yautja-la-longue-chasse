import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const root = process.cwd();
const out = path.resolve(process.argv[2] ?? 'outputs/qa-xeno-reconstructed-states-20261204');
const require = createRequire(root + '/package.json');
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const source = JSON.parse(await fs.readFile(root + '/app/game/data/buriedCradleRecoveredStates20261204.json', 'utf8'));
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
    res.setHeader('content-type', filename.endsWith('.js') ? 'text/javascript' : filename.endsWith('.css') ? 'text/css' : 'image/png');
    res.end(await fs.readFile(filename));
  } catch { res.writeHead(404); res.end('Absent'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', args: ['--no-sandbox'], headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [], checks = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
  await page.locator('[data-recovered-pack="xeno-reconstructed-states"]').click();
  await page.getByText('8 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('xeno-shortcut-selects-eight-reconstructed-states');
  for (const asset of source.assets) {
    await page.getByRole('searchbox').fill(asset.sourceBaseId);
    await page.getByText('1 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
    const selected = page.locator('[data-selected-sprite-v85="' + asset.id + '"]');
    await selected.waitFor();
    const native = selected.locator('img').first();
    await native.evaluate(async im => { await im.decode(); });
    const dimensions = await native.evaluate(im => [im.naturalWidth, im.naturalHeight]);
    if (dimensions[0] !== asset.width || dimensions[1] !== asset.height) throw Error('Native size mismatch: ' + asset.id);
    const referencePanel = selected.locator('[data-source-references-v85]');
    if (!await referencePanel.evaluate(details => details.open)) {
      await selected.getByText('Bases natives de comparaison', { exact: true }).click();
    }
    if (!await referencePanel.evaluate(details => details.open)) throw Error('Reference panel stayed closed: ' + asset.id);
    const references = referencePanel.locator('img');
    await references.evaluateAll(async images => { await Promise.all(images.map(im => im.decode())); });
    if (await references.count() !== asset.sourceReferences.length) throw Error('Reference count mismatch: ' + asset.id);
    const loaded = await references.evaluateAll(images => images.every(im => im.complete && im.naturalWidth > 0));
    if (!loaded) throw Error('Missing native reference: ' + asset.id);
    checks.push('state-' + asset.sourceBaseId + '-native-and-reference-loaded');
    if (asset.sourceBaseId === '037' || asset.sourceBaseId === '059') {
      await selected.scrollIntoViewIfNeeded();
      await page.screenshot({ path: out + '/library-' + asset.sourceBaseId + '.png', fullPage: false });
    }
  }
  await page.getByLabel('Famille').selectOption('npc');
  await page.getByText('0 fiche(s) · page 0 sur 0', { exact: true }).waitFor();
  checks.push('reconstructed-source-pack-does-not-expose-npc-bodies');
  await page.locator('[data-recovered-pack="xeno-reconstructed-states"]').click();
  await page.getByText('8 fiche(s) · page 1 sur 1', { exact: true }).waitFor();
  checks.push('shortcut-clears-kind-and-source-search');
  await page.keyboard.press('Escape');
  await page.getByText('Archives fermées', { exact: true }).waitFor();
  checks.push('escape-closes-library');
  if (errors.length) throw Error(errors.join('\n'));
  const report = { status: 'passed', checks, pageErrors: errors, viewport: { width: 1440, height: 1100 },
    scope: 'Actual V85 gallery component: eight reconstruction sources selected by base, original reference comparison, native image decode and NPC exclusion. Combat traversal is not exercised.' };
  await fs.writeFile(out + '/result.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
