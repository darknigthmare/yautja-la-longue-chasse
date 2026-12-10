import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = resolve(root, 'tests/browser/hunt-trophy-methods-v281.fixture.jsx');
const output = resolve(process.env.HUNT_TROPHY_QA_OUTPUT ?? `/tmp/hunt-trophy-methods-v281/${new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')}`);
await mkdir(output, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sources = {}, servedAssets = {}, errors = [], checks = [], captures = [];
const report = { createdAt: new Date().toISOString(), status: 'running', output,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  scope: 'Mounted production HuntRitesMenuV77, FieldPackV112, ConservationPanelV112/ConservationSpecimenV271, with production rites, anatomy, inventory and field-part drawing. Controlled defeated actor and delivered encounter result. Not a complete played hunt, a full Next build, a benchmark or artistic approval.',
  instrumentation: 'QA owns the controlled actor, React callback wiring and manual simulation increments (<= 0.05 s). It calls production admission/step/menu, stash, delivery and conservation functions without replacing them. Bundles remain in memory; sparse native art is served read-only from the exact HEAD blob.',
  driverSha256: hash(readFileSync(fileURLToPath(import.meta.url))), fixtureSha256: hash(readFileSync(fixture)),
  sources, servedAssets, errors, checks, captures };
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V281 · Prélèvement et conservation</title>
<link rel="stylesheet" href="/fixture.css"><style>
*{box-sizing:border-box}body{margin:0;background:#0b1411;color:#e5eadb;font:14px/1.45 system-ui,sans-serif}.qa-shell{max-width:1120px;margin:auto;padding:18px}.qa-header h1{font-size:25px;margin:.2rem 0}.qa-header p{margin:.5rem 0}.qa-header nav{display:flex;gap:8px;flex-wrap:wrap}.qa-header button,.qa-transfer{min-height:44px;background:#283c30;color:#f2e7c9;border:1px solid #a68d60;border-radius:4px;padding:8px 14px;font:inherit;cursor:pointer}.qa-header button:focus-visible,.qa-transfer:focus-visible{outline:3px solid #edcc87;outline-offset:3px}.qa-header button:disabled,.qa-transfer:disabled{opacity:.5}.qa-field{position:relative;min-height:780px;border:1px solid #415348;background:#101d17;padding:16px}.qa-pack{max-width:calc(100% - 380px)}.qa-pack>small{display:block;margin:10px 0;color:#a7b3a5}.qa-gallery{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.qa-part{border:1px solid #526b59;background:#14251d;padding:12px;min-width:0}.qa-part h3{font-size:15px;margin:0 0 7px}.qa-part canvas{display:block;width:100%;height:auto;background:#091710;margin-bottom:12px}.qa-part>div{max-width:120px;margin:auto}@media(max-width:600px){.qa-shell{padding:10px}.qa-header h1{font-size:21px}.qa-field{min-height:760px;padding:10px}.qa-pack{max-width:none;padding-top:590px}.qa-gallery{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`;
async function check(name, run) {
  try { const evidence = await run(); checks.push({ name, status: 'pass', evidence }); console.log('PASS', name); }
  catch (error) { checks.push({ name, status: 'fail', error: String(error) }); throw error; }
}
async function capture(page, name, locator) {
  assert.ok(captures.length < 4, 'At most four modest screenshots');
  const bytes = locator ? await locator.screenshot({ animations: 'disabled' }) : await page.screenshot({ fullPage: false, animations: 'disabled' });
  await writeFile(resolve(output, name), bytes);
  captures.push({ file: name, bytes: bytes.length, sha256: hash(bytes) });
}
let server, browser, page, failure;
try {
  const built = await build({ absWorkingDir: root, entryPoints: [fixture], bundle: true, write: false,
    format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022', minify: true,
    define: { 'process.env.NODE_ENV': '"production"' }, metafile: true,
    external: ['/game/*', '/assets/*'], outfile: '/tmp/hunt-trophy-methods-v281-memory/fixture.js', logLevel: 'silent',
    plugins: [{ name: 'production-source-fingerprints', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        const extension = extname(args.path).slice(1);
        return { contents: bytes.toString(), loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension };
      });
    } }] });
  stop();
  const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents;
  const css = built.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
  report.bundle = { bytes: js.length, sha256: hash(js), cssBytes: css.length, productionModules: Object.keys(sources).filter(path => path.startsWith('app/')) };
  assert.ok(js.length < 12 * 1024 * 1024, 'The targeted harness must remain a small in-memory bundle');
  const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
  const assetCache = new Map();
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
      if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (path === '/' || path === '/fixture.js' || path === '/fixture.css') {
        res.writeHead(200, { 'content-type': path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html' });
        res.end(path === '/' ? html : path.endsWith('.js') ? js : css); return;
      }
      if (!path.startsWith('/game/') || path.includes('..') || path.includes('\\')) throw new Error('Not a permitted native asset');
      if (!assetCache.has(path)) {
        const local = resolve(root, 'public', '.' + path), gitPath = `HEAD:public${path}`;
        const bytes = existsSync(local) ? await readFile(local) : execFileSync('git', ['show', gitPath],
          { cwd: root, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
        const blobId = execFileSync('git', ['rev-parse', gitPath], { cwd: root, encoding: 'utf8' }).trim();
        const actualBlob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
        assert.equal(actualBlob, blobId, 'The native texture must match the exact retained HEAD blob');
        servedAssets[path] = { bytes: bytes.length, sha256: hash(bytes), gitBlob: blobId, source: existsSync(local) ? 'workspace-verified-against-HEAD' : 'HEAD-blob-memory' };
        assetCache.set(path, bytes);
      }
      res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }); res.end(assetCache.get(path));
    } catch (error) { errors.push(`asset ${req.url}: ${String(error)}`); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  report.chromiumArgs = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-accelerated-2d-canvas'];
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true, args: report.chromiumArgs });
  report.chromiumVersion = browser.version();
  page = await browser.newPage({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error))); page.on('crash', () => errors.push('Chromium page crashed'));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin);
  await page.waitForFunction(() => window.huntTrophyMethodsV281?.ready, null, { timeout: 60000 });
  const snapshot = () => page.evaluate(() => window.huntTrophyMethodsV281.snapshot());
  const advance = seconds => page.evaluate(seconds => window.huntTrophyMethodsV281.advance(seconds), seconds);
  const action = name => page.locator(`[data-rite-action-v112="${name}"]`);
  const method = name => page.locator(`[data-rite-method-v281="${name}"]`);
  const before = await snapshot();
  await check('Native textures loaded and production modules mounted', async () => {
    const assets = await page.evaluate(() => window.huntTrophyMethodsV281.assets());
    assert.deepEqual(assets.failures, []);
    for (const name of ['HuntRitesMenuV77.tsx', 'FieldPackV112.tsx', 'ConservationPanelV112.tsx', 'ConservationSpecimenV271.tsx'])
      assert.ok(sources[`app/game/${name}`], name);
    assert.ok(sources['app/game/systems/huntTrophyPartsV281.ts']);
    assert.equal(before.rites.corpses.length, 1); assert.equal(before.carried.length, 0);
    return assets;
  });
  await check('Click and keyboard method selection change displayed duration and quality', async () => {
    const quick = await action('harvest-head').innerText();
    await method('careful').click(); const careful = await action('harvest-head').innerText();
    const values = text => { const match = text.match(/([\d,]+) s · qualité (\d+)\/100/);
      assert.ok(match, text); return { seconds: Number(match[1].replace(',', '.')), quality: Number(match[2]) }; };
    const a = values(quick), b = values(careful);
    assert.ok(b.seconds > a.seconds); assert.ok(b.quality > a.quality);
    assert.equal(await method('careful').getAttribute('aria-pressed'), 'true');
    await method('quick').focus(); await page.keyboard.press('Enter');
    assert.equal(await method('quick').getAttribute('aria-pressed'), 'true');
    assert.equal(await action('harvest-head').innerText(), quick);
    return { quick: a, careful: b, keyboard: 'focused native Rapide button, Enter' };
  });
  await action('analyze').click(); await advance(10);
  await action('harvest-head').click(); await advance(.3);
  await check('Mobile active work is compact, labelled and keyboard accessible', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    const panel = page.locator('[data-rite-compact-v112="true"]'); await panel.waitFor();
    const rect = await panel.boundingBox(); assert.ok(rect.x >= 0 && rect.x + rect.width <= 390 && rect.height < 210);
    const info = panel.getByRole('button', { name: 'Infos', exact: true });
    await info.focus(); await page.keyboard.press('Enter');
    assert.equal(await info.getAttribute('aria-expanded'), 'true');
    const described = await info.getAttribute('aria-controls'); assert.equal(await page.locator(`[id="${described}"]`).isVisible(), true);
    const interrupt = panel.getByRole('button', { name: 'Interrompre le geste', exact: true });
    for (const button of [info, interrupt]) { const box = await button.boundingBox(); assert.ok(box.width >= 44 && box.height >= 44); }
    assert.equal(await panel.getByRole('progressbar').getAttribute('aria-label'), 'Tête brute');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await capture(page, '01-mobile-work.png');
    await info.click();
    return { viewport: { width: 390, height: 844 }, rect, operation: (await snapshot()).menu.operation };
  });
  await advance(30);
  await page.setViewportSize({ width: 1080, height: 800 });
  await method('careful').click(); await action('harvest-spine').click(); await advance(30);
  let harvested;
  await check('Separate head and spine consume their anatomy; skull remains unavailable across a real deposit', async () => {
    harvested = await snapshot(); assert.deepEqual(harvested.carried.map(item => item.partId).sort(), ['head', 'spine']);
    assert.equal(await action('harvest-skull').isDisabled(), true);
    const skull = harvested.menu.parts.find(part => part.action === 'harvest-skull'); assert.match(skull.reason, /déjà utilisée/);
    const head = harvested.carried.find(item => item.partId === 'head');
    assert.equal(head.methodV281, 'quick'); assert.equal(harvested.carried.find(item => item.partId === 'spine').methodV281, 'careful');
    await page.getByRole('button', { name: `Déposer · ${head.label}`, exact: true }).click();
    const deposited = await snapshot(); assert.equal(deposited.carried.length, 1);
    assert.equal(deposited.rites.stashedSpecimensV112[0].specimenId, head.id);
    assert.equal(await action('harvest-skull').isDisabled(), true);
    await page.getByRole('button', { name: `Reprendre · ${head.label}`, exact: true }).click();
    assert.deepEqual((await snapshot()).carried.map(item => item.id).sort(), harvested.carried.map(item => item.id).sort());
    await action('harvest-skull').scrollIntoViewIfNeeded();
    await capture(page, '02-field-parts.png');
    return { items: harvested.carried, blockedSkull: skull.reason, depositedId: head.id };
  });
  await page.getByRole('button', { name: 'Transférer les prises à l’atelier', exact: true }).click();
  const delivered = await snapshot();
  await check('Production delivery settles the same specimen IDs once', async () => {
    assert.equal(delivered.delivered, true);
    assert.deepEqual(delivered.ledger.specimens.map(item => item.id).sort(), harvested.carried.map(item => item.id).sort());
    const result = await page.evaluate(() => window.huntTrophyMethodsV281.deliver()); assert.equal(result.ok, true);
    const repeated = await snapshot(); assert.deepEqual(repeated.ledger, delivered.ledger); assert.equal(repeated.marks, delivered.marks);
    return { ids: delivered.ledger.specimens.map(item => item.id), toolCondition: delivered.ledger.toolCondition, repeat: result.reason };
  });
  await check('Raw to cleaned keeps the same identity, quality and single paid charge through pause and resume', async () => {
    const item = delivered.ledger.specimens.find(item => item.partId === 'head');
    const card = page.locator(`[data-specimen-id-v112="${item.id}"]`);
    await card.getByRole('button', { name: `Nettoyer · 2 marques · ${item.label}`, exact: true }).click();
    let state = await snapshot(); const job = state.ledger.jobs.find(job => job.specimenId === item.id);
    assert.equal(state.marks, delivered.marks - job.costPaid);
    const duplicate = await page.evaluate(id => window.huntTrophyMethodsV281.conserve('start', id), item.id);
    assert.equal(duplicate.ok, false); assert.equal((await snapshot()).marks, state.marks);
    await card.getByRole('button', { name: `Effectuer un geste · ${item.label}`, exact: true }).click();
    await card.getByRole('button', { name: `Suspendre sans perte · ${item.label}`, exact: true }).click();
    assert.equal((await snapshot()).ledger.jobs.find(entry => entry.id === job.id).status, 'paused');
    await card.getByRole('button', { name: `Reprendre sans frais · ${item.label}`, exact: true }).click();
    assert.equal((await snapshot()).marks, state.marks);
    for (let index = 1; index < job.unitsRequired; index++)
      await card.getByRole('button', { name: `Effectuer un geste · ${item.label}`, exact: true }).click();
    const after = await snapshot(), cleaned = after.ledger.specimens.find(entry => entry.id === item.id);
    assert.deepEqual({ ...cleaned, stage: item.stage }, item); assert.equal(cleaned.stage, 'cleaned');
    assert.equal(after.ledger.specimens.length, delivered.ledger.specimens.length);
    assert.equal(after.ledger.jobs.find(entry => entry.id === job.id).status, 'completed');
    const replay = await page.evaluate(id => window.huntTrophyMethodsV281.conserve('work', id), job.id); assert.equal(replay.ok, false);
    assert.equal((await snapshot()).marks, state.marks);
    assert.equal(await card.locator('[data-specimen-stage="cleaned"]').count(), 1);
    await card.scrollIntoViewIfNeeded(); await capture(page, '03-cleaned-same-specimen.png', card);
    return { id: cleaned.id, qualityBefore: item.quality, qualityAfter: cleaned.quality,
      marksBefore: delivered.marks, marksAfter: after.marks, job, duplicateStart: duplicate, replayWork: replay };
  });
  await page.getByRole('button', { name: 'Pièces', exact: true }).click();
  await check('Production part renderer draws four distinct textured pieces', async () => {
    await page.waitForFunction(() => Object.keys(window.huntTrophyMethodsV281.gallery()).length === 4);
    const gallery = await page.evaluate(() => window.huntTrophyMethodsV281.gallery());
    for (const sample of Object.values(gallery)) { assert.equal(sample.ok, true); assert.ok(sample.opaque > 40); }
    assert.equal(new Set(Object.values(gallery).map(sample => sample.digest)).size, 4);
    const previews = await page.locator('[data-qa-gallery] [data-specimen-art]').evaluateAll(nodes => nodes.map(node => ({
      art: node.dataset.specimenArt, stage: node.dataset.specimenStage, label: node.closest('article').querySelector('h3').textContent })));
    assert.equal(previews.length, 4);
    await page.locator('[data-qa-gallery]').scrollIntoViewIfNeeded();
    await capture(page, '04-production-part-previews.png', page.locator('[data-qa-gallery]'));
    return { canvas: gallery, conservation: previews };
  });
  assert.deepEqual(errors, [], 'No browser error, missing asset or crash');
  report.finalState = await snapshot(); report.status = 'pass';
} catch (error) {
  failure = error; report.status = 'fail'; report.failure = String(error);
  if (page && captures.length < 4) { try { await capture(page, 'failure.png'); } catch { /* Preserve original failure. */ } }
} finally {
  stop();
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log('REPORT', resolve(output, 'report.json'));
}
if (failure) throw failure;
