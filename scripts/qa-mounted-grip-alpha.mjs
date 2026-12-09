/** Inspect the actual exported PNG alpha through a browser on dark/light surfaces. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = resolve(root, 'public');
const output = resolve(root, 'production/mounted-refinement-20261206/grip-hands/browser');
mkdirSync(output, { recursive: true });
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/mountedHunterGripHands.json'), 'utf8'));
const cards = catalogue.hands.map(hand => `<figure><figcaption>${hand.ownerId}<br>${hand.slot}</figcaption><div><img id="${hand.id}" src="${hand.src}" alt="${hand.id}"></div></figure>`).join('');
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Mains en prise — alpha réel</title><style>
*{box-sizing:border-box}body{margin:0;padding:24px;background:#18212d;color:#eef3f8;font:13px system-ui}h1{font-size:21px;margin:0 0 8px}p{margin:0 0 18px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0;border:1px solid #728295;border-radius:8px;overflow:hidden}figcaption{text-align:center;padding:8px;background:#ffffff0b;height:51px}figure>div{height:240px;display:grid;place-items:center}img{display:block;max-width:210px;max-height:215px;width:auto;height:auto}body.light{background:#e8edf2;color:#18212d}
</style></head><body><h1>16 mains en prise · détourage réel</h1><p>PNG exportés avec leur alpha d’origine · sources reconstruites, validation artistique 1:1 ouverte.</p><div class="grid">${cards}</div></body></html>`;
const missing = [], errors = [];
const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.end(html); return; }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, `.${decodeURIComponent(pathname)}`);
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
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
  const page = await browser.newPage({ viewport: { width: 1100, height: 1340 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  const metrics = await page.locator('img').evaluateAll(images => images.map(image => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
    const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let maximumEdgeAlpha = 0;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) {
        maximumEdgeAlpha = Math.max(maximumEdgeAlpha, rgba[(y * canvas.width + x) * 4 + 3]);
      }
    }
    return { id: image.id, width: canvas.width, height: canvas.height, maximumEdgeAlpha };
  }));
  assert.equal(metrics.length, 16);
  assert.ok(metrics.every(image => image.maximumEdgeAlpha <= 1), 'no opaque rectangle or visible aura at crop margins');
  await page.screenshot({ path: resolve(output, 'hands-dark-background.png'), fullPage: true });
  await page.locator('body').evaluate(body => body.classList.add('light'));
  await page.screenshot({ path: resolve(output, 'hands-light-background.png'), fullPage: true });
  assert.deepEqual(missing, []); assert.deepEqual(errors, []);
  const report = { status: 'PASS', hands: metrics, missing, errors,
    meaning: 'Browser-decoded crop-edge alpha is 0 or 1 out of 255. Both screenshots composite the real exported PNGs onto the documented surface colors; RGB under alpha zero is invisible.' };
  writeFileSync(resolve(output, 'alpha-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, hands: metrics.length, maximumEdgeAlpha: Math.max(...metrics.map(hand => hand.maximumEdgeAlpha)) }));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
