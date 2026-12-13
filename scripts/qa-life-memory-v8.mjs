/** Production React presentation of native saved observations. This host does
 * not play the preparation, combat, recognition or casualty in Chromium. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import { chromium } from 'playwright-core';
import { apprenticeTrialQaV5, apprenticeTrialBrowserGlobalsV5 } from '../tests/helpers/apprentice-trial-v5-fixture.mjs';
import { createLifeMemoryCasesV8, LIFE_MEMORY_MODULES_V8 } from '../tests/helpers/life-memory-v8-fixtures.mjs';

const out = resolve(process.env.LIFE_MEMORY_QA_OUTPUT || 'docs/qa/life-paths-v8-20261210/browser');
await mkdir(out, { recursive: true });
const sources = [...LIFE_MEMORY_MODULES_V8, 'app/game/LifePathsPanelV1.module.css', 'app/globals.css',
  'app/game/save.ts', 'app/game/HuntCanvas.tsx', 'app/game/systems/apprenticeTrialV5.ts',
  'app/game/systems/apprenticeTrialNativeV5.ts', 'app/game/systems/companionResidence.ts',
  'app/game/systems/huntInsertion.ts', 'app/game/systems/planetInsertion.ts',
  'tests/helpers/apprentice-trial-v5-fixture.mjs', 'tests/helpers/apprentice-twenty-v7.mjs',
  'tests/helpers/life-memory-v8-fixtures.mjs', 'tests/browser/life-memory-v8.fixture.tsx',
  'scripts/qa-life-memory-v8.mjs'];
const sha = value => createHash('sha256').update(value).digest('hex');
const hashes = async () => Object.fromEntries(await Promise.all(sources.map(async file => [file, sha(await readFile(file))])));
const sourceHashes = await hashes();
const restore = apprenticeTrialBrowserGlobalsV5();
let cases, admissions;
try {
  const qa = await apprenticeTrialQaV5({ modules: LIFE_MEMORY_MODULES_V8 });
  ({ cases, admissions } = createLifeMemoryCasesV8(qa));
} finally { restore(); }
assert.equal(cases.length, 7);
const caseBytes = JSON.stringify({ cases, admissions }, null, 2) + '\n';
await writeFile(resolve(out, 'native-snapshots.json'), caseBytes);
const bundle = await build({ entryPoints: ['tests/browser/life-memory-v8.fixture.tsx'], bundle: true, minify: true,
  write: false, format: 'esm', platform: 'browser', jsx: 'automatic', loader: { '.css': 'local-css' },
  define: { 'process.env.NODE_ENV': '"production"' }, outdir: '/tmp/life-memory-v8-browser', logLevel: 'silent' });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const globals = (await postcss([tailwindcss()]).process(await readFile('app/globals.css', 'utf8'), { from: resolve('app/globals.css') })).css;
assert.deepEqual(await hashes(), sourceHashes, 'source identity retained during native preparation and bundling');
const checks = [], captures = [], missingRequests = [], pageErrors = [];
const report = { status: 'running', scope: 'Seven CPU-generated saved observations rendered by the production LifePathsPanelV1 and LifeMemoryV2. Browser checks display, keyboard/touch consultation and responsive bounds; it does not play their combat or complete campaign navigation.',
  admissions, sourceHashes, snapshotsSha256: sha(caseBytes), bundleSha256: sha(js), globalCssSha256: sha(globals),
  cases: cases.map(item => ({ id: item.id, expected: item.expected })), checks, captures, missingRequests, pageErrors };
const shell = '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dossier de vie · mémoire V8</title><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/app.css"><style>body{margin:0;padding:16px;background:#07110e;color:#e3e7d8;font-family:Arial,sans-serif}.memory-qa-page{max-width:1180px;margin:auto}.memory-qa-heading{margin:8px 0 24px}.memory-qa-heading h1{font-size:clamp(23px,4vw,36px);margin:8px 0}.memory-qa-heading p{font-size:13px;line-height:1.55;color:#aabdad}.memory-qa-navigation{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px}.memory-qa-navigation button{font:inherit;font-size:12px;min-height:44px;padding:8px 12px;border:1px solid #718a72;border-radius:4px;color:#deead8;background:#1a2e25}.memory-qa-navigation button[aria-pressed=true]{color:#fff3ca;border-color:#cabb89;background:#304332}.memory-qa-navigation button:focus-visible{outline:3px solid #efce87;outline-offset:3px}output{display:block;color:#aabdad;font-size:12px;margin:12px 0}@media(max-width:480px){body{padding:10px}}</style><div id="root"></div><script type="module" src="/app.js"></script></html>';
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const payload = path === '/' ? ['text/html', shell] : path === '/app.js' ? ['application/javascript', js]
    : path === '/app.css' ? ['text/css', css] : path === '/global.css' ? ['text/css', globals]
      : path === '/cases.json' ? ['application/json', JSON.stringify(cases)] : null;
  if (payload) { response.writeHead(200, { 'content-type': payload[0] }); response.end(payload[1]); }
  else if (path === '/favicon.ico') { response.writeHead(204); response.end(); }
  else { missingRequests.push(path); response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const check = (name, value, detail) => { assert.ok(value, name); checks.push({ name, passed: true, ...(detail === undefined ? {} : { detail }) }); };
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.LIFE_MEMORY_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : chromium.executablePath()),
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const url = `http://127.0.0.1:${server.address().port}/`;
  for (const viewport of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.name === 'mobile', hasTouch: viewport.name === 'mobile', reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(String(error)));
    await page.goto(url); await page.locator('[data-life-paths]').waitFor();
    for (const item of cases) {
      const choose = page.locator(`[data-memory-qa-case="${item.id}"]`);
      if (viewport.name === 'mobile') await choose.tap(); else await choose.click();
      await page.locator(`[data-memory-qa-selected="${item.id}"]`).waitFor();
      const panel = page.locator('[data-life-paths]'), memory = page.locator('[data-life-memory-v2]');
      const pupil = panel.locator(`[data-life-apprentice-v8="${item.expected.apprenticeId}"]`);
      check(`${viewport.name}/${item.id}: personal rite in dossier`, await pupil.getAttribute('data-personal-rite-v8') === item.expected.personalRite);
      const name = await pupil.getByRole('heading').innerText();
      const memorial = memory.locator('[data-memory-rite-v6]').filter({ has: page.locator('strong', { hasText: name }) });
      check(`${viewport.name}/${item.id}: same personal rite in memorial`, await memorial.count() === 1 && await memorial.getAttribute('data-memory-rite-v6') === item.expected.personalRite);
      const dossierText = await pupil.innerText(), memorialText = await memorial.innerText();
      check(`${viewport.name}/${item.id}: current condition remains visible`, dossierText.includes(item.expected.availability) && memorialText.includes(item.expected.availability));
      check(`${viewport.name}/${item.id}: witness follows the actual receipt`, item.expected.witness
        ? dossierText.includes(item.expected.witness) && memorialText.includes(item.expected.witness)
        : !dossierText.includes('témoin :') && !memorialText.includes('témoin :'));
      check(`${viewport.name}/${item.id}: protected registers explained`, (await panel.locator('[data-life-memory-warning-v8]').count() === 1) === item.expected.warning &&
        (await memory.getByRole('alert').count() > 0) === item.expected.warning);
      if (item.id === 'returned') check(`${viewport.name}: return still requires recognition`, /Unblooded/.test(dossierText) && !/Blooded · reconnaissance personnelle confirmée/.test(dossierText));
      if (item.id === 'deceased') check(`${viewport.name}: earned rite and later death coexist`, /Blooded/.test(dossierText) && /Mort consignée/.test(dossierText));
      for (const [part, locator] of [['dossier', pupil], ['memorial', memorial]]) {
        const bounds = await locator.evaluate(element => {
        const outer = element.getBoundingClientRect();
        return { width: outer.width, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth,
          clipped: [...element.querySelectorAll('p,h4,strong,span')].filter(node => {
            const box = node.getBoundingClientRect(); return box.left < outer.left - 1 || box.right > outer.right + 1 || node.scrollWidth > node.clientWidth + 1;
          }).map(node => node.textContent) };
        });
        check(`${viewport.name}/${item.id}: ${part} text fits`, !bounds.overflow && bounds.clipped.length === 0, bounds);
      }
      if (['returned', 'deceased', 'future-roster', 'legacy-cadet'].includes(item.id)) {
        for (const [part, locator] of [['dossier', panel.locator('[data-life-apprentices-v8]')], ['memorial', memory]]) {
          const filename = `${viewport.name}-${item.id}-${part}.png`;
          await locator.screenshot({ path: resolve(out, filename) });
          const bytes = await readFile(resolve(out, filename)); captures.push({ path: filename, bytes: bytes.length, sha256: sha(bytes) });
        }
      }
    }
    const archive = page.getByRole('button', { name: 'Consulter le mausolée', exact: true });
    await archive.focus(); await page.keyboard.press('Enter');
    check(`${viewport.name}: native archive navigation by keyboard`, await page.locator('[data-memory-qa-navigation]').innerText() === 'mausoleum');
    const close = page.getByRole('button', { name: /^Fermer/ });
    if (viewport.name === 'mobile') await close.tap(); else await close.click();
    check(`${viewport.name}: native close command`, await page.locator('[data-memory-qa-navigation]').innerText() === 'close');
    check(`${viewport.name}: consultation issued no campaign action`, await page.locator('[data-memory-qa-commands]').getAttribute('data-memory-qa-commands') === '0');
    await context.close();
  }
  const narrow = await browser.newPage({ viewport: { width: 320, height: 740 } });
  narrow.on('pageerror', error => pageErrors.push(String(error)));
  await narrow.goto(url); await narrow.locator('[data-life-paths]').waitFor();
  check('320 px: no page overflow', await narrow.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await narrow.close();
  check('no page exception', pageErrors.length === 0, pageErrors);
  check('no missing resource', missingRequests.length === 0, missingRequests);
  assert.deepEqual(await hashes(), sourceHashes, 'source identity retained through browser qualification');
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error?.stack ?? error); throw error;
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, checks: checks.length, captures: captures.length, output: out }));
}
