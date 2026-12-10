/** Review master registration and the actual alpha of the eight exported profile cutouts. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const directory = 'production/mounted-perspective-20261206/biomech';
const output = resolve(root, directory, 'review'); mkdirSync(output, { recursive: true });
const fragment = JSON.parse(readFileSync(resolve(root, directory, 'profile.json'), 'utf8'));
const profile = fragment.profiles[0];
const registration = JSON.parse(readFileSync(resolve(root, directory, 'registration.json'), 'utf8'));
const scale = registration.sourceScale;
const tx = registration.targetPelvis.x - registration.sourcePelvis.x * scale;
const ty = registration.targetPelvis.y - registration.sourcePelvis.y * scale;
const source = name => `/repo/${directory}/raw/${name}`;
const rawImage = name => `<image href="${source(name)}" x="${tx}" y="${ty}" width="${1024 * scale}" height="${1536 * scale}"/>`;
const layer = item => `<image href="${item.src}" x="${item.placement.x}" y="${item.placement.y}" width="${item.placement.width}" height="${item.placement.height}"/>`;
const anatomy = profile.layers.filter(item => /-(head|torso|pelvis)$/.test(item.sourcePartId));
const orderedGear = ['dreads', 'chest', 'belt', 'shoulder-back', 'shoulder-front'].map(slot => profile.layers.find(item => item.sourcePartId.endsWith(`-${slot}`)));
const markers = Object.entries(profile.sourceBindPoints).map(([bone, point]) => `<g><circle cx="${point.x}" cy="${point.y}" r="1.7" fill="#4fffd3"/><text x="${point.x + 2.6}" y="${point.y}" fill="#ddfff5" font-size="3.8">${bone}</text></g>`).join('');
const svg = content => `<svg viewBox="0 0 256 384" role="img">${content}</svg>`;
const cards = profile.layers.map(item => `<figure><figcaption>${item.sourcePartId.replace(`${profile.ownerId}-`, '')}</figcaption><div><img src="${item.src}" alt="${item.sourcePartId}"></div></figure>`).join('');
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Biomécanique — découpe trois quarts</title><style>
*{box-sizing:border-box}body{margin:0;padding:24px;background:#17212a;color:#ecf4f3;font:14px system-ui}h1{font-size:23px;margin:0 0 8px}p{margin:0 0 18px}.comparison{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.comparison figure{padding:10px}figure{margin:0;border:1px solid #53697c;border-radius:8px;overflow:hidden}figcaption{text-align:center;padding:8px}svg{display:block;width:100%;height:auto}.cuts{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:24px}.cuts figure>div{height:230px;display:grid;place-items:center}.cuts img{display:block;max-height:210px;max-width:230px}body.light{background:#e8edf2;color:#18212d}
</style></head><body><h1>Biomécanique · masters et huit pièces en trois quarts</h1><p>Pixels anatomiques directs ; équipement creux reconstruit identifié. Les membres existants seront conservés dans le renderer.</p>
<section class="comparison" id="comparison"><figure><figcaption>Master équipé de référence</figcaption>${svg(rawImage('equipped-low-a-v1.png'))}</figure><figure><figcaption>Base + équipement enregistré</figcaption>${svg(layer(orderedGear[0]) + rawImage('base-low-a-v1.png') + orderedGear.slice(1).map(layer).join(''))}</figure><figure><figcaption>Coupes anatomiques et points mesurés</figcaption>${svg(anatomy.map(layer).join('') + markers)}</figure></section>
<section class="cuts" id="cuts">${cards}</section></body></html>`;
const missing = [], errors = [];
const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.end(html); return; }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = pathname.startsWith('/repo/') ? resolve(root, pathname.slice(6)) : resolve(root, 'public', `.${pathname}`);
  if (path.startsWith(root + sep) && existsSync(path)) {
    response.writeHead(200, { 'Content-Type': extname(path) === '.png' ? 'image/png' : 'application/octet-stream' });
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
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.locator('svg image').evaluateAll(images => Promise.all(images.map(image => new Promise((resolve, reject) => {
    const loaded = new Image(); loaded.onload = resolve; loaded.onerror = reject; loaded.src = image.getAttribute('href');
  }))));
  await page.locator('#comparison').screenshot({ path: resolve(output, 'master-registration-dark.png') });
  await page.locator('#cuts').screenshot({ path: resolve(output, 'eight-cutouts-dark.png') });
  await page.locator('body').evaluate(body => body.classList.add('light'));
  await page.locator('#comparison').screenshot({ path: resolve(output, 'master-registration-light.png') });
  await page.locator('#cuts').screenshot({ path: resolve(output, 'eight-cutouts-light.png') });
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  writeFileSync(resolve(output, 'master-review-report.json'), JSON.stringify({ status: 'PASS', loadedLayers: profile.layers.length,
    errors, missing, meaning: 'Source-master and cutout registration inspection only. Actual mounted renderer and fallback behavior are verified separately.' }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', loadedLayers: profile.layers.length, output }));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
