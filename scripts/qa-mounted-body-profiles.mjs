/** Actual shared mounted component: equal-camera A/B, compatibility, continuity and recovery. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, extname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, process.env.MOUNT_PROFILE_QA_OUTPUT ?? 'production/mounted-perspective-20261206/pose/profile-browser');
mkdirSync(output, { recursive: true });
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterMountAnimations.json'), 'utf8'));
const profileCatalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/mountedHunterBodyProfiles.json'), 'utf8'));
assert.equal(profileCatalogue.profiles.length, 1, 'Only the actual complete delivered biomech view is enabled');
const profile = profileCatalogue.profiles[0];
const sourceFiles = [
  'app/game/MountedHunterPreview.tsx', 'app/game/MountedHunterPreview.module.css', 'app/game/HunterRigPreview.tsx',
  'app/game/hunterMountedPose.ts', 'app/game/hunterMountedCarry.ts', 'app/game/mountedGripHands.ts',
  'app/game/mountedBodyProfiles.ts', 'app/game/data/mountedHunterBodyProfiles.json',
  'app/game/userHunterMountAnimations.ts', 'app/game/userHunterVariants.ts',
  'app/game/hunterNativeAccessories.ts', 'app/game/hunterNativeAccessoryData.json',
  'tests/browser/mounted-body-profiles.fixture.tsx', 'scripts/qa-mounted-body-profiles.mjs',
  ...profile.layers.map(layer => 'public' + layer.src),
];
const hashes = () => Object.fromEntries(sourceFiles.map(path => [path, createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex')]));
const sourceHashes = hashes();
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/mounted-body-profiles.fixture.tsx'],
  bundle: true, write: false, jsx: 'automatic', platform: 'browser', target: 'es2022',
  outfile: '/tmp/yautja-profile-review/fixture.js', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = resolve(root, 'public'), execute = promisify(execFile), gitAssets = new Map(), missing = new Set(), served = new Map();
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
    response.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:16px;background:#0a1410;color:#e2f3e7;font:14px Arial}*{box-sizing:border-box}main{max-width:1450px;margin:auto}h1{font-size:20px}h2{font-size:16px;margin:12px}.controls{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.controls label{display:flex;gap:5px;align-items:center}input{width:125px}button,select,input{font:inherit;padding:5px}.comparison{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.comparison section{background:radial-gradient(ellipse at 50% 55%,#2c4038,#09130f 75%);border:1px solid #53675c;border-radius:4px;overflow:hidden}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return;
  }
  if (pathname === '/fixture.js' || pathname === '/fixture.css') {
    response.writeHead(200, { 'Content-Type': pathname.endsWith('.js') ? 'text/javascript' : 'text/css' });
    response.end(pathname.endsWith('.js') ? js : css); return;
  }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, '.' + decodeURIComponent(pathname));
  let bytes = path.startsWith(publicRoot + sep) && existsSync(path) ? readFileSync(path) : null;
  if (!bytes && path.startsWith(publicRoot + sep) && !pathname.includes('..')) {
    if (!gitAssets.has(pathname)) gitAssets.set(pathname, execute('git', ['show', `HEAD:public/${relative(publicRoot, path)}`], {
      cwd: root, maxBuffer: 24 * 1024 * 1024, timeout: 5000, encoding: 'buffer',
      env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' },
    }).then(result => result.stdout, () => null));
    bytes = await gitAssets.get(pathname);
  }
  if (bytes) {
    served.set('public' + pathname, createHash('sha256').update(bytes).digest('hex'));
    response.writeHead(200, { 'Content-Type': { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[extname(path)] ?? 'application/octet-stream' });
    response.end(bytes); return;
  }
  missing.add(pathname); response.writeHead(404); response.end();
});
let browser, failure;
const errors = [], checks = [], captures = [], frameChecks = [], transitions = [];
let alphaCheck;
const check = (name, details = {}) => { checks.push({ name, status: 'PASS', ...details }); console.log(name, JSON.stringify(details)); };
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(25000); page.on('pageerror', error => errors.push(error.message));
  const side = which => page.locator(`[data-profile-side="${which}"] [data-mounted-preview]`);
  const state = async () => JSON.parse(await page.locator('[data-profile-state]').textContent());
  const ready = async () => {
    await page.waitForFunction(() => [...document.querySelectorAll('[data-mounted-preview]')].every(node => node.dataset.mountedStatus === 'ready'));
    const broken = await page.locator('[data-mounted-preview] img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode().catch(() => {})));
      return images.filter(image => !image.naturalWidth).map(image => image.getAttribute('src'));
    });
    assert.deepEqual(broken, []);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const capture = async name => {
    await page.locator('[data-profile-comparison]').screenshot({ path: resolve(output, `${name}.png`) });
    captures.push(`${name}.png`);
  };
  const profileImages = () => side('after').locator('img[src^="/assets/mounted-body-profiles/"]');
  const equipment = async which => side(which).locator('img[data-rig-slot^="weapon-mounted-carry-"]').evaluateAll(images => images.map(image => ({
    src: image.getAttribute('src'), equipment: image.closest('[data-mounted-carry]').getAttribute('data-equipment-id'),
    asset: image.closest('[data-mounted-carry]').getAttribute('data-asset-id'), state: image.closest('[data-mounted-carry]').getAttribute('data-carry-state'),
  })).sort((a, b) => a.equipment.localeCompare(b.equipment)));
  const assertFullProfile = async () => {
    assert.equal(await side('before').getAttribute('data-mounted-body-profile'), 'original');
    assert.equal(await side('after').getAttribute('data-mounted-body-profile'), profile.id);
    assert.equal(await profileImages().count(), 8);
    assert.equal(await side('after').locator('img[src^="/assets/mounted-grip-hands/"]').count(), 2);
    assert.ok(Number(await side('after').getAttribute('data-mounted-contact-error')) < .05);
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1`); await ready();
  await assertFullProfile();
  await capture('biomech-idle-right-cannon-before-after');
  check('The complete eight-piece owner view replaces the original once across all depth passes');
  for (const mount of process.env.MOUNT_PROFILE_QA_SKIP_FRAME_SWEEP === '1' ? [] : catalogue.mounts) {
    await page.locator('[data-profile-mount]').selectOption(mount.id); await ready();
    for (const clip of mount.clips) {
      await page.locator('[data-profile-action]').selectOption(clip.id);
      for (let index = 0; index < clip.frames.length; index++) {
        await page.locator('[data-profile-frame]').selectOption(String(index)); await ready(); await assertFullProfile();
        for (const facing of [1, -1]) {
          if ((await state()).facing !== facing) { await page.locator('button[data-profile-facing]').click(); await ready(); }
          await assertFullProfile();
          const current = await state();
          frameChecks.push({ mount: mount.id, clip: clip.id, frame: current.index, facing, maximumError: Math.max(...Object.values(current.contactError)) });
          assert.equal(await side('before').getAttribute('data-mounted-frame'), await side('after').getAttribute('data-mounted-frame'));
          const boxes = await Promise.all(['before', 'after'].map(async which => (await side(which).boundingBox())));
          assert.equal(boxes[0].width, boxes[1].width); assert.equal(boxes[0].height, boxes[1].height);
        }
        if (mount.id === 'series02-biomech-rider' && index === 2 && ['attack', 'hurt', 'run'].includes(clip.id)) {
          await page.locator('button[data-profile-facing]').click(); await ready(); await capture(`biomech-${clip.id}-03-cannon-before-after`);
        }
      }
    }
  }
  if (frameChecks.length) check('Sixty authored frames in both directions keep the same camera, owner, closed hands and contact points', { cases: frameChecks.length });
  await page.locator('[data-profile-mount]').selectOption('series02-biomech-rider');
  await page.locator('[data-profile-action]').selectOption('idle');
  if ((await state()).facing !== 1) await page.locator('button[data-profile-facing]').click();
  await page.locator('[data-profile-carry="stowed"]').click(); await ready(); await assertFullProfile();
  assert.deepEqual(await equipment('after'), await equipment('before'));
  assert.equal((await equipment('after')).length, 2);
  await capture('biomech-stowed-before-after');
  check('Carried weapons preserve their selected images and folded state on the projected trunk', { equipment: await equipment('after') });
  await page.locator('[data-profile-remove]').click(); await ready();
  assert.equal(await side('after').getAttribute('data-mounted-body-profile'), profile.id);
  assert.equal(await profileImages().count(), 4);
  for (const slot of ['chest', 'belt', 'shoulder-back', 'shoulder-front']) {
    assert.equal(await side('after').locator(`img[data-rig-slot="user-variant-${slot}"]`).count(), 0);
    assert.equal((await state()).appearance.userVariant.partOverrides[slot], null);
  }
  await capture('biomech-removed-equipment-before-after');
  const removed = (await state()).appearance;
  await page.reload(); await ready(); assert.deepEqual((await state()).appearance, removed);
  assert.equal(await profileImages().count(), 4);
  check('Removed chest, belt and shoulders stay removed after actual serializer reload');
  for (const mode of ['borrow', 'falmer']) {
    await page.locator('[data-profile-rider="biomech"]').click();
    await page.locator(`[data-profile-${mode}]`).click(); await ready();
    assert.equal(await side('after').getAttribute('data-mounted-body-profile'), 'original');
    assert.equal(await profileImages().count(), 0);
    const selected = (await state()).appearance;
    assert.ok(Object.values(selected.userVariant.partOverrides).some(id => typeof id === 'string'
      && (mode === 'borrow' ? id === 'series02-rhino-rider-chest' : id.includes('falmer'))));
    await capture(`biomech-${mode}-atomic-fallback`);
    await page.reload(); await ready(); assert.deepEqual((await state()).appearance, selected);
    assert.equal(await profileImages().count(), 0);
  }
  check('Borrowed critical armor and the Falmer mask retain the entire original view and exact saved selection');
  for (const owner of ['rhino', 'native']) {
    await page.locator(`[data-profile-rider="${owner}"]`).click(); await ready();
    assert.equal(await side('after').getAttribute('data-mounted-body-profile'), 'original');
    assert.equal(await profileImages().count(), 0);
  }
  check('Rhino and native bodies retain their existing original view');
  await page.locator('[data-profile-rider="biomech"]').click(); await ready();
  for (const seat of [0, .0299999, .0300001, .0599999, .0600001, .6199999, .6200001, .8, .9999999, 1]) {
    await page.locator('[data-profile-seat]').fill(String(seat)); await ready();
    const current = await state(); transitions.push({ seat, weight: current.weight, bones: current.bones });
    if (seat <= .62) {
      assert.equal(current.profileId, null); assert.equal(await profileImages().count(), 0);
      if (seat === 0) {
        const before = await side('before').screenshot();
        // Compare at the exact same screen position so raster subpixel rounding
        // across two CSS columns is not confused with an anatomy change.
        await page.locator('[data-profile-side="after"]').evaluate(node => { node.style.order = '-1'; });
        const after = await side('after').screenshot();
        await page.locator('[data-profile-side="after"]').evaluate(node => { node.style.order = ''; });
        writeFileSync(resolve(output, 'on-foot-original.png'), before);
        writeFileSync(resolve(output, 'on-foot-profile-enabled.png'), after);
        captures.push('on-foot-original.png', 'on-foot-profile-enabled.png');
        assert.equal(createHash('sha256').update(before).digest('hex'), createHash('sha256').update(after).digest('hex'), 'The original on-foot view remains pixel-exact');
      }
    }
    if (seat === .8) {
      const opacity = await side('after').locator('[data-mounted-body-layer^="series02-biomech-rider-torso:"]')
        .evaluateAll(images => images.map(image => Number(getComputedStyle(image).opacity)).sort());
      assert.equal(opacity.length, 2); assert.ok(opacity[0] > 0 && opacity[1] < 1);
      assert.ok(Math.abs(opacity[0] + opacity[1] - 1) < .00001);
      await capture('biomech-transition-080-before-after');
    }
  }
  for (const pair of [[transitions[1], transitions[2]], [transitions[3], transitions[4]], [transitions[5], transitions[6]], [transitions[8], transitions[9]]]) for (const bone of Object.keys(pair[0].bones))
    assert.ok(Math.hypot(pair[0].bones[bone].x - pair[1].bones[bone].x, pair[0].bones[bone].y - pair[1].bones[bone].y) < .001,
      `No projected root snap at ${pair[0].seat}/${pair[1].seat}/${bone}`);
  check('The on-foot image is pixel-identical; the real elbow extension and profile/root blend are continuous at every threshold');
  let reject = true;
  const brokenProfile = '**' + profile.layers.find(layer => layer.sourcePartId.endsWith('-torso')).src;
  const preserved = (await state()).appearance;
  await page.route(brokenProfile, route => reject ? route.abort('failed') : route.continue());
  await page.reload(); await side('after').locator('[data-mounted-retry]').waitFor();
  assert.equal(await side('before').getAttribute('data-mounted-status'), 'ready');
  assert.deepEqual((await state()).appearance, preserved);
  reject = false; await side('after').locator('[data-mounted-retry]').click(); await ready(); await assertFullProfile();
  await page.unroute(brokenProfile);
  check('A missing profile image holds the whole composition for retry and preserves the exact selected rider');

  // The actual cut renderer must add premultiplied samples within one isolated
  // part. Verify image pixels over three backdrops, not merely CSS properties.
  await page.goto(`http://127.0.0.1:${server.address().port}/?pixels=1`);
  assert.equal(await page.evaluate(() => CSS.supports('mix-blend-mode', 'plus-lighter')), true);
  const stage = page.locator('[data-profile-pixel-stage]');
  const pixelReady = async () => {
    const failed = await stage.locator('img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode().catch(() => {})));
      return images.filter(image => !image.naturalWidth).map(image => image.getAttribute('src'));
    });
    assert.deepEqual(failed, []);
  };
  const samples = {};
  let pixelSize;
  for (const weight of [0, 1, .5]) {
    await page.locator('[data-pixel-weight]').selectOption(String(weight)); await pixelReady();
    for (const [name, color] of [['dark', '#000000'], ['light', '#ffffff'], ['neighbor', '#b8368c']]) {
      await page.locator('[data-pixel-background]').selectOption(color);
      const bytes = await stage.screenshot();
      const nameOfFile = `alpha-${weight}-${name}.png`;
      writeFileSync(resolve(output, nameOfFile), bytes); captures.push(nameOfFile);
      const decoded = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      samples[`${weight}/${name}`] = decoded.data;
      pixelSize = { width: decoded.info.width, height: decoded.info.height };
    }
  }
  const groups = await stage.locator('[data-mounted-body-crossfade]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-mounted-body-crossfade'), isolation: getComputedStyle(node).isolation,
    z: getComputedStyle(node).zIndex,
    children: [...node.children].map(child => ({ blend: getComputedStyle(child).mixBlendMode,
      z: getComputedStyle(child.querySelector('[data-rig-placement]')).zIndex })),
  })));
  assert.deepEqual(groups.map(group => group.id).sort(), profile.layers.map(layer => layer.sourcePartId).sort());
  for (const group of groups) {
    assert.equal(group.isolation, 'isolate'); assert.equal(group.children.length, 2);
    for (const child of group.children) { assert.equal(child.blend, 'plus-lighter'); assert.equal(child.z, group.z); }
  }
  const sourceMask = new Uint8Array(pixelSize.width * pixelSize.height);
  for (let pixel = 0; pixel < samples['0/dark'].length; pixel += 3) {
    // The exported profile's solid interior reaches alpha 254 rather than 255.
    // Permit that authored one-byte transparency plus raster rounding, while
    // excluding the viewport border and any unpainted background.
    if ([0, 1].every(weight => Math.max(...[0, 1, 2].map(channel => samples[`${weight}/dark`][pixel + channel])) > 30
      && [0, 1, 2].every(channel => Math.abs(samples[`${weight}/light`][pixel + channel]
      - samples[`${weight}/dark`][pixel + channel]) <= 3))) sourceMask[pixel / 3] = 1;
  }
  // Keep the solid interior, away from antialiased crop boundaries. A different
  // compositing surface can sample an edge fractionally without changing the
  // opacity of the torso itself; that edge is not an opaque-pixel probe.
  const commonOpaque = [], interiorRadius = 2;
  for (let y = interiorRadius; y < pixelSize.height - interiorRadius; y++) for (let x = interiorRadius; x < pixelSize.width - interiorRadius; x++) {
    let interior = true;
    for (let dy = -interiorRadius; dy <= interiorRadius && interior; dy++) for (let dx = -interiorRadius; dx <= interiorRadius; dx++)
      if (!sourceMask[(y + dy) * pixelSize.width + x + dx]) { interior = false; break; }
    if (interior) commonOpaque.push((y * pixelSize.width + x) * 3);
  }
  assert.ok(commonOpaque.length > 500, 'The torso probe must include a substantial genuinely opaque overlap');
  let maximumBackdropLeak = 0, maximumColorError = 0, maximumAlphaResponseError = 0, maximumNeighborResponseError = 0;
  let maximumSourceBackdropResponse = 0, maximumExpectedBackdropResponse = 0;
  const neighborColor = [184, 54, 140];
  for (const pixel of commonOpaque) for (const channel of [0, 1, 2]) {
    const middle = samples['0.5/dark'][pixel + channel];
    const sourceResponse = [0, 1].map(weight => samples[`${weight}/light`][pixel + channel] - samples[`${weight}/dark`][pixel + channel]);
    const expectedResponse = (sourceResponse[0] + sourceResponse[1]) / 2;
    const actualResponse = samples['0.5/light'][pixel + channel] - middle;
    maximumSourceBackdropResponse = Math.max(maximumSourceBackdropResponse, ...sourceResponse);
    maximumExpectedBackdropResponse = Math.max(maximumExpectedBackdropResponse, expectedResponse);
    maximumBackdropLeak = Math.max(maximumBackdropLeak, actualResponse);
    maximumAlphaResponseError = Math.max(maximumAlphaResponseError, Math.abs(actualResponse - expectedResponse));
    maximumNeighborResponseError = Math.max(maximumNeighborResponseError,
      Math.abs(samples['0.5/neighbor'][pixel + channel] - middle - expectedResponse * neighborColor[channel] / 255));
    maximumColorError = Math.max(maximumColorError, Math.abs(middle
      - (samples['0/dark'][pixel + channel] + samples['1/dark'][pixel + channel]) / 2));
  }
  alphaCheck = { opaqueOverlapPixels: commonOpaque.length, sourceMaskPixels: sourceMask.reduce((sum, value) => sum + value, 0),
    interiorRadius, quantizationTolerance: 2, maximumSourceBackdropResponse, minimumSourceAlpha: 1 - maximumSourceBackdropResponse / 255,
    maximumExpectedBackdropResponse, maximumBackdropLeak, maximumAlphaResponseError, maximumNeighborResponseError, maximumColorError, groups };
  assert.ok(maximumAlphaResponseError <= 2, `The blended background response must match the authored source alphas: ${maximumAlphaResponseError}/255`);
  assert.ok(maximumNeighborResponseError <= 2, `Neighboring colors must contribute only through the authored source alpha: ${maximumNeighborResponseError}/255`);
  assert.ok(maximumColorError <= 2, `Premultiplied midpoint should equal the source-color midpoint: ${maximumColorError}/255`);

  // A controlled regression restores the previous source-over composition.
  // The same opaque mask must detect its background leak; otherwise this probe
  // would be satisfied by inspecting only transparent or empty pixels.
  const regression = {};
  for (const [name, color] of [['dark', '#000000'], ['light', '#ffffff']]) {
    await page.locator('[data-pixel-background]').selectOption(color);
    await stage.locator('[data-mounted-body-crossfade] > [data-mounted-body-layer]').evaluateAll(nodes =>
      nodes.forEach(node => { node.style.mixBlendMode = 'normal'; }));
    regression[name] = await sharp(await stage.screenshot()).removeAlpha().raw().toBuffer();
  }
  const detectedSourceOverPixels = commonOpaque.filter(pixel => [0, 1, 2].some(channel =>
    Math.abs(regression.light[pixel + channel] - regression.dark[pixel + channel]) >= 40)).length;
  assert.ok(detectedSourceOverPixels > 500, 'The pixel probe detects the original source-over transparency defect');
  alphaCheck.detectedSourceOverPixels = detectedSourceOverPixels;
  check('Isolated per-part crossfades retain opaque overlap and source colors on dark, light and neighboring-color backdrops', alphaCheck);
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  assert.deepEqual(hashes(), sourceHashes, 'All runtime, profile PNG and fixture sources must stay unchanged during browser QA');
} catch (error) { failure = error; }
finally {
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  writeFileSync(resolve(output, 'profile-report.json'), JSON.stringify({ status: failure ? 'FAIL' : 'PASS', error: failure?.stack,
    checks, frameChecks, captures, transitions, alphaCheck, sourceHashes, finalSourceHashes: hashes(), servedAssets: Object.fromEntries([...served].sort()),
    consoleErrors: errors, missingAssets: [...missing], artStatus: 'generated-unvalidated',
    limitation: 'Actual DOM, frame and compatibility verification; screenshots still require visual review and do not certify reference fidelity 1:1.' }, null, 2) + '\n');
}
if (failure) throw failure;
console.log(JSON.stringify({ status: 'PASS', controls: checks.length, authoredFrameCases: frameChecks.length, captures: captures.length }));
