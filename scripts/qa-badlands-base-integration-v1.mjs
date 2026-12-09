/** Real component browser checks, intentionally not a full GameClient claim. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'production/qa/evidence/badlands-base-integration-v1-20261209');
const publicRoot = resolve(root, 'public');
const gitFile = promisify(execFile);
const imagePlugin = { name: 'qa-static-next-image', setup(compiler) {
  compiler.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'image', namespace: 'qa' }));
  compiler.onLoad({ filter: /.*/, namespace: 'qa' }, () => ({ loader: 'tsx', resolveDir: root,
    contents: 'import React from "react";export default function Image({src,alt,width,height,loading,style,className}){return <img src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style} className={className}/>;}' }));
} };
const bundle = await build({ absWorkingDir: root,
  entryPoints: ['tests/browser/badlands-base-integration-v1.fixture.tsx'], bundle: true,
  platform: 'browser', format: 'iife', jsx: 'automatic', outfile: 'badlands-base-qa.js', write: false,
  define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'warning',
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
  publicPath: '/assets-qa', external: ['/game/*', '/sprites/*', '/audio/*', '/fonts/*'], plugins: [imagePlugin] });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const html = '<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Badlands native QA</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/qa.css"></head><body><div id="root"></div><script src="/qa.js"></script></body></html>';
const mime = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }); res.end(html); return; }
  if (path === '/qa.js' || path === '/qa.css') { res.writeHead(200, { 'content-type': path.endsWith('.js') ? 'text/javascript' : 'text/css' }); res.end(path.endsWith('.js') ? js : css); return; }
  const bundled = bundle.outputFiles.find(file => path.startsWith('/assets-qa/') && file.path.endsWith(path.slice('/assets-qa'.length)));
  if (bundled) { res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }); res.end(bundled.contents); return; }
  const asset = resolve(publicRoot, path.slice(1));
  if (!asset.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try {
    let data;
    try { data = await readFile(asset); }
    catch {
      // Sparse checkouts omit existing art. Read its exact committed blob;
      // no mock texture, placeholder, repository edit or asset generation.
      data = (await gitFile('git', ['show', `HEAD:public/${path.slice(1)}`], {
        cwd: root, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024,
      })).stdout;
    }
    res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }); res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
const report = { scope: 'Real HomeworldHub, BadlandsNativeHuntV1, HuntCanvas and MobilityGarage components; synthetic campaign owner, not full GameClient',
  viewport: '1440x900', checks: [], errors: [], missingAssets: [] };
await mkdir(out, { recursive: true });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.QA_CHROMIUM ?? '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'] });
async function pageFor(query, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, locale: 'fr-FR' });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror', error => { report.errors.push(error.message); console.log('Page error:', error.message); });
  page.on('response', response => { if (response.status() === 404) report.missingAssets.push(new URL(response.url()).pathname); });
  await page.goto(url + query, { waitUntil: 'domcontentloaded' });
  console.log('Opened:', query);
  return { page, context };
}
async function run(name, action) {
  if (process.env.QA_BADLANDS_ONLY && !name.includes(process.env.QA_BADLANDS_ONLY)) return;
  console.log('Checking:', name);
  try { await action(); report.checks.push({ name, passed: true }); console.log('Passed:', name); }
  catch (error) { report.checks.push({ name, passed: false, error: error.stack ?? String(error) }); console.log('Failed:', name, error.message); }
}
try {
  await run('physical desert threshold opens coastal briefing and returns to same threshold', async () => {
    const { page, context } = await pageFor('?mode=homeworld');
    try {
      const actor = page.locator('[data-homeworld-actor]');
      // The positioned actor anchor has no own box; its child art is visible.
      // Read the anchor only after attachment, then require active scene input.
      await actor.waitFor({ state: 'attached' });
      const position = await actor.evaluate(node => ({ x: node.getAttribute('data-x'), y: node.getAttribute('data-y') }));
      await page.locator('[data-homeworld-motion-ready="true"]').waitFor({ timeout: 90000 });
      await page.getByRole('button', { name: 'Interagir avec le point proche', exact: true }).click();
      const depart = page.locator('[data-homeworld-badlands-depart]');
      await depart.waitFor();
      assert.equal(await depart.isEnabled(), true);
      await page.screenshot({ path: resolve(out, 'homeworld-desert-threshold.png') });
      await depart.click();
      await page.locator('[data-badlands-native-hunt="briefing"]').waitFor();
      assert.equal(await page.locator('[data-badlands-model]').count(), 7);
      assert.equal(await page.locator('[data-badlands-model]:enabled').count(), 0);
      await page.screenshot({ path: resolve(out, 'coastal-briefing.png'), fullPage: true });
      await page.getByRole('button', { name: 'Revenir au seuil du Désert de Verre' }).click();
      await actor.waitFor({ state: 'attached' });
      const returned = await actor.evaluate(node => ({ x: node.getAttribute('data-x'), y: node.getAttribute('data-y') }));
      assert.deepEqual(returned, position);
      assert(Number(await page.locator('[data-qa-writes]').getAttribute('data-qa-writes')) > 0);
    } catch (error) {
      await writeFile(resolve(out, 'homeworld-failure.txt'), await page.locator('body').innerText({ timeout: 5000 }).catch(() => 'Renderer unavailable'));
      await page.screenshot({ path: resolve(out, 'homeworld-failure.png'), timeout: 5000 }).catch(() => {});
      throw error;
    } finally { await context.close(); }
  });
  await run('native hunt starts, moves, abandons, debriefs and durably records one attempt', async () => {
    const { page, context } = await pageFor('?mode=hunt&future=1');
    try {
      await page.locator('[data-badlands-native-start]').click();
      await page.locator('[data-badlands-native-hunt="hunt"] canvas').first().waitFor();
      const opening = page.locator('[data-mission-opening-v78]');
      await opening.waitFor();
      await opening.getByRole('button', { name: 'Commencer la chasse' }).click();
      const native = page.locator('[data-hunt-native-x]');
      const start = Number(await native.getAttribute('data-hunt-native-x'));
      await page.keyboard.down('KeyD');
      try { await page.waitForFunction(begin => Number(document.querySelector('[data-hunt-native-x]')?.getAttribute('data-hunt-native-x')) > begin + 60, start, { timeout: 30000 }); }
      finally { await page.keyboard.up('KeyD'); }
      await page.screenshot({ path: resolve(out, 'native-coast-in-play.png') });
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Abandonner la chasse', exact: true }).click();
      const confirm = page.getByRole('button', { name: 'Abandonner', exact: true });
      if (await confirm.isVisible().catch(() => false)) await confirm.click();
      await page.locator('[data-badlands-native-hunt="debrief"]').waitFor();
      await page.screenshot({ path: resolve(out, 'native-coast-debrief.png') });
      await page.locator('[data-badlands-native-report]').click();
      await page.waitForFunction(() => document.querySelector('[data-qa-attempts]')?.getAttribute('data-qa-attempts') === '1');
      assert.equal(await page.locator('[data-qa-badlands-screen]').getAttribute('data-qa-badlands-screen'), 'homeworld');
    } finally { await context.close(); }
  });
  await run('personal coastal skiff route renders native art, drives and persists resource use', async () => {
    const { page, context } = await pageFor('?mode=skiff');
    try {
      const depart = page.getByRole('button', { name: 'Rejoindre la patrouille du littoral', exact: true });
      await depart.waitFor(); assert.equal(await depart.isEnabled(), true); await depart.click();
      const yard = page.locator('[data-mobility-yard][data-route="badlands-coast"]');
      await yard.waitFor();
      assert.equal(await page.locator('[data-badlands-skiff-native-v1]').getAttribute('href'), '/game/badlands-screen-20261209/prime-skiff.png');
      const start = Number(await yard.getAttribute('data-x'));
      await page.getByRole('button', { name: 'Reprendre la conduite', exact: true }).click();
      await page.keyboard.down('ArrowUp');
      try { await page.waitForFunction(begin => Number(document.querySelector('[data-mobility-yard]')?.getAttribute('data-x')) > begin + 100, start, { timeout: 15000 }); }
      finally { await page.keyboard.up('ArrowUp'); }
      await page.getByRole('button', { name: 'Pause et enregistrer', exact: true }).click();
      assert(Number(await yard.getAttribute('data-tick')) > 60);
      assert(Number(await page.locator('[data-qa-writes]').getAttribute('data-qa-writes')) > 2);
      await page.screenshot({ path: resolve(out, 'native-coastal-skiff.png'), fullPage: true });
    } finally { await context.close(); }
  });
  await run('mobile coastal briefing fits the viewport and keeps departure accessible', async () => {
    const { page, context } = await pageFor('?mode=hunt', { width: 390, height: 844 });
    try {
      await page.locator('[data-badlands-native-start]').waitFor();
      const width = await page.evaluate(() => ({ inner: innerWidth, scroll: document.documentElement.scrollWidth }));
      assert(width.scroll <= width.inner + 1, JSON.stringify(width));
      await page.locator('[data-badlands-native-start]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: resolve(out, 'coastal-briefing-mobile.png'), fullPage: true });
    } finally { await context.close(); }
  });
} finally {
  report.missingAssets = [...new Set(report.missingAssets)];
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close(); await new Promise(ok => server.close(ok));
}
console.log(JSON.stringify(report, null, 2));
if (report.checks.some(check => !check.passed) || report.errors.length) process.exitCode = 1;
