/** Real browser verification: generated frames, shared rider renderer and existing V156 gameplay/save. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'production/mount-animations-20261206/browser');
mkdirSync(output, { recursive: true });
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterMountAnimations.json'), 'utf8'));
assert.equal(catalogue.mounts.length, 2, 'Both complete animation packs must be exported before browser QA');
const buildResult = await build({ absWorkingDir: root, entryPoints: ['tests/browser/mounted-hunter-animations.fixture.tsx'],
  bundle: true, write: false, jsx: 'automatic', platform: 'browser', target: 'es2022',
  outfile: '/tmp/yautja-mounted-review/fixture.js', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const js = buildResult.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = buildResult.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = resolve(root, 'public');
const missing = new Set(), errors = [], checks = [];
const server = createServer((request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:20px;background:#0a1410;color:#e2f3e7;font:16px Arial}*{box-sizing:border-box}button{font:inherit;padding:.5rem}a{color:#c7eab9}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return;
  }
  if (pathname === '/fixture.js' || pathname === '/fixture.css') {
    response.writeHead(200, { 'Content-Type': pathname.endsWith('.js') ? 'text/javascript' : 'text/css' });
    response.end(pathname.endsWith('.js') ? js : css); return;
  }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, '.' + decodeURIComponent(pathname));
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
    response.writeHead(200, { 'Content-Type': { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[extname(path)] ?? 'application/octet-stream' });
    response.end(readFileSync(path)); return;
  }
  missing.add(pathname); response.writeHead(404); response.end();
});
let browser;
const check = (name, details = {}) => { checks.push({ name, status: 'PASS', ...details }); console.log(name, JSON.stringify(details)); };
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(`${url}?reset=1`);
  await page.bringToFront();
  await page.locator('[data-mounted-status="ready"]').waitFor();
  await page.locator('[data-mounted-pause]').click();
  await page.clock.install();
  const preview = () => page.locator('[data-mounted-preview]').first();
  const state = async () => JSON.parse(await page.locator('[data-mounted-review-state]').textContent());
  const waitImages = async () => {
    await page.locator('[data-mounted-status="ready"]').waitFor();
    return page.locator('[data-mounted-preview] img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode().catch(() => {})));
      return images.filter(image => !image.naturalWidth).map(image => image.getAttribute('src'));
    });
  };
  for (const mount of catalogue.mounts) {
    await page.locator(`[data-qa-rider="${mount.id.includes('biomech') ? 'biomech' : 'rhino'}"]`).click();
    await page.locator('[data-mounted-select]').selectOption(mount.id);
    await waitImages();
    const sourceFrame = await preview().getAttribute('data-mounted-frame');
    await page.locator('[data-mounted-next-frame]').click();
    assert.notEqual(await preview().getAttribute('data-mounted-frame'), sourceFrame, 'manual step must move to a new authored frame');
    check('One manual step advances an authored image', { mount: mount.id });
    for (const body of (process.env.MOUNT_QA_BODIES ?? 'classic,elder,super,feral,huntress,young,selected').split(',')) {
      await page.locator('[data-mounted-body]').selectOption(body);
      assert.deepEqual(await waitImages(), [], `missing actual rider images for ${mount.id}/${body}`);
      for (const facing of [1, -1]) {
        if (Number(await preview().getAttribute('data-mounted-facing')) !== facing) await page.locator('[data-mounted-direction]').click();
        const error = Number(await preview().getAttribute('data-mounted-contact-error'));
        assert.ok(error < .05, `${mount.id}/${body}/${facing}: fitting error ${error}`);
        await preview().screenshot({ path: resolve(output, `${mount.id}-${body}-${facing === 1 ? 'right' : 'left'}.png`) });
        check('Body, modular equipment and all seated contacts render', { mount: mount.id, body, facing, contactError: error });
      }
    }
    await page.locator('[data-mounted-body]').selectOption('selected');
    for (const clip of ['walk', 'run']) {
      await page.locator(`[data-mounted-action-control="${clip}"]`).click();
      const first = await preview().getAttribute('data-mounted-frame');
      await page.locator('[data-mounted-pause]').click();
      await page.clock.runFor(360);
      await page.locator('[data-mounted-pause]').click();
      assert.notEqual(await preview().getAttribute('data-mounted-frame'), first);
      await preview().screenshot({ path: resolve(output, `${mount.id}-${clip}.png`) });
      check('Real raster cycle advances while playing', { mount: mount.id, clip });
    }
    const heldFrame = await preview().getAttribute('data-mounted-frame');
    const heldSeat = await preview().getAttribute('data-mounted-seat');
    await page.clock.runFor(600);
    assert.equal(await preview().getAttribute('data-mounted-frame'), heldFrame);
    assert.equal(await preview().getAttribute('data-mounted-seat'), heldSeat);
    await page.locator('[data-mounted-action-control="dismount"]').click();
    await page.locator('[data-mounted-pause]').click();
    await page.clock.runFor(1300);
    await page.locator('[data-mounted-pause]').click();
    assert.equal(Number(await preview().getAttribute('data-mounted-seat')), 0);
    await preview().screenshot({ path: resolve(output, `${mount.id}-dismounted.png`) });
    await page.locator('[data-mounted-action-control="mount"]').click();
    await page.locator('[data-mounted-pause]').click();
    await page.clock.runFor(1300);
    await page.locator('[data-mounted-pause]').click();
    assert.equal(Number(await preview().getAttribute('data-mounted-seat')), 1);
    check('Pause holds pose; mount and dismount reach their endpoints', { mount: mount.id });
  }
  await page.locator('[data-qa-remove-mask]').click();
  assert.equal(await page.locator('[data-rig-slot="user-variant-mask"]').count(), 0);
  assert.equal((await state()).appearance.userVariant.partOverrides.mask, null);
  await page.reload();
  await waitImages();
  assert.equal((await state()).appearance.userVariant.partOverrides.mask, null);
  assert.equal(await page.locator('[data-rig-slot="user-variant-mask"]').count(), 0);
  check('Removed equipment survives real save reload and remains removed in mounted rendering');

  await page.locator('[data-qa-view="ride"]').click();
  await page.locator('[data-animal-appearance-editor] summary').click();
  await page.locator('[data-mount-riding-visual]').selectOption('series02-rhino-rider');
  await page.getByRole('button', { name: 'Enregistrer l’apparence', exact: true }).click();
  assert.equal((await state()).mount.appearance.ridingVisual, 'series02-rhino-rider');
  await page.reload();
  await page.locator('[data-qa-view="ride"]').click();
  assert.equal((await state()).mount.appearance.ridingVisual, 'series02-rhino-rider');
  assert.equal((await state()).mount.id, 'kha_rha');
  await page.locator('[data-mount-ride-start="ready"]').click();
  await page.locator('[data-mounted-live-actor] [data-mounted-status="ready"]').waitFor();
  await page.getByRole('button', { name: 'Reprendre la chevauchée', exact: true }).click();
  await page.keyboard.down('ArrowUp');
  await page.clock.runFor(1600);
  const yard = page.locator('[data-mount-ride-yard]');
  assert.ok(Number(await yard.getAttribute('data-speed')) > 15);
  assert.equal(await preview().getAttribute('data-mounted-action'), 'walk');
  await page.keyboard.down('ShiftLeft');
  await page.clock.runFor(1200);
  assert.equal(await preview().getAttribute('data-mounted-action'), 'run');
  await page.keyboard.up('ShiftLeft');
  await page.keyboard.up('ArrowUp');
  await page.getByRole('button', { name: 'Pause et enregistrer', exact: true }).click();
  const tick = await yard.getAttribute('data-tick');
  const frame = await preview().getAttribute('data-mounted-frame');
  await page.clock.runFor(650);
  assert.equal(await yard.getAttribute('data-tick'), tick);
  assert.equal(await preview().getAttribute('data-mounted-frame'), frame);
  assert.equal((await state()).rides.active.course.tick, Number(tick));
  await page.locator('[data-mounted-live-review] summary').click();
  await page.screenshot({ path: resolve(output, 'live-v156-ride.png'), fullPage: true });
  check('Chosen visual persists and actual riding speed, sprint and pause drive animation', { canonicalMountId: (await state()).mount.id, tick: Number(tick) });
  await page.getByRole('button', { name: 'Descendre et ramener en main', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  assert.equal((await state()).rides.active, null);
  assert.equal((await state()).mount.appearance.ridingVisual, 'series02-rhino-rider');
  assert.ok((await state()).mount.fatigue > 0);
  check('Existing dismount transaction retains fatigue and visual selection');
  await page.locator('[data-qa-native-rider]').click();
  await page.locator('[data-qa-view="editor"]').click();
  await page.getByRole('button', { name: 'Animations montées', exact: true }).click();
  await waitImages();
  assert.equal(await preview().getAttribute('data-mounted-rider'), 'feral');
  assert.equal((await state()).appearance.userVariant, undefined);
  check('Collection animation view keeps the actual native body when no user variant is selected');
  await page.locator('[data-qa-view="workbench"]').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.runFor(100);
  assert.equal(await page.locator('[data-mounted-pause]').isDisabled(), true);
  const reducedFrame = await preview().getAttribute('data-mounted-frame');
  await page.clock.runFor(1000);
  assert.equal(await preview().getAttribute('data-mounted-frame'), reducedFrame);
  await page.locator('[data-mounted-next-frame]').click();
  assert.notEqual(await preview().getAttribute('data-mounted-frame'), reducedFrame);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({ path: resolve(output, 'mobile-reduced-motion.png'), fullPage: true });
  check('Reduced motion holds poses and permits explicit frame inspection on mobile');
  assert.deepEqual(errors, []);
  assert.deepEqual([...missing], []);
  if (process.env.MOUNT_QA_RECORD_GIF === '1') {
    await page.setViewportSize({ width: 960, height: 1100 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('[data-mounted-pause]').click();
    for (const mount of catalogue.mounts) {
      await page.locator(`[data-qa-rider="${mount.id.includes('biomech') ? 'biomech' : 'rhino'}"]`).click();
      await page.locator('[data-mounted-select]').selectOption(mount.id);
      await page.locator('[data-mounted-body]').selectOption('selected');
      if (Number(await preview().getAttribute('data-mounted-facing')) !== 1) await page.locator('[data-mounted-direction]').click();
      await page.locator('[data-mounted-action-control="walk"]').click();
      await waitImages();
      const walk = mount.clips.find(clip => clip.id === 'walk');
      const frames = resolve(output, 'rendered-frames', mount.id);
      mkdirSync(frames, { recursive: true });
      for (let index = 0; index < walk.frames.length; index++) {
        await preview().screenshot({ path: resolve(frames, `frame-${String(index + 1).padStart(2, '0')}.png`), animations: 'disabled' });
        await page.locator('[data-mounted-next-frame]').click();
      }
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(walk.fps), '-i', resolve(frames, 'frame-%02d.png'),
        '-filter_complex', 'scale=560:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a',
        '-loop', '0', resolve(output, `${mount.id}-mounted-walk.gif`)], { maxBuffer: 2 * 1024 * 1024 });
      check('Captured loop shows the production mount, rider and selected equipment', { mount: mount.id, frames: walk.frames.length });
    }
  }
  writeFileSync(resolve(output, 'report.json'), JSON.stringify({ status: 'PASS', checks, errors, missing: [...missing],
    limitation: 'Behavior and contact geometry verified. Artistic 1:1 fidelity still requires human review.' }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: checks.length, output }));
} catch (error) {
  writeFileSync(resolve(output, 'report.json'), JSON.stringify({ status: 'FAIL', error: String(error), checks, errors, missing: [...missing] }, null, 2) + '\n');
  throw error;
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
