import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const require = createRequire(resolve(root, 'package.json'));
const { build } = require('esbuild'), { chromium } = require('playwright-core');
const output = process.env.EARTH_CITY_QA_OUTPUT || '/dev/shm/earth-city-power-v1';
await mkdir(output, { recursive: true });
const built = await build({ entryPoints: [resolve(root, 'tests/browser/earth-city-power-v1.fixture.tsx')],
  bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', write: false,
  outfile: 'bundle.js', logLevel: 'silent', external: ['/assets/*', '/game/*'],
  define: { 'process.env.NODE_ENV': '"development"' } });
const js = built.outputFiles.find(file => file.path.endsWith('.js')).text;
const css = built.outputFiles.find(file => file.path.endsWith('.css'))?.text ?? '';
const html = '<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#10171d;color:#e8e4d8;font-family:system-ui}button{font:inherit}</style><link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script>';
const browser = await chromium.launch({ executablePath: process.env.EARTH_CITY_QA_BROWSER || '/tmp/chromium',
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [], missing = new Set(), checkpoints = [], sceneChecks = [], loadedComics = new Set();
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.status() === 200 && path.includes('/comics/spiderman-skinner/')) loadedComics.add(path);
  });
  await page.route('http://earth-city.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (path === '/bundle.js') return route.fulfill({ contentType: 'application/javascript', body: js });
    if (path === '/bundle.css') return route.fulfill({ contentType: 'text/css', body: css });
    const target = resolve(root, 'public', '.' + path);
    try {
      if (!target.startsWith(resolve(root, 'public') + '/')) throw Error('outside public');
      return route.fulfill({ body: await readFile(target), contentType: ({ '.json': 'application/json', '.png': 'image/png',
        '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' })[extname(target)] ?? 'application/octet-stream' });
    } catch { missing.add(path); return route.fulfill({ status: 404, body: '' }); }
  });
  const live = async () => page.evaluate(() => {
    const game = [...document.querySelectorAll('canvas')].find(canvas => canvas.__huntQaState)?.__huntQaState;
    return game ? { level: game.customLevel?.id, disabled: game.earthPowerV1?.disabledIds,
      doors: game.earthPowerV1?.manualDoorIds, x: game.player.x, phase: game.phase, elapsed: game.elapsed,
      message: game.message, grounded: game.player.grounded } : null;
  });
  const beside = async id => page.evaluate(id => {
    const game = [...document.querySelectorAll('canvas')].find(canvas => canvas.__huntQaState).__huntQaState;
    const node = game.customLevel.powerGridV1.nodes.find(node => node.id === id);
    // Fixture placement only; interaction and serialization remain native.
    game.player.x = id === 'service-door' ? node.x - game.player.width - 6 : node.x + node.width / 2 - game.player.width / 2;
    game.player.y = node.y + node.height - game.player.height;
    game.player.velocityX = 0; game.player.velocityY = 0; game.player.grounded = true;
    game.player.previousY = game.player.y; game.cameraX = Math.max(0, game.player.x - 350);
  }, id);
  const waitCity = () => page.waitForFunction(() => [...document.querySelectorAll('canvas')].some(canvas =>
    canvas.__huntQaState?.customLevel?.id === 'earth-field-t-ny-skinner' && canvas.__huntQaState.elapsed > .1), null, { timeout: 45000 });
  await page.goto('http://earth-city.test/' + (process.env.EARTH_CITY_QA_VARIANT === '1' ? '?variant=1' : ''));
  const interactCode = await page.evaluate(() => window.__earthCityInteractCode);
  await page.locator('[data-earth-realtime-start]').click();
  await page.getByRole('button', { name: 'Commencer la chasse', exact: true }).click({ timeout: 45000 });
  await waitCity();
  assert.equal((await live()).level, 'earth-field-t-ny-skinner');
  await beside('city-main');
  await page.locator('.hunt-canvas').screenshot({ path: resolve(output, 'city-online.png') });
  await page.keyboard.press(interactCode);
  console.log(JSON.stringify({ afterFirstInteraction: await live() }));
  await page.waitForFunction(() => [...document.querySelectorAll('canvas')].some(canvas => canvas.__huntQaState?.earthPowerV1?.disabledIds.includes('city-main')));
  checkpoints.push({ stage: 'source-off', ...(await live()) });
  await page.waitForFunction(() => Object.keys(localStorage).some(key => key.includes('.earth-realtime-v1.') &&
    JSON.parse(localStorage.getItem(key)).snapshot.checkpoint?.earthPowerV1?.disabledIds.includes('city-main')));
  await page.locator('.hunt-canvas').screenshot({ path: resolve(output, 'city-blackout.png') });
  await beside('service-door');
  await page.keyboard.press(interactCode);
  await page.waitForFunction(() => [...document.querySelectorAll('canvas')].some(canvas => canvas.__huntQaState?.earthPowerV1?.manualDoorIds.includes('service-door')));
  checkpoints.push({ stage: 'manual-exit', ...(await live()) });
  await page.waitForFunction(() => Object.keys(localStorage).some(key => key.includes('.earth-realtime-v1.') &&
    JSON.parse(localStorage.getItem(key)).snapshot.checkpoint?.earthPowerV1?.manualDoorIds.includes('service-door')));
  await page.reload();
  await page.locator('[data-earth-realtime-resume]').click({ timeout: 45000 });
  await waitCity();
  const resumed = await live();
  assert.ok(resumed.disabled.includes('city-main')); assert.ok(resumed.doors.includes('service-door'));
  checkpoints.push({ stage: 'reloaded', ...resumed });
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await beside('city-main'); await page.keyboard.press(interactCode);
  await page.waitForFunction(() => [...document.querySelectorAll('canvas')].some(canvas =>
    canvas.__huntQaState?.earthPowerV1 && !canvas.__huntQaState.earthPowerV1.disabledIds.includes('city-main')));
  checkpoints.push({ stage: 'restored', ...(await live()) });
  if (process.env.EARTH_CITY_QA_SCENE === '1') {
    for (const scene of ['ship', 'lair']) {
      await page.evaluate(scene => {
        const game = [...document.querySelectorAll('canvas')].find(canvas => canvas.__huntQaState).__huntQaState;
        const x = scene === 'ship' ? game.world.width * .43 : game.world.width - 730;
        // Scenery inspection only: activate the existing boss to open its arena.
        // The electrical interaction/checkpoint sequence above remains unmodified.
        if (scene === 'lair') {
          game.boss.active = true; game.boss.alive = true;
          game.boss.x = game.world.width - 430;
          game.boss.y = game.world.floorY - game.boss.height;
          game.boss.attackCooldown = 30; game.player.invulnerability = 30;
        }
        game.player.x = x; game.player.y = game.world.floorY - game.player.height;
        game.player.previousY = game.player.y; game.player.velocityX = 0; game.player.velocityY = 0;
        game.player.grounded = true; game.cameraX = Math.max(0, x - 550);
      }, scene);
      const expected = scene === 'ship' ? ['ship-cloaked.png'] :
        ['lair-background.png', 'bone-wall.png', 'hide-canopy.png', 'bone-throne.png', 'trophy-rack.png', 'bone-props.png', 'skinner-full-v3.png'];
      const deadline = Date.now() + 30000;
      while (!expected.every(file => loadedComics.has('/assets/comics/spiderman-skinner/' + file)) && Date.now() < deadline)
        await page.waitForTimeout(100);
      assert.ok(expected.every(file => loadedComics.has('/assets/comics/spiderman-skinner/' + file)), `${scene} scenery loaded`);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.locator('.hunt-canvas').screenshot({ path: resolve(output, `scene-${scene}.png`) });
      sceneChecks.push({ scene, state: await live(), texturesLoaded: expected,
        fixturePlacement: scene === 'lair' ? 'Player and active native boss placed in the arena for visual inspection; not a full mission playthrough.' : 'Player placed under the ship for visual inspection.' });
    }
  }
  assert.deepEqual(errors, [], 'no uncaught browser errors');
  const report = { status: 'passed', checkpoints, sceneChecks, browserErrors: errors,
    missingLegacyAssets: [...missing].filter(path => !path.includes('/comics/spiderman-skinner/')),
    missingComicsAssets: [...missing].filter(path => path.includes('/comics/spiderman-skinner/')),
    scope: 'Native interactions and checkpoint reload; test body placed beside fixtures. Missing legacy sparse-checkout art can render engine fallbacks.' };
  assert.deepEqual(report.missingComicsAssets, [], 'every requested new comics sprite must load');
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, checkpoints, browserErrors: errors, missingComicsAssets: report.missingComicsAssets }));
} catch (error) {
  await writeFile(resolve(output, 'failure.json'), JSON.stringify({ message: error.message, errors, checkpoints, missing: [...missing] }, null, 2));
  throw error;
} finally { await browser.close(); }
