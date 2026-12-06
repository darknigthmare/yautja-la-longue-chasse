/** Real browser verification: generated frames, shared rider renderer and existing V156 gameplay/save. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, extname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, process.env.MOUNT_QA_OUTPUT ?? process.env.MOUNT_QA_REPORT_DIR ?? 'production/mounted-refinement-20261206/pose/browser');
mkdirSync(output, { recursive: true });
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterMountAnimations.json'), 'utf8'));
const gripCatalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/mountedHunterGripHands.json'), 'utf8'));
const profileCatalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/mountedHunterBodyProfiles.json'), 'utf8'));
assert.equal(catalogue.mounts.length, 2, 'Both complete animation packs must be exported before browser QA');
assert.equal(gripCatalogue.hands.length, 16, 'Each original body and associated rider needs its own painted grip pair');
const buildResult = await build({ absWorkingDir: root, entryPoints: ['tests/browser/mounted-hunter-animations.fixture.tsx'],
  bundle: true, write: false, jsx: 'automatic', platform: 'browser', target: 'es2022',
  outfile: '/tmp/yautja-mounted-review/fixture.js', logLevel: 'silent', external: ['/game/*', '/assets/*'] });
const js = buildResult.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = buildResult.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = resolve(root, 'public');
const missing = new Set(), errors = [], checks = [];
const gitAssets = new Map();
const sourceFiles = [
  'app/game/MountedHunterPreview.tsx', 'app/game/HunterRigPreview.tsx', 'app/game/hunterMountedCarry.ts',
  'app/game/hunterMountedPose.ts', 'app/game/mountedGripHands.ts', 'app/game/userHunterMountAnimations.ts',
  'app/game/data/userHunterMountAnimations.json', 'app/game/data/mountedHunterGripHands.json',
  'app/game/mountedBodyProfiles.ts', 'app/game/data/mountedHunterBodyProfiles.json',
  'app/game/hunterNativeAccessories.ts', 'app/game/hunterNativeAccessoryData.json',
  'app/game/MountRidingYardV156.tsx', 'app/game/UserMountedAnimationWorkbench.tsx',
  'tests/browser/mounted-hunter-animations.fixture.tsx', 'scripts/qa-mounted-hunter-animations.mjs',
  ...profileCatalogue.profiles.flatMap(profile => profile.layers.map(layer => 'public' + layer.src)),
].filter(path => existsSync(resolve(root, path)));
const hashSources = () => Object.fromEntries(sourceFiles.map(path => [path, createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex')]));
const sourceHashes = hashSources();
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
  let bytes = path.startsWith(publicRoot + sep) && existsSync(path) ? readFileSync(path) : null;
  if (!bytes && path.startsWith(publicRoot + sep)) {
    // Sparse checkout: serve only immutable blobs from this repository's tested base.
    // Current working-tree files above always win; no substitutions from another branch.
    if (gitAssets.has(pathname)) bytes = gitAssets.get(pathname);
    else try {
      bytes = execFileSync('git', ['show', `HEAD:public/${relative(publicRoot, path)}`], {
        cwd: root, maxBuffer: 24 * 1024 * 1024, timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'],
        env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' },
      });
      gitAssets.set(pathname, bytes);
    } catch { /* A genuinely absent asset remains a failed request below. */ }
  }
  if (bytes) {
    response.writeHead(200, { 'Content-Type': { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[extname(path)] ?? 'application/octet-stream' });
    response.end(bytes); return;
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
  await page.locator('[data-qa-carry="stick-disc"]').click();
  const preview = () => page.locator('[data-mounted-preview]').first();
  const state = async () => JSON.parse(await page.locator('[data-mounted-review-state]').textContent());
  const waitImages = async () => {
    await page.locator('[data-mounted-status="ready"]').waitFor();
    return page.locator('[data-mounted-preview] img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode().catch(() => {})));
      return images.filter(image => !image.naturalWidth).map(image => image.getAttribute('src'));
    });
  };
  const carried = () => preview().locator('img[data-rig-slot^="weapon-mounted-carry-"]');
  const paintedGrips = () => preview().locator('img[src^="/assets/mounted-grip-hands/"]');
  const gripSources = () => paintedGrips().evaluateAll(images => images.map(image => image.getAttribute('src')).sort());
  const carryAssets = () => carried().evaluateAll(images => images.map(image => ({
    equipment: image.closest('[data-mounted-carry]').getAttribute('data-equipment-id'),
    asset: image.closest('[data-mounted-carry]').getAttribute('data-asset-id'),
    state: image.closest('[data-mounted-carry]').getAttribute('data-carry-state'),
    src: image.getAttribute('src'),
  })));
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
        assert.equal(await carried().count(), 2, 'each equipped hand weapon is rendered once across both depth passes');
        const owner = body === 'selected' ? mount.id : body;
        assert.deepEqual(await gripSources(), gripCatalogue.hands.filter(hand => hand.ownerId === owner).map(hand => hand.src).sort(),
          'exactly the selected owner’s two closed hands must replace its open sprites');
        await preview().screenshot({ path: resolve(output, `${mount.id}-${body}-${facing === 1 ? 'right' : 'left'}.png`) });
        check('Body, modular equipment and painted grip contacts render', { mount: mount.id, body, facing, contactError: error, gripOwner: owner });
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
    for (const clip of mount.clips.filter(item => !item.loop)) {
      await page.locator(`[data-mounted-action-control="${clip.id}"]`).click();
      const seen = new Set();
      for (let index = 0; index < clip.frames.length; index++) {
        assert.equal(await preview().getAttribute('data-mounted-action'), clip.id);
        assert.equal(await preview().getAttribute('data-mounted-frame-index'), String(index));
        seen.add(await preview().getAttribute('data-mounted-frame'));
        assert.deepEqual(await waitImages(), []);
        assert.ok(Number(await preview().getAttribute('data-mounted-contact-error')) < .05);
        if (index === 2) await preview().screenshot({ path: resolve(output, `${mount.id}-${clip.id}-peak.png`) });
        await page.locator('[data-mounted-next-frame]').click();
      }
      const held = await preview().getAttribute('data-mounted-frame');
      await page.locator('[data-mounted-next-frame]').click();
      assert.equal(await preview().getAttribute('data-mounted-frame'), held, 'a one-shot must hold its final authored image');
      await preview().screenshot({ path: resolve(output, `${mount.id}-${clip.id}-last.png`) });
      await page.locator(`[data-mounted-action-control="${clip.id}"]`).click();
      assert.equal(await preview().getAttribute('data-mounted-frame-index'), '0', 'retrigger begins at the first pose');
      await page.locator('[data-mounted-pause]').click();
      await page.clock.runFor(800);
      await page.locator('[data-mounted-pause]').click();
      assert.equal(await preview().getAttribute('data-mounted-action'), 'run', 'one-shot returns to the queued gait');
      check('Every one-shot frame is inspectable, holds at its end and restarts from its trigger',
        { mount: mount.id, clip: clip.id, distinctFrames: seen.size });
    }
    if (mount.id === catalogue.mounts[0].id) {
      assert.equal(await preview().getAttribute('data-mounted-action'), 'run');
      const other = catalogue.mounts.find(item => item.id !== mount.id);
      await page.locator('[data-mounted-select]').selectOption(other.id);
      await waitImages();
      assert.equal(await preview().getAttribute('data-mounted-action'), 'idle');
      await page.locator('[data-mounted-action-control="attack"]').click();
      await page.locator('[data-mounted-pause]').click();
      await page.clock.runFor(800);
      await page.locator('[data-mounted-pause]').click();
      assert.equal(await preview().getAttribute('data-mounted-action'), 'idle', 'another mount cannot inherit the previous queued run');
      await page.locator('[data-mounted-select]').selectOption(mount.id);
      await waitImages();
      check('Switching mounts clears a queued run before an attack returns to idle');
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
  // Inspect the specific occlusions reported during the artistic review with a
  // real shoulder cannon equipped, including the rhino's formerly floating knee.
  await page.locator('[data-qa-carry="none"]').click();
  for (const [id, action] of [['series02-rhino-rider', 'attack'], ['series02-biomech-rider', 'hurt']]) {
    await page.locator(`[data-qa-rider="${id.includes('biomech') ? 'biomech' : 'rhino'}"]`).click();
    await page.locator('[data-mounted-select]').selectOption(id);
    await page.locator(`[data-mounted-action-control="${action}"]`).click();
    await page.locator('[data-mounted-next-frame]').click();
    await page.locator('[data-mounted-next-frame]').click();
    await waitImages();
    await preview().screenshot({ path: resolve(output, `${id}-${action}-clearance.png`) });
    check('Captured corrected far knee and raised cannon at the actual action peak', { mount: id, action });
  }
  await page.locator('[data-qa-rider="rhino"]').click();
  await page.locator('[data-mounted-select]').selectOption('series02-rhino-rider');
  await page.locator('[data-qa-grip="remove-gloves"]').click();
  await waitImages();
  assert.equal(await paintedGrips().count(), 0);
  assert.equal(await preview().locator('img[data-rig-slot="user-variant-hand-back"]').count(), 1);
  assert.equal((await state()).appearance.userVariant.partOverrides['glove-back'], null);
  await page.locator('[data-qa-grip="borrow-hands"]').click();
  await waitImages();
  assert.deepEqual(await gripSources(), gripCatalogue.hands.filter(hand => hand.ownerId === 'series02-biomech-rider').map(hand => hand.src).sort());
  assert.ok(Number(await preview().getAttribute('data-mounted-contact-error')) < .05);
  const savedHands = (await state()).appearance.userVariant;
  await page.reload();
  await waitImages();
  assert.deepEqual((await state()).appearance.userVariant, savedHands);
  assert.deepEqual(await gripSources(), gripCatalogue.hands.filter(hand => hand.ownerId === 'series02-biomech-rider').map(hand => hand.src).sort());
  check('Glove removal and borrowed hand ownership survive a real save reload without restoring hidden equipment');
  await page.locator('[data-mounted-pause]').click();
  await page.locator('[data-qa-rider="rhino"]').click();
  await waitImages();
  let rejectGrip = true;
  const unavailableGrip = '**' + gripCatalogue.hands.find(hand => hand.ownerId === 'series02-rhino-rider').src;
  await page.route(unavailableGrip, route => rejectGrip ? route.abort('failed') : route.continue());
  await page.reload();
  await page.locator('[data-mounted-status="error"]').waitFor();
  assert.equal((await state()).appearance.userVariant.variantId, 'series02-rhino-rider');
  rejectGrip = false;
  await page.locator('[data-mounted-retry]').click();
  await waitImages();
  assert.equal(await paintedGrips().count(), 2);
  await page.unroute(unavailableGrip);
  check('A missing hand asset displays a retry and restores the same equipped rider after recovery');
  await page.locator('[data-mounted-pause]').click();
  for (const mount of catalogue.mounts) {
    await page.locator('[data-mounted-select]').selectOption(mount.id);
    await page.locator(`[data-qa-rider="${mount.id.includes('biomech') ? 'biomech' : 'rhino'}"]`).click();
    for (const kit of ['stick-disc', 'feral-disc', 'bow-whip', 'rifles']) {
      await page.locator(`[data-qa-carry="${kit}"]`).click();
      assert.deepEqual(await waitImages(), []);
      const assets = await carryAssets();
      assert.equal(assets.length, 2);
      assert.equal(new Set(assets.map(asset => asset.equipment)).size, 2);
      if (kit === 'stick-disc') assert.ok(assets.some(asset => asset.asset === 'city-combistick-collapsed' && asset.state === 'folded'));
      if (kit === 'feral-disc') assert.ok(assets.some(asset => asset.asset === 'feral-combistick-collapsed' && asset.state === 'folded'));
      if (kit === 'bow-whip') assert.ok(assets.some(asset => asset.asset === 'dek-razor-grass-whip-coiled-neca' && asset.state === 'coiled'));
      assert.ok(Number(await preview().getAttribute('data-mounted-contact-error')) < .05);
      await preview().screenshot({ path: resolve(output, `${mount.id}-carry-${kit}.png`) });
      check('Actual selected weapons remain stowed with hands on saddle contacts', { mount: mount.id, kit, assets });
    }
  }
  await page.locator('[data-qa-carry="feral-disc"]').click();
  await waitImages();
  const persistedCarry = await carryAssets();
  await page.reload();
  await waitImages();
  assert.deepEqual(await carryAssets(), persistedCarry);
  check('Stowed model identity survives a real save reload');
  await page.locator('[data-mounted-pause]').click();
  await page.locator('[data-qa-carry="none"]').click();
  await waitImages();
  assert.equal(await carried().count(), 0);
  await page.locator('[data-qa-carry="stick-disc"]').click();
  await waitImages();
  assert.equal(await carried().count(), 2);
  check('Removing hand weapons removes their carry layers and re-equipping restores only the selected pair');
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
  const yard = page.locator('[data-mount-ride-yard]');
  assert.equal(await yard.getAttribute('data-rider-phase'), 'grounded');
  const startTick = await yard.getAttribute('data-tick');
  const startFatigue = await yard.getAttribute('data-fatigue');
  await page.getByRole('button', { name: 'Reprendre la chevauchée', exact: true }).click();
  await page.keyboard.down('ArrowUp');
  await page.clock.runFor(400);
  await page.keyboard.up('ArrowUp');
  assert.equal(await yard.getAttribute('data-rider-phase'), 'mounting');
  const middleSeat = Number(await yard.getAttribute('data-rider-seat'));
  assert.ok(middleSeat > 0 && middleSeat < 1, `expected in-progress mount, got ${middleSeat}`);
  assert.equal(await yard.getAttribute('data-tick'), startTick);
  assert.equal(await yard.getAttribute('data-fatigue'), startFatigue);
  await page.getByRole('button', { name: 'Pause et enregistrer', exact: true }).click();
  const pausedMountSeat = Number(await yard.getAttribute('data-rider-seat'));
  await page.clock.runFor(500);
  assert.equal(Number(await yard.getAttribute('data-rider-seat')), pausedMountSeat);
  await page.locator('[data-mounted-live-review] summary').click();
  await page.locator('[data-mounted-live-review] [data-mounted-status="ready"]').waitFor();
  await page.screenshot({ path: resolve(output, 'live-v156-mounting-paused.png'), fullPage: true });
  await page.getByRole('button', { name: 'Reprendre la chevauchée', exact: true }).click();
  await page.clock.runFor(850);
  assert.equal(await yard.getAttribute('data-rider-phase'), 'seated');
  assert.equal(Number(await yard.getAttribute('data-speed')), 0, 'held input during mounting cannot leak into riding');
  check('Live mounting reaches the saddle, ignores movement and freezes ticks/fatigue while paused');
  await page.keyboard.down('ArrowUp');
  await page.clock.runFor(1600);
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
  await page.screenshot({ path: resolve(output, 'live-v156-ride.png'), fullPage: true });
  check('Chosen visual persists and actual riding speed, sprint and pause drive animation', { canonicalMountId: (await state()).mount.id, tick: Number(tick) });
  await page.getByRole('button', { name: 'Descendre et ramener en main', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await page.clock.runFor(350);
  assert.equal(await yard.getAttribute('data-rider-phase'), 'dismounting');
  const exitSeat = await yard.getAttribute('data-rider-seat');
  assert.ok(Number(exitSeat) > 0 && Number(exitSeat) < 1);
  assert.equal(await yard.getAttribute('data-tick'), tick);
  assert.equal((await state()).commandLog.filter(command => command.type === 'dismount').length, 0);
  await page.locator('[data-qa-suspend]').click();
  await page.clock.runFor(40);
  const suspendedSeat = await yard.getAttribute('data-rider-seat');
  await page.clock.runFor(500);
  assert.equal(await yard.getAttribute('data-rider-seat'), suspendedSeat);
  await page.locator('[data-qa-suspend]').click();
  await page.getByRole('button', { name: 'Rester en selle', exact: true }).click();
  assert.equal(await yard.getAttribute('data-rider-phase'), 'seated');
  assert.equal((await state()).commandLog.filter(command => command.type === 'dismount').length, 0);
  check('Suspended dismount freezes pose and can be cancelled without sending a transaction');
  await page.locator('[data-qa-reject-finish]').click();
  await page.getByRole('button', { name: 'Descendre et ramener en main', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await page.clock.runFor(1250);
  assert.ok((await state()).rides.active);
  assert.equal(await yard.getAttribute('data-rider-phase'), 'seated');
  assert.equal((await state()).commandLog.filter(command => command.type === 'dismount').length, 1);
  assert.match(await page.locator('[data-qa-message]').textContent(), /refusée/);
  await page.clock.runFor(600);
  assert.equal((await state()).commandLog.filter(command => command.type === 'dismount').length, 1, 'rejected finish cannot be repeated by animation frames');
  check('Rejected final save keeps the ride and permits retry without repeated transactions');
  await page.getByRole('button', { name: 'Descendre et ramener en main', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await page.clock.runFor(450);
  await page.screenshot({ path: resolve(output, 'live-v156-dismounting.png'), fullPage: true });
  await page.clock.runFor(800);
  assert.equal((await state()).rides.active, null);
  assert.equal((await state()).commandLog.filter(command => command.type === 'dismount' && command.accepted).length, 1);
  assert.equal((await state()).mount.appearance.ridingVisual, 'series02-rhino-rider');
  assert.ok((await state()).mount.fatigue > 0);
  check('Existing dismount transaction retains fatigue and visual selection');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-mount-ride-start="ready"]').click();
  await page.locator('[data-mounted-live-actor] [data-mounted-status="ready"]').waitFor();
  await page.getByRole('button', { name: 'Reprendre la chevauchée', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-mount-ride-yard]').getAttribute('data-rider-phase') === 'seated');
  assert.equal(Number(await yard.getAttribute('data-rider-seat')), 1);
  await page.getByRole('button', { name: 'Mettre pied à terre au sas', exact: true }).click();
  assert.equal((await state()).rides.active, null);
  assert.equal((await state()).commandLog.filter(command => command.type === 'return' && command.accepted).length, 1);
  check('Reduced-motion live mounting and depot return complete without animation locks or duplicate writes');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-qa-native-rider]').click();
  await page.locator('[data-qa-view="editor"]').click();
  await page.getByRole('button', { name: 'Animations montées', exact: true }).click();
  await waitImages();
  assert.equal(await preview().getAttribute('data-mounted-rider'), 'feral');
  assert.equal((await state()).appearance.userVariant, undefined);
  check('Collection animation view keeps the actual native body when no user variant is selected');
  await page.locator('[data-qa-view="workbench"]').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('[data-mounted-pause]').disabled);
  assert.equal(await page.locator('[data-mounted-pause]').isDisabled(), true);
  const reducedFrame = await preview().getAttribute('data-mounted-frame');
  await page.clock.runFor(1000);
  assert.equal(await preview().getAttribute('data-mounted-frame'), reducedFrame);
  await page.locator('[data-mounted-next-frame]').click();
  assert.notEqual(await preview().getAttribute('data-mounted-frame'), reducedFrame);
  await page.locator('[data-mounted-action-control="dismount"]').click();
  assert.equal(Number(await preview().getAttribute('data-mounted-seat')), 0);
  assert.equal(await page.locator('[data-mounted-action-control="mount"]').isEnabled(), true);
  await page.locator('[data-mounted-action-control="mount"]').click();
  assert.equal(Number(await preview().getAttribute('data-mounted-seat')), 1);
  assert.equal(await page.locator('[data-mounted-action-control="dismount"]').isEnabled(), true);
  check('Reduced-motion dismount and remount complete instantly without disabling the next action');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => !document.querySelector('[data-mounted-pause]').disabled);
  await page.locator('[data-mounted-action-control="dismount"]').click();
  if (await page.locator('[data-mounted-pause]').textContent() === 'Reprendre') await page.locator('[data-mounted-pause]').click();
  await page.clock.runFor(350);
  assert.ok(Number(await preview().getAttribute('data-mounted-seat')) < 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => Number(document.querySelector('[data-mounted-preview]').getAttribute('data-mounted-seat')) === 0);
  assert.equal(Number(await preview().getAttribute('data-mounted-seat')), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => !document.querySelector('[data-mounted-pause]').disabled);
  await page.clock.runFor(60);
  assert.equal(Number(await preview().getAttribute('data-mounted-seat')), 0);
  assert.equal(await page.locator('[data-mounted-action-control="mount"]').isEnabled(), true);
  check('Enabling reduced motion during a transition finishes it and cannot restore an intermediate pose');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('[data-mounted-pause]').disabled);
  await page.locator('[data-mounted-action-control="mount"]').click();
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
      for (const clip of mount.clips.filter(item => (process.env.MOUNT_QA_GIF_CLIPS ?? 'walk').split(',').includes(item.id))) {
        await page.locator(`[data-mounted-action-control="${clip.id}"]`).click();
        await waitImages();
        // Gaits preserve elapsed time when selected. Start each evidence strip
        // on its true authored frame 0, not on an arbitrary rotation of the cycle.
        for (let step = 0; step < clip.frames.length && Number(await preview().getAttribute('data-mounted-frame-index')) !== 0; step++)
          await page.locator('[data-mounted-next-frame]').click();
        const frames = resolve(output, 'rendered-frames', mount.id, clip.id);
        mkdirSync(frames, { recursive: true });
        for (let index = 0; index < clip.frames.length; index++) {
          assert.equal(await preview().getAttribute('data-mounted-frame-index'), String(index));
          await preview().screenshot({ path: resolve(frames, `frame-${String(index + 1).padStart(2, '0')}.png`), animations: 'disabled' });
          await page.locator('[data-mounted-next-frame]').click();
        }
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(clip.fps), '-i', resolve(frames, 'frame-%02d.png'),
          '-filter_complex', 'scale=560:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a',
          '-loop', '0', resolve(output, `${mount.id}-mounted-${clip.id}.gif`)], { maxBuffer: 2 * 1024 * 1024 });
        check('Captured sequence shows the production mount, rider and selected equipment', { mount: mount.id, clip: clip.id,
          sourceLoop: clip.loop, reviewGifLoops: true, frames: clip.frames.length });
      }
      if (process.env.MOUNT_QA_GIF_TRANSITIONS === '1' && mount.id === 'series02-biomech-rider') {
        await page.locator('[data-mounted-action-control="idle"]').click();
        // install() alone still runs with wall time. Freeze between expensive
        // screenshots so each recorded 50 ms interval is a real clock interval.
        await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100);
        const frames = resolve(output, 'rendered-frames', mount.id, 'mount-dismount');
        mkdirSync(frames, { recursive: true });
        const transitionStates = [];
        let frameIndex = 0;
        for (const action of ['dismount', 'mount']) {
          await page.locator(`[data-mounted-action-control="${action}"]`).click();
          await page.locator('[data-mounted-pause]').click();
          const startedAt = await page.evaluate(() => performance.now());
          for (let index = 0; index < 27; index++) {
            if (index) await page.clock.runFor(50);
            await waitImages();
            const capturedAt = await page.evaluate(() => performance.now());
            assert.equal(capturedAt - startedAt, index * 50, 'A screenshot must not consume unrecorded simulation time');
            transitionStates.push({ action, elapsedMs: capturedAt - startedAt, seat: Number(await preview().getAttribute('data-mounted-seat')),
              profile: Number(await preview().getAttribute('data-mounted-body-profile-amount')) });
            await preview().screenshot({ path: resolve(frames, `frame-${String(++frameIndex).padStart(2, '0')}.png`), animations: 'disabled' });
            assert.equal(await page.evaluate(() => performance.now()), capturedAt, 'Rendering pixels leaves the controlled clock fixed');
          }
          await page.locator('[data-mounted-pause]').click();
          assert.equal(Number(await preview().getAttribute('data-mounted-seat')), action === 'dismount' ? 0 : 1);
          const seats = transitionStates.filter(state => state.action === action).map(state => state.seat);
          assert.ok(new Set(seats).size >= 18, 'The recording must show the intermediate installation poses');
          for (let index = 1; index < seats.length; index++) {
            const delta = seats[index] - seats[index - 1];
            assert.ok(Math.abs(delta) <= .1 && (action === 'dismount' ? delta <= 0 : delta >= 0), 'Every recorded step advances the expected continuous direction');
          }
        }
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '20', '-i', resolve(frames, 'frame-%02d.png'),
          '-filter_complex', 'scale=560:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a',
          '-loop', '0', resolve(output, `${mount.id}-mounted-mount-dismount.gif`)], { maxBuffer: 2 * 1024 * 1024 });
        check('Recorded actual workbench descent and installation with continuous elbow approach and profile blend',
          { mount: mount.id, source: 'production clock and buttons', frames: frameIndex, framesPerSecond: 20, transitionStates });
      }
    }
  }
  const finalSourceHashes = hashSources();
  assert.deepEqual(finalSourceHashes, sourceHashes, 'The runtime, profile PNG and fixture sources must stay unchanged during browser QA');
  writeFileSync(resolve(output, 'report.json'), JSON.stringify({ status: 'PASS', checks, errors, missing: [...missing], sourceHashes, finalSourceHashes,
    gitServedAssets: [...gitAssets].map(([path, bytes]) => ({ path, sha256: createHash('sha256').update(bytes).digest('hex') })),
    limitation: 'Behavior and contact geometry verified. Artistic 1:1 fidelity still requires human review.' }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', checks: checks.length, output }));
} catch (error) {
  writeFileSync(resolve(output, 'report.json'), JSON.stringify({ status: 'FAIL', error: String(error), checks, errors, missing: [...missing] }, null, 2) + '\n');
  throw error;
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
