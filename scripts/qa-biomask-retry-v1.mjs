#!/usr/bin/env node
/**
 * Isolated browser regression for failed modular images in biomask inspection.
 * All image responses are synthetic 1x1 PNGs: this checks loading and retry,
 * never the original artwork, Canvas parity or the full game.
 *
 * CHROMIUM_PATH=/path/to/chromium node scripts/qa-biomask-retry-v1.mjs
 * Optional BIOMASK_RETRY_QA_LAUNCH_CONFIG: JSON { executablePath, args }.
 * Optional BIOMASK_RETRY_QA_REPORT: a new JSON path; existing files are refused.
 * Optional BIOMASK_RETRY_QA_SOURCE_ROOT: another checkout to bundle.
 * BIOMASK_RETRY_QA_EXPECT=broken can reproduce the pre-fix failure there.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const scriptPath = fileURLToPath(import.meta.url);
const sourceRoot = resolve(process.env.BIOMASK_RETRY_QA_SOURCE_ROOT ?? resolve(dirname(scriptPath), '..'));
const expected = process.env.BIOMASK_RETRY_QA_EXPECT ?? 'fixed';
assert.ok(['fixed', 'broken'].includes(expected), 'BIOMASK_RETRY_QA_EXPECT must be fixed or broken');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const sourcePath = 'app/game/HunterRigPreview.tsx';
const report = {
  schemaVersion: 1, startedAtUtc: new Date().toISOString(), expected,
  scope: 'Network lifecycle only: synthetic 1x1 PNG responses; no artwork, Canvas or full-game qualification.',
  syntheticImages: { mimeType: 'image/png', width: 1, height: 1, originalArtLoaded: false },
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: sourceRoot, encoding: 'utf8' }).trim(),
  sources: [{ path: sourcePath, sha256: sha256(await readFile(resolve(sourceRoot, sourcePath))) }],
  scriptSha256: sha256(await readFile(scriptPath)),
  nodeVersion: process.version,
  fixture: { variantId: 'observations-spiked-tail', inspectionMode: 'biomask', expectedImages: 16 },
  pageErrors: [],
};
const bundle = await build({
  stdin: { resolveDir: sourceRoot, loader: 'tsx', contents: `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HunterRigPreview } from './app/game/HunterRigPreview';
const appearance = { presetId: 'custom', bodyMorphId: 'super', headStyleId: 'reference', biomaskId: 'jungle',
  skinId: 'ochre-mottle', dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic',
  armorTintId: 'bronze', trophyAdornmentId: 'none', laserColorId: 'crimson',
  userVariant: { variantId: 'observations-spiked-tail', partOverrides: {} } };
createRoot(document.getElementById('root')!).render(<HunterRigPreview appearance={appearance as any}
  armorId='scout' weaponIds={[]} inspectionMode='biomask' size={256} />);
` },
  bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic', logLevel: 'silent',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const png = await sharp({ create: { width: 1, height: 1, channels: 4,
  background: { r: 1, g: 1, b: 1, alpha: 1 } } }).png().toBuffer();
let mode = 'fail', requests = 0;
const pending = [], requestPaths = [];
const succeed = response => {
  response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); response.end(png);
};
const server = createServer((request, response) => {
  if (request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<div id="root"></div><script src="/bundle.js"></script>');
  } else if (request.url === '/bundle.js') {
    response.writeHead(200, { 'Content-Type': 'application/javascript' }); response.end(bundle.outputFiles[0].text);
  } else if (/\.(png|webp|jpg)$/.test(request.url)) {
    requests++; requestPaths.push(request.url);
    if (mode === 'fail') {
      response.writeHead(503, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); response.end('temporary failure');
    } else if (mode === 'success') succeed(response);
    else pending.push(response);
  } else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, failure;
try {
  const configPath = process.env.BIOMASK_RETRY_QA_LAUNCH_CONFIG;
  const config = configPath ? JSON.parse(await readFile(configPath, 'utf8')) : null;
  if (config) {
    assert.ok(typeof config.executablePath === 'string' && config.executablePath);
    assert.ok(Array.isArray(config.args) && config.args.every(arg => typeof arg === 'string'));
  }
  const launch = { executablePath: config?.executablePath ?? process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
    headless: true, args: config?.args ?? ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] };
  report.browserLaunch = launch;
  browser = await chromium.launch(launch); report.browserVersion = browser.version();
  const page = await browser.newPage();
  page.on('pageerror', error => report.pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
  await page.locator('[data-user-variant-retry]').waitFor();
  report.before = { requests, status: await page.locator('[data-hunter-rig]').getAttribute('data-user-variant-status'),
    imageCount: await page.locator('img').count() };
  assert.equal(report.before.requests, 16); assert.equal(report.before.imageCount, 16);
  assert.equal(report.before.status, 'asset-error-selected-anatomy');
  await page.evaluate(() => { window.originalHead = document.querySelector('[data-rig-slot="user-variant-head"]'); });
  mode = expected === 'fixed' ? 'hold' : 'success';
  await page.locator('[data-user-variant-retry]').click();
  if (expected === 'fixed') {
    await page.waitForFunction(() => {
      const head = document.querySelector('[data-rig-slot="user-variant-head"]');
      return head !== window.originalHead && !head.complete;
    });
    report.whileLoading = { requests, status: await page.locator('[data-hunter-rig]').getAttribute('data-user-variant-status'),
      errorShown: await page.locator('[data-user-variant-error]').count() };
    assert.equal(report.whileLoading.status, 'asset-error-selected-anatomy'); assert.equal(report.whileLoading.errorShown, 1);
    assert.ok(requests > report.before.requests);
    mode = 'success'; for (const response of pending.splice(0)) succeed(response);
  }
  await page.waitForFunction(() => document.querySelector('[data-hunter-rig]').dataset.userVariantStatus === 'modular');
  if (expected === 'broken') await page.waitForTimeout(100);
  report.after = { requests, status: await page.locator('[data-hunter-rig]').getAttribute('data-user-variant-status'),
    errorShown: await page.locator('[data-user-variant-error]').count(),
    head: await page.evaluate(() => {
      const head = document.querySelector('[data-rig-slot="user-variant-head"]');
      return { sameElement: head === window.originalHead, complete: head.complete, naturalWidth: head.naturalWidth };
    }), loadedImages: await page.evaluate(() => [...document.images].filter(image => image.complete && image.naturalWidth > 0).length) };
  assert.equal(report.after.errorShown, 0);
  assert.equal(report.after.requests, expected === 'fixed' ? 32 : 16);
  assert.equal(report.after.loadedImages, expected === 'fixed' ? 16 : 0);
  assert.equal(report.after.head.sameElement, expected === 'broken');
  assert.equal(report.after.head.naturalWidth, expected === 'fixed' ? 1 : 0);
  assert.deepEqual(report.pageErrors, []);
  report.status = expected === 'fixed' ? 'RETRY_RECOVERY_VERIFIED' : 'PRE_FIX_FAILURE_REPRODUCED';
} catch (error) {
  failure = error; report.status = 'FAILED'; report.error = error.message;
} finally {
  await browser?.close();
  for (const response of pending) response.destroy();
  await new Promise(resolve => server.close(resolve));
}
report.finishedAtUtc = new Date().toISOString(); report.requestPaths = requestPaths;
const text = JSON.stringify(report, null, 2) + '\n';
if (process.env.BIOMASK_RETRY_QA_REPORT) await writeFile(process.env.BIOMASK_RETRY_QA_REPORT, text, { flag: 'wx' });
process.stdout.write(text);
if (failure) throw failure;
