/** Strict observation of the actual clinical, facial and mask renderers.
 * Fixture only: no campaign navigation, new trauma or art certification. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, mkdtemp, rm, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = new URL('../', import.meta.url).pathname;
const output = resolve(root, process.env.YAUTJA_SKINNER_CLINICAL_QA_OUTPUT ?? 'production/spiderman-skinner-clinical-v1/browser');
const work = await mkdtemp(resolve(tmpdir(), 'skinner-clinical-v1-'));
const run = promisify(execFile), digest = data => createHash('sha256').update(data).digest('hex');
const git = args => run('git', args, { cwd: root, env: process.env, encoding: 'buffer', timeout: 45000, maxBuffer: 16 * 1024 * 1024 }).then(r => r.stdout);
const source = (await git(['rev-parse', 'HEAD'])).toString().trim();
const report = { schemaVersion: 1, passed: false, source, runId: process.env.GITHUB_RUN_ID ?? null, runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
  scope: 'Five configurations/four identities in real DOM, traversal and hunt compositors; real clinical writer and native ground-mask checkpoint.',
  limitations: ['The injury and physical clinic presence are declared fixture inputs; no new native trauma or played Earth journey is certified.',
    'Source artwork remains generated-unvalidated, working-placement; no human 1:1 review is claimed.'],
  tests: [], captures: [], workingSources: [], assets: [], runtimeErrors: [], consoleErrors: [], failedRequests: [], unavailableAssets: [] };
const mime = { '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const cache = new Map();
async function asset(url) {
  if (!cache.has(url)) cache.set(url, (async () => {
    const path = 'public' + url;
    try {
      const blob = (await git(['rev-parse', source + ':' + path])).toString().trim();
      const bytes = await readFile(resolve(root, path)).catch(() => git(['cat-file', 'blob', blob]));
      const actual = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
      assert.equal(actual, blob, 'Served asset must be the exact source-commit blob: ' + path);
      report.assets.push({ path, bytes: bytes.length, sha256: digest(bytes), gitBlob: blob }); return bytes;
    } catch (error) { report.unavailableAssets.push({ path, error: error.message }); return null; }
  })());
  return cache.get(url);
}
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Atlas et clinique</title><style>
*{box-sizing:border-box}body{margin:0;background:#111b18;color:#eee9d9;font:15px system-ui}main{padding:24px}h1{font-size:25px}p{color:#bac6be}nav{display:flex;gap:14px;padding:12px;background:#1f3029;align-items:center}select,button{padding:8px;background:#101b16;color:#eee9d9;border:1px solid #6b796b}h2{font-size:16px}.views,.objects{display:flex;gap:12px}.views article{width:384px}.views .frame,.views canvas,.views [data-hunt-holder]{width:384px;height:512px;display:block}.frame{position:relative;overflow:hidden}.views article,.objects article{background:#1b2b23}.objects article{min-width:320px}aside{height:192px;overflow:hidden}</style><div id="root"></div><script src="/fixture.js"></script></html>`;
const server = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
    if (url === '/') { res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end(html); return; }
    if (url === '/favicon.ico') { res.writeHead(204).end(); return; }
    if (url === '/fixture.js') { res.writeHead(200, { 'content-type': mime['.js'] }).end(await readFile(resolve(work, 'fixture.js'))); return; }
    const safe = resolve(root, 'public', '.' + url).startsWith(resolve(root, 'public') + sep) && mime[extname(url)];
    const bytes = safe ? await asset(url) : null;
    res.writeHead(bytes ? 200 : 404, { 'content-type': mime[extname(url)] ?? 'text/plain' }).end(bytes ?? url);
  } catch (error) { report.runtimeErrors.push(error.message); res.writeHead(500).end('QA asset error'); }
});
await mkdir(output, { recursive: true });
let browser;
try {
  const built = await build({ absWorkingDir: root, entryPoints: ['tests/browser/spiderman-skinner-clinical-v1.fixture.tsx'], bundle: true,
    platform: 'browser', format: 'iife', target: 'es2022', jsx: 'automatic', outfile: resolve(work, 'fixture.js'), metafile: true,
    loader: { '.css': 'empty', '.module.css': 'empty' }, logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{ name: 'native-private-test-exports', setup(api) {
      api.onLoad({ filter: /\/HuntCanvas\.tsx$/ }, async args => ({ loader: 'tsx', resolveDir: resolve(root, 'app/game'),
        contents: await readFile(args.path, 'utf8') + '\nexport { makeGameState, commandHunterBiomaskV1, updateHunterBiomaskV1, createEmptyHunterAssetBank, huntGroundBiomaskColliderV4, drawHuntGroundBiomaskV1, updateProjectiles, captureCheckpoint, restoreCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint };' }));
    } }] });
  // Source binding uses the completed metafile, not a live compiler service.
  // Release its memory before decoding the five native character configurations.
  stop();
  const paths = [...new Set([...Object.keys(built.metafile.inputs).filter(path => !path.includes('node_modules/') && !path.startsWith('<')),
    'scripts/qa-spiderman-skinner-clinical-v1.mjs', 'scripts/materialize-spiderman-skinner-v1.mjs',
    '.github/workflows/spiderman-skinner-clinical-v1.yml', 'package.json', 'package-lock.json'])].sort();
  const tree = new Map((await git(['ls-tree', '-r', '-z', '--full-tree', source])).toString().split('\0').filter(Boolean).map(row => {
    const tab = row.indexOf('\t'), [mode, type, blob] = row.slice(0, tab).split(' ');
    return [row.slice(tab + 1), { mode, type, blob }];
  }));
  for (const path of paths) {
    const bytes = await readFile(resolve(root, path)), entry = tree.get(path);
    const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.ok(entry?.type === 'blob' && ['100644', '100755'].includes(entry.mode), 'Bundle source must exist in the exact HEAD: ' + path);
    assert.equal(blob, entry.blob, 'Compiled working source differs from the attested HEAD: ' + path);
    report.workingSources.push({ path, sha256: digest(bytes), gitBlob: blob });
  }
  await writeFile(resolve(output, 'bundle-inputs.json'), JSON.stringify(paths, null, 2) + '\n');
  assert.ok(process.env.CHROMIUM_PATH, 'CHROMIUM_PATH must explicitly name the installed pinned browser');
  await access(process.env.CHROMIUM_PATH, constants.X_OK);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: { width: 1240, height: 1180 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => report.runtimeErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) report.failedRequests.push({ path: new URL(response.url()).pathname, status: response.status() }); });
  page.on('requestfailed', request => report.failedRequests.push({ path: new URL(request.url()).pathname, error: request.failure()?.errorText }));
  const ready = async () => {
    // The face surface repaints only while it is on screen: bring it back after an action scrolled to the workshop.
    await page.evaluate(() => document.querySelector('[data-dom] [data-hunter-face-surface]')?.scrollIntoView({ block: 'center' }));
    await page.waitForFunction(() => {
      const qa = window.__qaClinical, traversal = document.querySelector('[data-traversal]'), hunt = document.querySelector('[data-hunt]');
      const state = JSON.parse(traversal?.dataset.state ?? 'null');
      const face = document.querySelector('[data-dom] [data-hunter-face-surface][data-ready="true"]');
      return qa && qa.id === document.querySelector('[data-variant]')?.value && state && state.ready === state.selected && state.failed === 0
        && [traversal, hunt].every(view => view?.dataset.stamp === qa.stamp) && face?.dataset.faceOwner === qa.id
        && [...document.querySelectorAll('[data-dom] img')].every(image => image.complete && image.naturalWidth > 0);
    }, undefined, { timeout: 45000 });
    assert.deepEqual(await page.evaluate(() => window.__qaErrors), []);
    assert.equal(await page.locator('[data-user-variant-error],[data-prosthesis-asset-error],[data-hunt-holder][data-error]').count(), 0);
    assert.deepEqual(JSON.parse(await page.locator('[data-hunt]').getAttribute('data-missing')), []);
    assert.equal(await page.locator('[data-other] [data-prosthesis-leg]').count(), 0);
    const expected = await page.evaluate(() => window.__qaClinical.visual.legs?.length ? 3 : 0);
    assert.equal(await page.locator('[data-dom] [data-prosthesis-leg="right-leg"]').count(), expected);
    assert.equal(Number(await page.locator('[data-traversal]').getAttribute('data-clinical')), expected);
    const pixels = await page.locator('[data-dom] [data-hunter-face-surface]').evaluate(canvas => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let visible = 0; for (let i = 3; i < data.length; i += 4) if (data[i] > 16) visible++; return visible;
    });
    assert.ok(pixels > 250, 'the actual animated head must paint visible pixels');
  };
  const capture = async name => {
    const path = resolve(output, name + '.png'); await page.locator('.views').screenshot({ path });
    report.captures.push({ file: name + '.png', sha256: digest(await readFile(path)), state: await page.evaluate(() => window.__qaClinical) });
  };
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' }); await ready();
  const stored = await page.evaluate(() => localStorage.getItem('qa-spiderman-clinical-v1'));
  const restore = page.getByRole('button', { name: 'Poser une reconstruction · gratuit', exact: true });
  await page.locator('[data-lock]').click(); assert.equal(await restore.isDisabled(), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('qa-spiderman-clinical-v1')), stored);
  await page.locator('[data-lock]').click(); await page.locator('[data-refuse]').click(); await restore.click();
  await page.locator('[data-player-prosthetics-workshop] [data-outcome="error"]').waitFor(); await ready();
  assert.equal(await page.evaluate(() => localStorage.getItem('qa-spiderman-clinical-v1')), stored);
  assert.equal(await page.locator('[data-dom] [data-prosthesis-leg]').count(), 0);
  report.tests.push({ name: 'suspension-and-write-refusal-retain-the-exact-dossier', passed: true });
  await page.locator('[data-refuse]').click(); await restore.click();
  await page.waitForFunction(() => window.__qaClinical.visual.legs?.length === 1); await ready();
  assert.equal(await page.evaluate(() => window.__qaClinical.marks), 80);
  await page.reload({ waitUntil: 'domcontentloaded' }); await ready();
  assert.equal(await page.evaluate(() => window.__qaClinical.visual.legs.length), 1);
  report.tests.push({ name: 'free-reconstruction-survives-the-real-durable-writer-and-reload', passed: true });
  for (const id of ['spiderman-hunter-01','spiderman-hunter-02','spiderman-hunter-03','spiderman-skinner','spiderman-skinner-rat-outfit']) {
    await page.locator('[data-variant]').selectOption(id); await ready();
    await page.locator('[data-facing]').click(); await ready();
    await capture(id);
    report.tests.push({ name: 'five-configurations-clinical-compositors:' + id, passed: true });
    if (id === 'spiderman-hunter-01' || id === 'spiderman-hunter-02') {
      await page.waitForFunction(() => window.__qaGround?.id.startsWith(window.__qaClinical.id) && Number(document.querySelector('[data-ground]')?.dataset.visible) > 20
        && document.querySelector('[data-biomask-workshop-preview="ready"]'));
      const result = await page.evaluate(() => window.__qaGround.probe());
      assert.equal(result.condition, 83); assert.equal(result.id, result.current.maskId);
      assert.deepEqual(result.current, result.restored); assert.deepEqual(result.colliderBefore, result.colliderAfter);
      const file = 'ground-mask-' + id + '.png'; await page.locator('.objects').screenshot({ path: resolve(output, file) });
      report.captures.push({ file, sha256: digest(await readFile(resolve(output, file))), mask: result });
      report.tests.push({ name: 'native-ground-mask-viewport-damage-checkpoint:' + id, passed: true });
    }
  }
  assert.deepEqual(await page.evaluate(() => window.__qaErrors), []);
  for (const errors of [report.runtimeErrors, report.consoleErrors, report.failedRequests, report.unavailableAssets]) assert.deepEqual(errors, []);
  assert.equal((await git(['rev-parse', 'HEAD'])).toString().trim(), source);
  report.passed = true;
} catch (error) { report.error = error.stack ?? String(error); process.exitCode = 1; }
finally {
  await browser?.close(); if (server.listening) await new Promise(done => server.close(done)); stop();
  await writeFile(resolve(output, 'SPIDERMAN_SKINNER_CLINICAL_RECEIPT.json'), JSON.stringify(report, null, 2) + '\n');
  await rm(work, { recursive: true, force: true });
  console.log(JSON.stringify({ passed: report.passed, source, tests: report.tests.length, captures: report.captures.length, output, error: report.error }, null, 2));
}
