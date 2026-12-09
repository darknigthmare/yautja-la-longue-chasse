import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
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
        contents += '\nexport const qaHuntFeedbackV270 = { makeGameState, makeEnemy, stepGame, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, currentHuntFieldWorkV112, currentHuntSuspensionV271, forceDecloak, renderGame, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, drawNamedTrophyAtAnchor, createModularHunterCanvasRenderer };\n';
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
function checkHaulingEvidence(r) {
  assert.equal(r.receiptCount, 1); assert.equal(r.bodyCount, 1); assert.equal(r.enemyCount, 1);
  assert.equal(r.operationComplete, true); assert.equal(r.frozen, true); assert.equal(r.duration, 2.5);
  assert.deepEqual(r.missing, []); assert.equal(new Set(r.samples.map(sample => sample.digest)).size, 6);
  for (const sample of r.samples.slice(0, -1)) {
    const bodyAnchor = { x: sample.pose.anchor.x, y: sample.pose.anchor.y };
    assert.deepEqual(bodyAnchor, { x: r.support.x, y: r.support.y });
    assert.deepEqual(sample.cable.anchor, bodyAnchor); assert.deepEqual(sample.cable.frontGrip, sample.hand);
    assert.ok(sample.footDrift < 1e-6);
    assert.ok(sample.layers.armor >= 0 && sample.layers.cable > sample.layers.armor);
    assert.ok(sample.layers.front > sample.layers.cable && sample.layers.back > sample.layers.cable);
  }
  assert.equal(r.samples.at(-1).cable, null); assert.equal(r.samples.at(-1).layers.cable, -1);
  assert.ok(r.samples[0].pose.ankles.y > r.samples.at(-1).pose.ankles.y + 30, 'the admitted corpse actually rises to its socket');
  for (let i = 1; i < r.samples.length; i++) assert.ok(r.samples[i].pose.ankles.y <= r.samples[i - 1].pose.ankles.y + 1e-6);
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
  await check('the native clamp returns to its open tray at 1.64 seconds and is stowed before the kit closes at 1.82 seconds', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.medicalTailSheet());
    assert.ok(Math.abs(r.samples[0].elapsed - 1.64) < 1e-8); assert.ok(Math.abs(r.samples[1].elapsed - 1.82) < 1e-8);
    assert.equal(r.samples[0].kitOpen, 1); assert.equal(r.samples[0].drawer, 1); assert.equal(r.samples[0].toolReach, 0);
    assert.ok(r.samples[0].toolVisibility > 0 && r.samples[0].toolVisibility < 1);
    assert.equal(r.samples[1].toolVisibility, 0); assert.equal(r.samples[1].drawer, 0);
    assert.ok(r.samples[1].kitOpen > 0 && r.samples[1].kitOpen < 1); assert.ok(r.samples[1].settle < r.samples[0].settle);
    assert.notEqual(r.samples[0].digest, r.samples[1].digest); assert.equal(r.sounds.filter(s => s === 'yautja-pain').length, 1);
    assert.equal(r.charges, 0); assert.ok(Math.abs(r.health / r.maxHealth - .81) < 1e-6);
    return capture('medicomp-return-and-stow', r);
  });
  for (const scenario of [
    { variantId: null, facing: 1, reduced: false, file: 'medicomp-palm-and-fingers' },
    { variantId: 'series03-bone-shield-spear', facing: -1, reduced: false, file: 'medicomp-custom-left' },
    { variantId: null, facing: -1, reduced: true, file: 'medicomp-grip-reduced' },
  ]) await check(`native V274 medicomp keeps its rear palm on the kit and fingers above held props (${scenario.file})`, async () => {
    const r = await page.evaluate(s => window.huntFeedbackQA.medicalGripSheetV274(s.variantId, s.facing, s.reduced), scenario);
    assert.deepEqual(r.missing, []); assert.equal(r.treatmentComplete, true);
    assert.equal(r.charges, 0); assert.ok(Math.abs(r.health / r.maxHealth - .81) < 1e-6);
    assert.equal(r.sounds.filter(sound => sound === 'yautja-pain').length, 1);
    assert.ok(r.samples.every(sample => sample.pauseStable));
    for (const sample of r.samples.slice(0, 4)) {
      assert.equal(sample.treatment.settle, 1); assert.ok(sample.palmError < 1e-6);
      assert.ok(sample.footDrift < 1e-6); assert.ok(sample.kitIndex >= 0 && sample.backHandIndex > sample.kitIndex);
      assert.ok(sample.toolIndex >= 0 && sample.frontHandIndex > sample.toolIndex);
    }
    assert.ok(r.samples[2].treatment.pain > .9);
    assert.equal(r.samples[4].toolIndex, -1); assert.ok(r.samples[4].backHandIndex > r.samples[4].kitIndex);
    assert.equal(r.samples[5].kitIndex, -1); assert.equal(r.samples[5].toolIndex, -1);
    if (scenario.variantId) {
      assert.equal(r.loadedParts, 30);
      assert.deepEqual(r.samples.map(sample => sample.carriedDraws), [0, 0, 0, 0, 0, 1]);
    }
    return capture(scenario.file, r);
  });
  await check('six native hauling phases connect both hands to the admitted socket and finish with one attached body', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.haulingSheet()); checkHaulingEvidence(r);
    assert.ok(r.samples[2].hand.y > r.samples[1].hand.y + 3); assert.ok(r.samples[4].hand.y > r.samples[3].hand.y + 3);
    assert.ok(r.samples.every(sample => sample.facing === 1)); return capture('native-hauling-sequence', r);
  });
  await check('the left-facing custom shield anatomy frees both hauling hands and restores its shield after the actual receipt', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.haulingSheet('series03-bone-shield-spear', -1)); checkHaulingEvidence(r);
    assert.equal(r.loadedParts, 30); assert.ok(r.samples.every(sample => sample.facing === -1));
    assert.deepEqual(r.samples.map(sample => sample.carriedDraws), [0, 0, 0, 0, 0, 1]);
    return capture('custom-hauling-left', r);
  });
  await check('reduced-motion hauling holds the same two grips while the admitted body continues to its socket', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.haulingSheet(null, 1, true)); checkHaulingEvidence(r);
    for (const sample of r.samples.slice(2, 5)) {
      assert.deepEqual(sample.cable.frontGrip, r.samples[1].cable.frontGrip);
      assert.deepEqual(sample.cable.backGrip, r.samples[1].cable.backGrip);
    }
    return capture('hauling-reduced-motion', r);
  });
  await check('actual cloak buffers preserve pixels at both lateral hauling guides during native decloaking', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.haulingCloakSheet());
    assert.deepEqual(r.samples.map(sample => sample.facing), [1, -1]);
    for (const sample of r.samples) {
      assert.equal(sample.outsidePreviousBounds, true); assert.ok(sample.oldGap > 18);
      assert.ok(sample.cloakAmount > .6 && sample.cloakAmount < .7); assert.ok(Math.abs(sample.progress - .1) < 1e-8);
      const present = sample.buffers.filter(buffer => buffer.guideAlphaPixels > 0);
      assert.ok(present.length >= 2, 'the real body and refracted silhouette both keep nontransparent guide pixels');
      assert.ok(present.every(buffer => sample.screenGuide.x - 4 >= buffer.x && sample.screenGuide.x + 4 <= buffer.x + buffer.width));
    }
    return capture('lateral-hauling-during-decloak', r);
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
  await check('native V274 suspended extraction moves the drip to the visible neck before its final receipt', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.suspendedDripSheetV274());
    assert.ok(r.samples[0].progress < .44); assert.ok(r.samples[1].progress >= .44 && r.samples[1].progress < 1);
    assert.deepEqual(r.samples.map(sample => sample.receipts), [0, 0, 1]);
    assert.ok(r.samples.every(sample => sample.sourceError < 1e-8 && sample.drop.fluid === 'human'));
    assert.ok(r.samples.every(sample => sample.anchor.x === r.samples[0].anchor.x && sample.anchor.y === r.samples[0].anchor.y));
    return capture('suspended-skull-drip', r);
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
  for (const facing of [1, -1]) await check(`native V272 skull extraction braces, releases and lifts with synchronized cut sounds (${facing})`, async () => {
    const r = await page.evaluate(facing => window.huntFeedbackQA.fieldworkContactSheetV272('harvest-skull', false, facing), facing);
    assert.equal(r.receipts, 1); assert.equal(r.operationComplete, true);
    assert.deepEqual(r.sounds, ['field-work', 'field-work', 'field-work', 'field-secure']);
    assert.ok(r.samples.every(sample => sample.footDrift < 1e-6));
    for (const sample of r.samples.slice(0, 2)) {
      assert.equal(sample.braceWeight, 1); assert.ok(sample.braceError < .01);
      assert.ok(sample.handlePaintIndex >= 0 && sample.lastHandIndex > sample.handlePaintIndex,
        'fingers cover the real blade grip');
    }
    assert.ok(r.samples[2].bloodParticles > 0, 'the separation is visible at its actual event');
    assert.ok(r.samples.slice(2).every(sample => sample.bladeVisibility === 0));
    assert.ok(r.samples.slice(4).every(sample => sample.braceWeight === 0));
    assert.ok(r.samples.at(-1).hand.y < r.samples[0].hand.y - 20);
    for (const { layers } of r.samples.slice(2)) assert.ok(layers.skull > layers.armor && layers.hand > layers.skull);
    return capture(facing === 1 ? 'fieldwork-contact-and-release' : 'fieldwork-contact-and-release-left', r);
  });
  await check('native V272 reduced-motion flaying keeps both grips fixed across all three authored cuts', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.fieldworkContactSheetV272('flay', true));
    assert.equal(r.receipts, 1); assert.equal(r.operationComplete, true);
    assert.deepEqual(r.sounds, ['field-work', 'field-work', 'field-work', 'field-secure']);
    for (const sample of r.samples) {
      assert.equal(sample.stroke, 0); assert.ok(sample.footDrift < 1e-6 && sample.braceError < .01);
      assert.deepEqual(sample.hand, r.samples[0].hand); assert.deepEqual(sample.palm, r.samples[0].palm);
    }
    return capture('fieldwork-reduced-motion', r);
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
  await check('V275 native simulation stops blood on solid walls, ceilings and intact cover, follows supports and releases destroyed cover', async () => {
    const r = await page.evaluate(() => window.huntFeedbackQA.bloodSurfaceSheetV275());
    const byName = Object.fromEntries(r.samples.map(sample => [sample.scenario, sample]));
    assert.ok(r.samples.every(sample => sample.pauseStable && sample.paintStable && sample.count === 1));
    for (const name of ['wall', 'moving', 'cover', 'destroyed-cover']) {
      assert.equal(byName[name].impact.settled, true);
      assert.equal(byName[name].impact.x, 1099.5);
      assert.deepEqual([byName[name].impact.surfaceNormalX, byName[name].impact.surfaceNormalY], [-1, 0]);
    }
    assert.deepEqual([byName.ceiling.result.surfaceNormalX, byName.ceiling.result.surfaceNormalY], [0, 1]);
    assert.equal(byName.ceiling.result.y, 370.5);
    assert.equal(byName['one-way'].result.settled, undefined);
    assert.ok(byName['one-way'].result.x > 1124);
    assert.equal(byName.moving.result.x - byName.moving.impact.x, 20);
    assert.equal(byName.moving.result.y - byName.moving.impact.y, 15);
    assert.equal(byName.cover.result.surfaceId, 'cover:qa-blood-obstacle');
    assert.equal(byName['destroyed-cover'].result.settled, false);
    assert.equal(byName['destroyed-cover'].result.surfaceId, undefined);
    assert.ok(byName['destroyed-cover'].result.y > byName['destroyed-cover'].impact.y);
    assert.ok(byName['destroyed-cover'].result.life <= .8);
    assert.equal(byName['destroyed-cover'].result.maxLife, byName['destroyed-cover'].impact.maxLife);
    return capture('blood-surfaces-native-v275', r);
  });
  for (const reduced of [false, true]) await check(`native V273 suspended sprite articulates its forearms and preserves paused frames (reduced=${reduced})`, async () => {
    const r = await page.evaluate(reduced => window.huntFeedbackQA.suspendedArticulationSheetV273(reduced), reduced);
    assert.ok(r.samples.every(sample => sample.pauseStable && sample.stateUnchanged));
    for (const sample of r.samples) {
      assert.deepEqual(sample.pose.anchor, { x: 180, y: 80 });
      assert.ok(Math.abs(sample.pose.cableLength - r.samples[0].pose.cableLength) < 1e-8);
      assert.equal(sample.draws.length, reduced ? 1 : 3);
    }
    if (reduced) {
      assert.equal(new Set(r.samples.map(sample => sample.digest)).size, 1);
      assert.ok(r.samples.every(sample => sample.pose.limbSway === 0));
    } else {
      assert.equal(new Set(r.samples.map(sample => sample.digest)).size, 3);
      for (const sample of r.samples) {
        const [body, ...arms] = sample.draws;
        assert.ok(arms.every(arm => arm.source[1] > body.source[1] && arm.source[3] < body.source[3]));
        assert.ok(arms.some(arm => Math.abs(arm.matrix[1] - body.matrix[1]) > 1e-4));
      }
    }
    return capture(reduced ? 'suspension-forearms-reduced' : 'suspension-forearms', r);
  });
  for (const reduced of [false, true]) await check(`native V273 trophy spine follows gravity through both wrist rotations and facings (reduced=${reduced})`, async () => {
    const r = await page.evaluate(reduced => window.huntFeedbackQA.trophyGravitySheetV273(reduced), reduced);
    // Native Canvas translations are rounded by Chromium (observed neck error
    // 0.00001092 px). Keep a subpixel gate; pure solver tests retain 1e-8.
    const nativeMatrixTolerance = .001;
    const point = (draw, x, y) => ({ x: draw.matrix[0] * x + draw.matrix[2] * y + draw.matrix[4],
      y: draw.matrix[1] * x + draw.matrix[3] * y + draw.matrix[5] });
    for (const sample of r.samples) {
      assert.equal(sample.pauseStable, true);
      const skull = sample.draws.find(draw => draw.part === 'skull'), spine = sample.draws.filter(draw => draw.part === 'spine');
      assert.equal(spine.length, 8);
      const [sx, sy, sw, sh, dx, dy, dw, dh] = skull.args;
      const neck = point(skull, dx + (642 - sx) / sw * dw, dy + (1114 - sy) / sh * dh);
      const root = point(spine[0], 0, 0);
      sample.neckError = Math.hypot(neck.x - root.x, neck.y - root.y);
      sample.maximumLengthError = 0; sample.maximumJointError = 0;
      assert.ok(sample.neckError < nativeMatrixTolerance, `native Canvas neck error ${sample.neckError}`);
      for (let index = 0; index < spine.length; index++) {
        const start = point(spine[index], 0, 0), end = point(spine[index], 0, spine[index].args[7] - .6);
        assert.ok(end.y > start.y);
        sample.maximumLengthError = Math.max(sample.maximumLengthError,
          Math.abs(Math.hypot(end.x - start.x, end.y - start.y) - sample.size * .66 / 8));
        assert.ok(sample.maximumLengthError < nativeMatrixTolerance);
        if (index + 1 < spine.length) {
          const next = point(spine[index + 1], 0, 0);
          sample.maximumJointError = Math.max(sample.maximumJointError, Math.hypot(next.x - end.x, next.y - end.y));
          assert.ok(sample.maximumJointError < nativeMatrixTolerance);
        } else assert.ok(Math.abs(Math.atan2(-(end.x - start.x), end.y - start.y)) < .2);
      }
    }
    return capture(reduced ? 'trophy-gravity-reduced' : 'trophy-gravity', r);
  });
  if (process.env.HUNT_FEEDBACK_QA_VIDEO === '1') await check('V273 silent native filmstrip completes flaying, extraction and cable suspension with one receipt each', async () => {
    const destination = resolve(output, 'native-ritual-motion.mp4');
    const encoder = spawn(process.env.FFMPEG_PATH ?? 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'image2pipe', '-framerate', '20', '-vcodec', 'png', '-i', 'pipe:0', '-an',
      '-c:v', 'libx264', '-threads', '1', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', destination], { stdio: ['pipe', 'ignore', 'pipe'] });
    let encoderError = '', last, maximumParticles = 0;
    encoder.stderr.on('data', data => { encoderError += data.toString(); });
    encoder.stdin.on('error', error => { encoderError += String(error); });
    const finished = new Promise((resolve, reject) => {
      encoder.once('error', reject);
      encoder.once('exit', code => code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${encoderError}`)));
    });
    // Install a handler immediately: early encoder failure must not become an
    // unhandled rejection while the browser is producing its first frame.
    const outcome = finished.then(() => null, error => error);
    try {
      for (let index = 0; index < 300; index++) {
        const { png, ...evidence } = await page.evaluate(index => window.huntFeedbackQA.ritualMotionFrameV273(index), index);
        await new Promise((resolve, reject) => encoder.stdin.write(Buffer.from(png.split(',')[1], 'base64'),
          error => error ? reject(error) : resolve()));
        last = evidence; maximumParticles = Math.max(maximumParticles, evidence.particles);
      }
      encoder.stdin.end();
      const error = await outcome; if (error) throw error;
    } catch (error) { encoder.stdin.destroy(); encoder.kill(); await outcome; throw error; }
    assert.equal(last.completed, true);
    assert.deepEqual(last.receiptIds.map(id => id.split(':')[0]).sort(), ['flay', 'hang', 'harvest-skull']);
    assert.ok(maximumParticles <= 240);
    const bytes = await readFile(destination);
    return { frames: 300, framesPerSecond: 20, durationSeconds: 15, silent: true, maximumParticles, last,
      video: { file: 'native-ritual-motion.mp4', bytes: bytes.length, sha256: hash(bytes) } };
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
