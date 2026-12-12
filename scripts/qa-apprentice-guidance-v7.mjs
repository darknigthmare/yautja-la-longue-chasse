/** Responsive/accessibility qualification of the production field HUD.
 * Real CPU snapshots are rendered with React, global CSS and HuntCanvas CSS.
 * This host does not claim to mount GameClient or play combat in Chromium. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import { chromium } from 'playwright-core';
import { apprenticeGuidanceBrowserCasesV7 } from '../tests/helpers/apprentice-guidance-browser-v7.mjs';

const out = resolve(process.env.APPRENTICE_GUIDANCE_QA_OUTPUT || 'docs/qa/life-paths-v7-20261210/hud');
await mkdir(out, { recursive: true });
const sources = ['app/game/ApprenticeTrialFieldHudV7.tsx', 'app/game/ApprenticeTrialFieldHudV7.module.css',
  'app/game/systems/apprenticeTrialGuidanceV7.ts', 'app/game/systems/apprenticeTrialNativeV5.ts',
  'app/game/systems/companionCloseCombatV27.ts', 'app/game/systems/huntInsertion.ts',
  'app/game/HuntCanvas.tsx', 'app/game/HuntCanvas.module.css', 'app/globals.css',
  'scripts/qa-apprentice-guidance-v7.mjs', 'tests/browser/apprentice-guidance-v7.fixture.tsx',
  'tests/helpers/apprentice-guidance-browser-v7.mjs', 'tests/helpers/apprentice-twenty-v7.mjs',
  'tests/helpers/apprentice-trial-v5-fixture.mjs'];
const sha = value => createHash('sha256').update(value).digest('hex');
const hashes = async () => Object.fromEntries(await Promise.all(sources.map(async file => [file, sha(await readFile(file))])));
const sourceHashes = await hashes();
const fixtures = await apprenticeGuidanceBrowserCasesV7();
assert.equal(fixtures.cases.length, 5, 'five native field cases are required');
const fixtureBytes = JSON.stringify(fixtures, null, 2) + '\n';
await writeFile(resolve(out, 'native-snapshots.json'), fixtureBytes);
const bundle = await build({ entryPoints: ['tests/browser/apprentice-guidance-v7.fixture.tsx'], bundle: true, minify: true,
  write: false, format: 'esm', platform: 'browser', jsx: 'automatic', loader: { '.css': 'local-css' },
  define: { 'process.env.NODE_ENV': '"production"' }, outdir: '/tmp/apprentice-guidance-v7-browser', logLevel: 'silent' });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const globals = (await postcss([tailwindcss()]).process(await readFile('app/globals.css', 'utf8'), { from: resolve('app/globals.css') })).css;
assert.deepEqual(await hashes(), sourceHashes, 'sources stay stable during snapshot preparation and bundling');
const missingRequests = [], pageErrors = [], checks = [], captures = [];
const report = { status: 'running', scope: 'Five CPU-native field snapshots in the production HUD and actual HuntCanvas disclosure/CSS. Chromium checks rendering, responsive bounds and accessibility; it does not play combat or mount GameClient.',
  sourceHashes, fixtureSha256: sha(fixtureBytes), bundleSha256: sha(js), globalCssSha256: sha(globals),
  cases: fixtures.cases.map(item => ({ id: item.id, code: item.guidance.code, witness: item.guidance.witness.state })),
  pageErrors, missingRequests, checks, captures };
const shell = '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Épreuve personnelle · recette V7</title><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/app.css"><style>body{margin:0;padding:16px;background:#0b1412;color:#e3e7d8;font-family:Arial,sans-serif}.field-qa-page{max-width:760px;margin:0 auto}.field-qa-heading{margin-bottom:20px}.field-qa-heading p,.field-qa-boundary{font-size:13px;line-height:1.55;color:#aabdad}.field-qa-heading h1{font-size:clamp(22px,4vw,30px);margin:8px 0}.field-qa-navigation{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.field-qa-navigation button{font:inherit;font-size:12px;min-height:44px;padding:8px 12px;border:1px solid #718a72;border-radius:6px;color:#deead8;background:#1a2e25}.field-qa-navigation button[aria-pressed=true]{color:#fff3ca;border-color:#cabb89;background:#304332}.field-qa-navigation button:focus-visible{outline:3px solid #efce87;outline-offset:3px}.field-qa-frame{min-width:0;padding:8px 0;border:1px solid #394d3e;border-radius:10px;background:#0d1d18}.field-qa-boundary{margin-top:14px}@media(max-width:480px){body{padding:10px}.field-qa-heading{margin-bottom:14px}}</style><div id="root"></div><script type="module" src="/app.js"></script></html>';
const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const content = pathname === '/' ? ['text/html', shell] : pathname === '/app.js' ? ['application/javascript', js]
    : pathname === '/app.css' ? ['text/css', css] : pathname === '/global.css' ? ['text/css', globals]
      : pathname === '/cases.json' ? ['application/json', JSON.stringify(fixtures.cases)] : null;
  if (content) { response.writeHead(200, { 'content-type': content[0] }); response.end(content[1]); }
  else if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); }
  else { missingRequests.push(pathname); response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
const check = (name, value, detail) => { assert.ok(value, name); checks.push({ name, passed: true, ...(detail === undefined ? {} : { detail }) }); };
try {
  browser = await chromium.launch({ executablePath: process.env.APPRENTICE_GUIDANCE_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : chromium.executablePath()),
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const url = `http://127.0.0.1:${server.address().port}/`;
  for (const viewport of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.name === 'mobile', hasTouch: viewport.name === 'mobile', reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(String(error)));
    await page.goto(url); await page.locator('[data-apprentice-guidance-v7]').waitFor();
    for (const item of fixtures.cases) {
      const button = page.locator(`[data-field-qa-case="${item.id}"]`);
      if (viewport.name === 'mobile') await button.tap(); else await button.click();
      const hud = page.locator('[data-apprentice-trial-hud-v5]');
      await page.locator(`[data-field-qa-selected="${item.id}"]`).waitFor();
      check(`${viewport.name}/${item.id}: native diagnosis`, await hud.getAttribute('data-apprentice-guidance-v7') === item.guidance.code);
      check(`${viewport.name}/${item.id}: separate witness state`, await hud.locator('[data-apprentice-witness-v7]').getAttribute('data-apprentice-witness-v7') === item.guidance.witness.state);
      check(`${viewport.name}/${item.id}: named native progress`, await hud.getByRole('progressbar', { name: 'Geste personnel accompli' }).count() === 1);
      check(`${viewport.name}/${item.id}: no frame-by-frame live announcement`, await hud.locator('[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"]').count() === 0);
      check(`${viewport.name}/${item.id}: read-only HUD`, await hud.locator('button,input,select,a').count() === 0);
      const bounds = await hud.evaluate(element => {
        const outer = element.getBoundingClientRect();
        return { width: outer.width, height: outer.height, viewport: innerWidth,
          pageOverflow: document.documentElement.scrollWidth > innerWidth,
          clipped: [...element.querySelectorAll('p,strong,dd,dt,label,progress')].filter(node => {
            const box = node.getBoundingClientRect(); return box.left < outer.left - 1 || box.right > outer.right + 1 || node.scrollWidth > node.clientWidth + 1;
          }).map(node => node.textContent) };
      });
      check(`${viewport.name}/${item.id}: readable within viewport`, !bounds.pageOverflow && bounds.clipped.length === 0, bounds);
      check(`${viewport.name}/${item.id}: no engine pixels in player copy`, !/\bpx\b/.test(await hud.innerText()));
      const filename = `${viewport.name}-${item.id}.png`;
      await page.screenshot({ path: resolve(out, filename), fullPage: true });
      const bytes = await readFile(resolve(out, filename)); captures.push({ path: filename, bytes: bytes.length, sha256: sha(bytes) });
    }
    await page.keyboard.press('Tab');
    check(`${viewport.name}: keyboard focus remains available`, await page.evaluate(() => document.activeElement?.tagName === 'BUTTON' || document.activeElement?.tagName === 'SUMMARY'));
    await context.close();
  }
  const narrow = await browser.newPage({ viewport: { width: 320, height: 740 } });
  await narrow.goto(url); await narrow.locator('[data-apprentice-guidance-v7]').waitFor();
  check('320 px: no horizontal overflow', await narrow.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await narrow.close();
  check('no page exception', pageErrors.length === 0, pageErrors);
  check('no missing resource', missingRequests.length === 0, missingRequests);
  assert.deepEqual(await hashes(), sourceHashes, 'source identity retained throughout browser qualification');
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error?.stack ?? error); throw error;
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, checks: checks.length, captures: captures.length, output: out }));
}
