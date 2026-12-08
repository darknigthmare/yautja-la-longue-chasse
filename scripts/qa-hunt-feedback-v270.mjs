import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, process.env.HUNT_FEEDBACK_QA_OUTPUT ?? 'production/hunt-feedback-v270/qa');
await mkdir(output, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const sources = {}, assets = new Map(), missing = new Set(), checks = [], errors = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/hunt-feedback-v270.fixture.tsx'],
  bundle: true, write: false, format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022',
  external: ['/game/*', '/assets/*'],
  outfile: '/tmp/hunt-feedback-v270/fixture.js', logLevel: 'silent',
  plugins: [{ name: 'capture-source-and-expose-native-qa', setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
      const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
      const extension = extname(args.path).slice(1);
      let contents = bytes.toString();
      if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
        const anchor = '    canvas,\n    /** Ground anchor in top-left texture coordinates';
        assert.ok(contents.includes(anchor), 'exact native renderer return identified');
        contents = contents.replace(anchor, '    qaBank: bank,\n    canvas,\n    /** Ground anchor in top-left texture coordinates');
        contents += '\nexport const qaHuntFeedbackV270 = { makeGameState, makeEnemy, stepGame, damageEnemy, updateHuntRitesV77, riteContextV77, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, drawNamedTrophyAtAnchor, createModularHunterCanvasRenderer };\n';
      }
      return { contents, loader: extension === 'css' ? (args.path.endsWith('.module.css') ? 'local-css' : 'css') : extension };
    });
  } }, { name: 'case-sensitive-biomask-modules', setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir, args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = await realpath(resolve(root, 'public'));
const types = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json', '.wav': 'audio/wav' };
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1200px;margin:auto}canvas{display:block}</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    if (pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); return; }
    if (pathname === '/fixture.js' || pathname === '/fixture.css') { res.writeHead(200, { 'content-type': pathname.endsWith('.js') ? 'text/javascript' : 'text/css' }); res.end(pathname.endsWith('.js') ? js : css); return; }
    if (!/^\/(game|assets|audio)\//.test(pathname) || pathname.includes('\\')) { res.writeHead(404); res.end(); return; }
    const target = await realpath(resolve(publicRoot, '.' + pathname));
    if (!target.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
    const bytes = await readFile(target); assets.set(pathname, { path: relative(root, target), bytes: bytes.length, sha256: hash(bytes) });
    res.writeHead(200, { 'content-type': types[extname(target)] ?? 'application/octet-stream' }); res.end(bytes);
  } catch { missing.add((req.url ?? '').split('?')[0]); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser, failure;
const report = { createdAt: new Date().toISOString(), scope: 'Controlled scene using native hunt state, simulation and render functions. Sprite and procedural presentation inspection; not a full campaign playthrough or film-fidelity certification.',
  instrumentation: 'QA bundle exposes the native asset bank and selected existing functions; production files are not changed.', bundleSha256: hash(js), checks };
async function capture(name, result) {
  const { png, ...evidence } = result;
  if (png) { const bytes = Buffer.from(png.split(',')[1], 'base64'); await writeFile(resolve(output, name + '.png'), bytes); evidence.image = { file: name + '.png', sha256: hash(bytes) }; }
  return evidence;
}
async function check(name, run) {
  try { const evidence = await run(); checks.push({ name, status: 'pass', evidence }); console.log('PASS', name); }
  catch (error) { checks.push({ name, status: 'fail', error: String(error) }); throw error; }
}
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 });
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(origin); await page.waitForFunction(() => window.huntFeedbackQA, { timeout: 30000 });
  await check('native anatomy and dedicated ritual sprites load without missing files', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.assets());
    assert.equal(r.bodyParts, 15); assert.deepEqual(r.flayed, [1024, 1536]); assert.deepEqual(r.humanSkull, [1254, 1254]); assert.deepEqual(r.missing, []); return r;
  });
  await check('six native treatment moments render, with one painful cry and one charge', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.medicalSheet());
    assert.equal(new Set(r.samples.map(s => s.digest)).size, 6); assert.equal(r.sounds.filter(s => s === 'yautja-pain').length, 1);
    assert.equal(r.charges, 0); assert.ok(Math.abs(r.health / r.maxHealth - .81) < 1e-6);
    assert.ok(r.samples[3].pain > .9); return capture('medicomp-native-sequence', r);
  });
  await check('reduced motion and gore keep the treatment legible through the same simulation', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.medicalSheet(true, true));
    assert.equal(r.sounds.filter(s => s === 'yautja-pain').length, 1); return capture('medicomp-reduced', r);
  });
  await check('the hanging body moves while the cable anchor and final length remain fixed', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.suspendedSheet());
    assert.deepEqual(r.poses[0].anchor, r.poses[1].anchor); assert.ok(Math.abs(r.poses[0].cableLength - r.poses[1].cableLength) < 1e-6);
    assert.notEqual(r.hashes[0], r.hashes[1]); assert.notEqual(r.hashes[1], r.hashes[2]); return capture('suspended-body-and-reduced', r);
  });
  await check('reduced motion suppresses pendulum oscillation without changing the support', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.suspendedSheet(true));
    assert.equal(r.hashes[0], r.hashes[1]); assert.equal(r.poses[0].rotation, 0); return capture('suspension-reduced-motion', r);
  });
  await check('human and exact Cryostalker spines animate independently from their rigid heads', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.trophiesSheet());
    assert.notEqual(r.hashes[0], r.hashes[1]); assert.notEqual(r.hashes[2], r.hashes[3]); assert.ok(r.joints.every(j => j.joints.length === 8)); return capture('articulated-trophies', r);
  });
  await check('reduced-motion trophies retain their native silhouette at both sampled times', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.trophiesSheet(true));
    assert.equal(r.hashes[0], r.hashes[1]); assert.equal(r.hashes[2], r.hashes[3]); return capture('trophies-reduced-motion', r);
  });
  await check('the admitted human extraction lifts a skull once and removes the head from its suspended body', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.harvestSheet());
    assert.equal(new Set(r.samples.map(s => s.digest)).size, 3); assert.ok(r.samples[0].hand.y > r.samples[2].hand.y);
    assert.equal(r.receiptCount, 1); assert.equal(r.skulls, 1); assert.equal(r.operationComplete, true);
    assert.notEqual(r.hashes[0], r.hashes[1]); assert.notEqual(r.hashes[1], r.hashes[2]);
    for (const { layers } of r.samples.slice(1)) {
      assert.ok(layers.leg >= 0 && layers.armor >= 0 && layers.skull > Math.max(layers.leg, layers.armor));
      assert.ok(layers.hand > layers.skull, 'the gripping hand stays in front of the visible skull');
    }
    return capture('human-skull-extraction', r);
  });
  await check('two genuine custom anatomies keep feet planted and free both hands for incision and skull lifting', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.fieldAnatomySheet());
    assert.equal(r.evidence.length, 2);
    for (const variant of r.evidence) {
      assert.equal(variant.loadedParts, 30); assert.deepEqual(variant.missing, []);
      assert.deepEqual(variant.frames.map(frame => frame.carriedDraws), [1, 0, 0, 1]);
      assert.deepEqual(variant.frames.map(frame => frame.skullDraws), [0, 0, 1, 0]);
      assert.deepEqual(variant.frames.map(frame => frame.bladeVisible), [false, true, false, false]);
      assert.ok(variant.frames.slice(1, 3).every(frame => frame.footDrift < 1e-6));
      assert.ok(variant.frames[2].hand.y < variant.frames[1].hand.y - 20);
      assert.ok(variant.frames[2].progress >= .62 && variant.frames[2].progress < .66);
      const layers = variant.frames[2].layers;
      assert.ok(layers.leg >= 0 && layers.armor >= 0 && layers.skull > Math.max(layers.leg, layers.armor));
      assert.ok(layers.hand > layers.skull, 'the selected hand grips the head in front of its armor');
      assert.equal(new Set(variant.frames.map(frame => frame.digest)).size, 4);
      assert.equal(variant.interrupted, true); assert.equal(variant.skullReceipts, 0);
    }
    return capture('custom-anatomy-fieldwork', r);
  });
  await check('four fluid families render separately and only Yautja blood emits light', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.bloodSheet());
    assert.equal(new Set(r.evidence.map(e => e.digest)).size, 4); assert.deepEqual(r.evidence.filter(e => e.profile.glow > 0).map(e => e.fluid), ['yautja']); return capture('species-blood', r);
  });
  await check('falling blood settles on the ledge and floor at their actual surface height', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.bloodSheet(false, false, true));
    assert.ok(r.evidence.every(e => e.settled.length > 0 && e.settled.every(y => y === 115 || y === 165)));
    assert.ok(r.evidence.every(e => e.settled.includes(115))); return capture('species-blood-settled', r);
  });
  await check('reduced feedback uses at most three stationary impact dots per fluid', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.bloodSheet(true, true));
    assert.ok(r.evidence.every(e => e.count <= 3 && e.stationary)); return capture('species-blood-reduced', r);
  });
  await page.evaluate(() => window.huntFeedbackQA.medicalSheet());
  await page.screenshot({ path: resolve(output, 'browser-overview.png'), fullPage: true });
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  report.browser = browser.version();
} catch (error) { failure = error; report.failure = String(error); }
finally {
  sources['scripts/qa-hunt-feedback-v270.mjs'] = hash(readFileSync(fileURLToPath(import.meta.url)));
  report.sourceSha256 = sources; report.assets = [...assets.values()]; report.missing = [...missing]; report.browserErrors = errors;
  report.status = failure ? 'fail' : 'pass';
  await writeFile(resolve(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
if (failure) throw failure;
console.log(JSON.stringify({ status: 'pass', checks: checks.length, assets: assets.size, output }));
