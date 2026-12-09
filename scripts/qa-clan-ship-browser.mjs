import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { started as startedReturnEscort, saves as escortSaves } from '../tests/helpers/clan-ship-return-escort-fixture.mjs';

// Real GameClient, campaign slots, storage and input loops in an isolated browser.
// No service, scene or save callback is replaced by a test double.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.env.CLAN_SHIP_QA_OUTPUT || 'outputs/qa-clan-ship');
await fs.mkdir(out, { recursive: true });
const bundle = await build({
  stdin: { contents: "export {defaultSave,SAVE_STORAGE_KEY} from './app/game/save.ts'; export {isClanShipInteriorWalkable,nearbyClanShipInteriorInteraction,CLAN_SHIP_INTERIOR_ROOMS} from './app/game/systems/clanShipInterior.ts';", resolveDir: root },
  bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent',
});
const { defaultSave, SAVE_STORAGE_KEY, isClanShipInteriorWalkable, nearbyClanShipInteriorInteraction, CLAN_SHIP_INTERIOR_ROOMS } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const seed = defaultSave('2026-11-04T10:00:00.000Z');
seed.profile.hunterName = 'QA Clan Ship';
seed.settings.masterVolume = 0;
const checkoutCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const workingTreeDirty = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim().length > 0;
const headless = process.env.CLAN_SHIP_HEADLESS !== '0';
const report = { startedAt: new Date().toISOString(), sourceCommit: process.env.CLAN_SHIP_SOURCE_COMMIT || checkoutCommit, checkoutCommit, workingTreeDirty, runtime: 'actual desktop GameClient via Vite', browserMode: headless ? 'headless' : 'headed', focusTransitions: [], pointerCommands: [], serviceApproaches: [], checks: [], errors: [], missingAssets: [], screenshots: [], walking: { samples: 0, rooms: [], transitions: [], confirmations: [] } };
const roomRing = ['hangar', 'armurerie', 'entrainement', 'conseil', 'archives', 'trophees', 'soins'];
const missing = new Set();
const loadedRoomArt = new Set();
let server, browser, page;
try {
  if (process.env.CLAN_SHIP_SOURCE_COMMIT) assert.equal(checkoutCommit, process.env.CLAN_SHIP_SOURCE_COMMIT, 'Browser evidence must run the requested source commit, not an unrecorded merge checkout');
  server = await createServer({ configFile: path.join(root, 'desktop/vite.config.ts'), server: { host: '127.0.0.1', port: 4186, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  report.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', hasTouch: true });
  const initializeCampaign = ({ key, save }) => {
    if (!localStorage.getItem('__clanShipQaSeeded')) {
      localStorage.setItem(key, JSON.stringify(save));
      localStorage.setItem('__clanShipQaSeeded', '1');
    }
    window.__clanShipQaPad = { index: 0, id: 'isolated-clan-ship-qa', connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false })) };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.__clanShipQaPad] });
    // Read-only observations of the real rendered actor. This does not set any
    // game state, click a callback, replace storage, or advance the scene clock.
    window.__clanShipQaWalk = [];
    let previous = '';
    const observe = () => {
      const scene = document.querySelector('[data-clan-interior]');
      if (scene) {
        const sample = {
          room: scene.getAttribute('data-interior-room'),
          x: Number(scene.getAttribute('data-interior-actor-x')),
          y: Number(scene.getAttribute('data-interior-actor-y')),
        };
        const signature = JSON.stringify(sample);
        if (signature !== previous) { window.__clanShipQaWalk.push(sample); previous = signature; }
      } else previous = '';
      requestAnimationFrame(observe);
    };
    requestAnimationFrame(observe);
  };
  await context.addInitScript(initializeCampaign, { key: SAVE_STORAGE_KEY, save: seed });
  page = await context.newPage();
  const observePage = candidate => {
    candidate.setDefaultTimeout(20000);
    candidate.on('pageerror', error => report.errors.push(error.message));
    candidate.on('response', response => {
      if (response.url().includes('/game/') && (response.status() >= 400 || (response.request().resourceType() === 'image' && response.headers()['content-type']?.includes('text/html')))) missing.add(new URL(response.url()).pathname);
      if (response.status() < 400 && response.headers()['content-type']?.startsWith('image/')) {
        const pathname = new URL(response.url()).pathname;
        if (/^\/game\/clan-ship\/interiors\/[a-z]+-v1\.webp$/.test(pathname)) loadedRoomArt.add(pathname);
      }
    });
  };
  observePage(page);
  const collectWalking = async () => {
    const samples = await page.evaluate(() => window.__clanShipQaWalk.splice(0));
    for (const sample of samples) {
      assert.ok(roomRing.includes(sample.room), `Unknown rendered room: ${JSON.stringify(sample)}`);
      assert.ok(Number.isFinite(sample.x) && Number.isFinite(sample.y), `Non-finite actor position: ${JSON.stringify(sample)}`);
      // DOM diagnostics are rounded to two decimals. Allow only that rounding
      // distance at a collision boundary, never a floor/obstacle-sized tolerance.
      assert.ok([0, -0.02, 0.02].some(dx => [0, -0.02, 0.02].some(dy => isClanShipInteriorWalkable(sample.room, { x: sample.x + dx, y: sample.y + dy }))), `Actor crossed a solid footprint: ${JSON.stringify(sample)}`);
      if (!report.walking.rooms.includes(sample.room)) report.walking.rooms.push(sample.room);
    }
    report.walking.samples += samples.length;
    return samples;
  };
  const check = async (name, run) => {
    try { await run(); await collectWalking(); report.checks.push({ name, passed: true }); console.log('PASS', name); }
    catch (error) { report.checks.push({ name, passed: false, message: error.message }); throw error; }
  };
  const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_STORAGE_KEY);
  const waitVisit = (status, room = 'hangar') => page.waitForFunction(({ key, status, room }) => {
    const visit = JSON.parse(localStorage.getItem(key))?.clanShipDocking;
    return visit?.status === status && visit.roomId === room;
  }, { key: SAVE_STORAGE_KEY, status, room }, { timeout: 45000 });
  const clan = () => page.locator('[data-clan-ship-status]');
  const interior = () => page.locator('[data-clan-interior]');
  const actor = () => interior().evaluate(element => ({
    room: element.getAttribute('data-interior-room'),
    x: Number(element.getAttribute('data-interior-actor-x')),
    y: Number(element.getAttribute('data-interior-actor-y')),
    moving: element.getAttribute('data-interior-moving'),
  }));
  const waitStopped = () => page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-moving') === 'false', null, { timeout: 45000 });
  const waitAtService = roomId => page.waitForFunction(room => {
    const scene = document.querySelector('[data-clan-interior]');
    // Planning publishes an idle pose before the first animation-frame step.
    // The actual service proximity is required as well as the final stop.
    return scene?.getAttribute('data-interior-room') === room &&
      scene.getAttribute('data-interior-moving') === 'false' &&
      scene.querySelector(`[data-interior-service="${room}"]`)?.getAttribute('data-interior-ready') === 'true';
  }, roomId, { timeout: 45000 });
  const frames = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const waitForMovement = (axis, direction, start, minimum) => page.waitForFunction(({ axis, direction, start, minimum }) => {
    const scene = document.querySelector('[data-clan-interior]');
    if (!scene) return false;
    const position = Number(scene.getAttribute(`data-interior-actor-${axis}`));
    return direction * (position - start) > minimum;
  }, { axis, direction, start, minimum }, { timeout: 5000 });
  const holdKeyUntilMovement = async (key, axis, direction, start, minimum) => {
    await page.keyboard.down(key);
    try {
      // CI frame delivery varies. Keep the real key held until the rendered
      // hunter crosses the same distance required by the assertion below.
      await waitForMovement(axis, direction, start, minimum);
    } finally {
      await page.keyboard.up(key);
    }
    await waitStopped(); await frames();
  };
  const samePosition = (actual, expected, message) => {
    assert.equal(actual.room, expected.room, message);
    assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 0.1, `${message}: ${JSON.stringify({ expected, actual })}`);
  };
  const action = type => page.locator(`[data-clan-ship-action="${type}"]`).click();
  const move = async room => {
    await page.locator(`[data-clan-ship-room-target="${room}"]`).click();
    await waitVisit('aboard', room);
    await page.waitForFunction(() => {
      const scene = document.querySelector('[data-clan-interior]');
      return scene?.getAttribute('data-interior-moving') === 'false' && !scene.getAttribute('data-interior-target-room');
    }, null, { timeout: 45000 });
  };
  const point = async (x, y, touch = false, expectArrival = true) => {
    const world = page.locator('[data-interior-world]');
    // Scroll the viewport into the page, never the oversized translated world:
    // scrolling an overflow:hidden ancestor would bypass the game's camera.
    await world.locator('..').scrollIntoViewIfNeeded();
    // ResizeObserver and React update the authored camera after the browser's
    // viewport changes. Wait for that real transform before converting a world
    // point into a screen tap; otherwise a 390 -> 320 resize shifts it by 35px.
    await page.waitForFunction(() => {
      const scene = document.querySelector('[data-clan-interior]');
      const world = scene?.querySelector('[data-interior-world]');
      const viewport = scene?.querySelector('[data-interior-viewport]');
      if (!world || !viewport) return false;
      const bounds = viewport.getBoundingClientRect();
      const scale = Math.max(bounds.width / 1440, bounds.height / 800);
      const x = Number(scene.getAttribute('data-interior-actor-x'));
      const y = Number(scene.getAttribute('data-interior-actor-y'));
      const cameraX = Math.min(0, Math.max(bounds.width - 1440 * scale, bounds.width / 2 - x * scale));
      const cameraY = Math.min(0, Math.max(bounds.height - 800 * scale, bounds.height * 0.82 - y * scale));
      const matrix = new DOMMatrixReadOnly(getComputedStyle(world).transform);
      return Math.abs(matrix.a - scale) < 0.00001 && Math.abs(matrix.d - scale) < 0.00001 &&
        Math.abs(matrix.e - cameraX) < 0.1 && Math.abs(matrix.f - cameraY) < 0.1;
    }, null, { timeout: 5000 });
    const rect = await world.boundingBox();
    assert.ok(rect, 'The physical room must have a visible world surface');
    const screen = { x: rect.x + x / 1440 * rect.width, y: rect.y + y / 800 * rect.height };
    const command = { viewportWidth: page.viewportSize().width, room: (await actor()).room, requested: { x, y }, screen, worldRect: rect, touch };
    report.pointerCommands.push(command);
    if (touch) await page.touchscreen.tap(screen.x, screen.y);
    else await page.mouse.click(screen.x, screen.y);
    await frames();
    if (expectArrival) await page.waitForFunction(({ x, y }) => {
      const scene = document.querySelector('[data-clan-interior]');
      if (!scene || scene.getAttribute('data-interior-moving') !== 'false') return false;
      const actualX = Number(scene.getAttribute('data-interior-actor-x'));
      const actualY = Number(scene.getAttribute('data-interior-actor-y'));
      return Math.hypot(actualX - x, actualY - y) < 0.1;
    }, { x, y }, { timeout: 45000 });
    if (expectArrival) command.arrived = await actor();
  };
  const interact = () => page.locator('[data-interior-interact]').click();
  const continueCampaign = async () => {
    await page.locator('[data-campaign-menu]').waitFor();
    if (await page.locator('[data-menu-section="campaign"]').isVisible()) await page.locator('[data-menu-section="campaign"]').click();
    await page.locator('[data-menu-action="continue"]').click();
    await page.locator('[data-campaign-session]').waitFor({ timeout: 60000 });
  };
  const openClan = async () => {
    await page.getByRole('button', { name: /^Clan Ship AVP ·/ }).click();
    await clan().waitFor();
  };
  const saveAndMenu = async () => {
    await clan().getByRole('button', { name: 'Ouvrir les paramètres', exact: true }).click();
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
  };
  const pad = async (button, pressed) => {
    await page.evaluate(({ button, pressed }) => { window.__clanShipQaPad.buttons[button] = { pressed, touched: pressed, value: pressed ? 1 : 0 }; }, { button, pressed });
    await page.waitForTimeout(240);
  };
  const axis = async (x = 0, y = 0) => {
    await page.evaluate(({ x, y }) => { window.__clanShipQaPad.axes = [x, y]; }, { x, y });
    await page.waitForTimeout(240);
  };
  const screenshot = async filename => {
    await page.waitForLoadState('networkidle');
    // Let transient status finish naturally so it cannot cover the controls
    // being reviewed; never remove or restyle the real application for a shot.
    await page.locator('.toast').waitFor({ state: 'hidden', timeout: 5000 });
    // naturalWidth can be available before an asynchronously decoded image is
    // painted. Capture the real, decoded room rather than a transient blank.
    await clan().locator('img').evaluateAll(images => Promise.all(images.map(async image => {
      try { await image.decode(); }
      catch (error) {
        const path = new URL(image.currentSrc || image.src, location.href).pathname;
        throw new Error("Native image decode failed: " + path + " (" + image.naturalWidth + "×" + image.naturalHeight + ")", { cause: error });
      }
    })));
    await frames();
    if (await interior().count()) {
      const art = await interior().evaluate(element => ({
        missing: Array.from(element.querySelectorAll('[data-art-unavailable="true"]'), node => node.getAttribute('data-interior-art')),
        room: element.getAttribute('data-interior-room'),
        background: (() => {
          const image = element.querySelector('[data-interior-background]');
          return image instanceof HTMLImageElement ? { src: image.getAttribute('src'), width: image.naturalWidth } : null;
        })(),
      }));
      assert.deepEqual(art.missing, [], 'An unavailable fixture cannot disappear silently from the visual proof');
      assert.ok(art.background?.width > 0, 'The room backdrop must decode before its screenshot');
      assert.equal(art.background.src, `/game/clan-ship/interiors/${art.room}-v1.webp`, 'The screenshot must show its authored backdrop, not a fallback');
    }
    await page.screenshot({ path: path.join(out, filename), fullPage: true });
    report.screenshots.push(filename);
  };
  await check('Legacy campaign migrates through the real main menu to the personal deck', async () => {
    await page.goto('http://127.0.0.1:4186', { waitUntil: 'networkidle', timeout: 120000 });
    await continueCampaign();
    await page.locator('[data-campaign-location="deck"]').waitFor();
  });
  await check('A held gamepad confirmation advances only one docking stage', async () => {
    await openClan();
    await waitVisit('free-flight');
    await page.locator('[data-clan-ship-action="approach"]').focus();
    await pad(0, false); await pad(0, true);
    await waitVisit('approach');
    await page.waitForTimeout(650);
    assert.equal((await stored()).clanShipDocking.status, 'approach');
    await pad(0, false);
    const vessels = await clan().locator('img').evaluateAll(elements => elements.map(image => image.getAttribute('src')));
    assert.ok(vessels.some(src => src?.includes('/avp-predator-mothership.')), 'The clan mothership must have its own art');
    assert.ok(vessels.some(src => src?.includes('/classic-predator-spaceship.')), 'The selected personal hull must remain separately identifiable');
    await screenshot('01-approach-desktop.png');
  });
  await check('Dock and board preserve the selected personal hull', async () => {
    await action('dock'); await waitVisit('docked');
    assert.equal(await page.locator('[data-clan-ship-room-target]:not(:disabled)').count(), 0);
    await action('board'); await waitVisit('aboard');
    await interior().waitFor();
    assert.equal((await stored()).clanShipDocking.personalShipId, 'classic-predator-spaceship');
    await screenshot('02-hangar-desktop.png');
  });
  await check('Keyboard movement follows the real floor and stops at the wall without crossing a door', async () => {
    const start = await actor();
    await page.locator('[data-interior-world]').focus();
    await page.keyboard.press('e');
    await frames();
    await waitVisit('aboard', 'hangar');
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(1000); await page.keyboard.up('ArrowLeft');
    const wall = await actor();
    assert.ok(wall.x < start.x - 60, 'The rendered hunter must actually walk left');
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(400); await page.keyboard.up('ArrowLeft');
    const clamped = await actor();
    assert.ok(clamped.x >= 82 - 0.02 && clamped.x <= wall.x + 0.02 && wall.x - clamped.x < 9.1, 'Continuous input must stop within one controller substep of the hull wall');
    assert.equal((await stored()).clanShipDocking.roomId, 'hangar', 'Being near a door must not silently cross it');
    await holdKeyUntilMovement('d', 'x', 1, wall.x, 30);
    const right = await actor();
    assert.ok(right.x > wall.x + 30, 'D moves right');
    await holdKeyUntilMovement('q', 'x', -1, right.x, 15);
    assert.ok((await actor()).x < right.x - 15, 'AZERTY Q moves left');
    const beforeUp = await actor();
    await holdKeyUntilMovement('z', 'y', -1, beforeUp.y, 15);
    assert.ok((await actor()).y < beforeUp.y - 15, 'AZERTY Z moves up the walkable floor');
    await page.keyboard.down('s'); await page.waitForTimeout(150); await page.keyboard.up('s');
  });
  await check('Gamepad analog movement controls the hunter without selecting an outer menu button', async () => {
    const start = await actor();
    await axis(); await axis(1, 0);
    try { await waitForMovement('x', 1, start.x, 80); }
    finally { await axis(); }
    const end = await actor();
    assert.ok(end.x > start.x + 80, 'Analog input must move the real actor');
    assert.equal(end.room, 'hangar');
    assert.equal((await stored()).clanShipDocking.status, 'aboard');
    await page.waitForTimeout(350);
    samePosition(await actor(), end, 'Neutral input stops physical movement');
  });
  await check('Pointer movement follows a collision-safe path across the hangar', async () => {
    const start = await actor();
    await point(520, 680); await waitStopped();
    const end = await actor();
    assert.ok(Math.hypot(end.x - start.x, end.y - start.y) > 80, 'A floor click must move the hunter');
    assert.equal(end.room, 'hangar');
    assert.ok(isClanShipInteriorWalkable(end.room, end));
  });
  await check('Choosing a room hands focus to walking and a fresh key interrupts the guided route', async () => {
    await page.locator('[data-clan-ship-room-target="hangar"]').click();
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-interior-world'));
    await page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-moving') === 'true');
    const beforeKey = await actor();
    await holdKeyUntilMovement('ArrowLeft', 'x', -1, beforeKey.x, 30);
    const interrupted = await actor();
    assert.ok(interrupted.x < beforeKey.x - 30, 'A direction must take control from the room route without another floor click');
    assert.equal(interrupted.room, 'hangar');
    assert.equal(await interior().getAttribute('data-interior-target-room'), '');
    await page.waitForTimeout(240);
    samePosition(await actor(), interrupted, 'A cancelled guided route cannot restart after the key is released');
  });
  await check('Retargeting a guided route takes effect immediately and Stop cancels it before a doorway', async () => {
    const before = await actor();
    await page.locator('[data-clan-ship-room-target="armurerie"]').click();
    await page.waitForFunction(x => {
      const scene = document.querySelector('[data-clan-interior]');
      return scene?.getAttribute('data-interior-room') === 'hangar' &&
        scene.getAttribute('data-interior-target-room') === 'armurerie' &&
        Number(scene.getAttribute('data-interior-actor-x')) > x + 30;
    }, before.x);
    const retargetedAt = await actor();
    await page.locator('[data-clan-ship-room-target="soins"]').click();
    await page.waitForFunction(x => {
      const scene = document.querySelector('[data-clan-interior]');
      return scene?.getAttribute('data-interior-room') === 'hangar' &&
        scene.getAttribute('data-interior-target-room') === 'soins' &&
        Number(scene.getAttribute('data-interior-actor-x')) < x - 30;
    }, retargetedAt.x);
    await page.locator('[data-interior-cancel]').click();
    await waitStopped();
    const stopped = await actor();
    assert.equal(await interior().getAttribute('data-interior-target-room'), '');
    assert.equal((await stored()).clanShipDocking.roomId, 'hangar');
    await page.waitForTimeout(350);
    samePosition(await actor(), stopped, 'Stopping a retargeted route must cancel both the old and new destination');
  });
  await check('A physical doorway is reached before saving and held confirmation cannot fall through the passage', async () => {
    const hangar = CLAN_SHIP_INTERIOR_ROOMS.hangar;
    const incidentalDoor = hangar.doors.find(door => door.targetRoomId === 'voliere');
    const chosenDoor = hangar.doors.find(door => door.targetRoomId === 'soins');
    assert.ok(incidentalDoor && chosenDoor, 'The regression route includes the added aviary threshold');
    for (const [index, scenario] of [
      { label: 'neighbouring aviary doorway', start: { x: incidentalDoor.x + 54, y: incidentalDoor.y }, point: incidentalDoor, type: 'door' },
      { label: 'personal-ship boarding service', start: null, point: hangar.servicePoint, type: 'service' },
    ].entries()) {
      if (index) await move('hangar');
      // The room route already stops at the boarding service. Clicking that
      // hotspot again would explicitly board instead of positioning the actor.
      if (scenario.start) await point(scenario.start.x, scenario.start.y);
      await waitStopped();
      await pad(0, false);
      // Arm external gamepad input at a real, rendered proximity while the
      // chosen route is moving. No callback, save or scene clock is injected.
      // A wall-clock sleep made this regression depend on CI frame delivery.
      await page.evaluate(({ key, point }) => {
        window.__clanShipQaPassageConfirm = null;
        const deadline = performance.now() + 5000;
        const observe = () => {
          const scene = document.querySelector('[data-clan-interior]');
          const x = Number(scene?.getAttribute('data-interior-actor-x'));
          const y = Number(scene?.getAttribute('data-interior-actor-y'));
          if (scene?.getAttribute('data-interior-room') === 'hangar' && scene.getAttribute('data-interior-moving') === 'true' && Math.hypot(x - point.x, y - point.y) <= 32) {
            const control = scene.querySelector('[data-interior-interact]');
            window.__clanShipQaPassageConfirm = { actor: { room: 'hangar', x, y },
              visit: JSON.parse(localStorage.getItem(key))?.clanShipDocking,
              chosenPassage: scene.getAttribute('data-interior-door-route'),
              interactionDisabled: control?.disabled, interactionLabel: control?.textContent };
            window.__clanShipQaPad.buttons[0] = { pressed: true, touched: true, value: 1 };
            return;
          }
          if (performance.now() > deadline) { window.__clanShipQaPassageConfirm = { failure: 'The rendered actor never reached the specified confirmation point while walking.' }; return; }
          requestAnimationFrame(observe);
        };
        requestAnimationFrame(observe);
      }, { key: SAVE_STORAGE_KEY, point: scenario.point });
      await page.locator('[data-interior-door-target="soins"]').click();
      await page.waitForFunction(() => window.__clanShipQaPassageConfirm !== null, null, { timeout: 8000 });
      const confirmation = await page.evaluate(() => window.__clanShipQaPassageConfirm);
      assert.equal(confirmation.failure, undefined, scenario.label);
      const nearest = nearbyClanShipInteriorInteraction('hangar', confirmation.actor);
      assert.equal(nearest?.type, scenario.type, 'The confirm must really occur beside the unrelated interaction');
      if (scenario.type === 'door') assert.equal(nearest.point.targetRoomId, 'voliere');
      assert.ok(Math.hypot(confirmation.actor.x - chosenDoor.x, confirmation.actor.y - chosenDoor.y) > 64, 'The selected doorway has not yet been reached');
      assert.equal(confirmation.visit.roomId, 'hangar', 'The room is saved only after the actual doorway is reached');
      assert.equal(confirmation.chosenPassage, 'soins');
      assert.equal(confirmation.interactionDisabled, true, 'An unrelated contextual interaction is disabled while following the passage');
      assert.match(confirmation.interactionLabel, /Passage vers Baie médicale/);
      await waitVisit('aboard', 'soins'); await frames(); await waitStopped();
      const arrived = await actor();
      await page.waitForTimeout(350);
      samePosition(await actor(), arrived, 'Held confirmation cannot move or re-enter a doorway in the new room');
      assert.equal(arrived.room, 'soins');
      assert.equal((await stored()).clanShipDocking.roomId, 'soins');
      assert.equal(await page.locator('[data-station-screen]').count(), 0);
      report.walking.confirmations.push({ scenario: scenario.label, ...confirmation, arrived });
      await pad(0, false);
    }
  });
  await check('A distant room target walks through adjacent doors instead of teleporting', async () => {
    await collectWalking();
    await page.locator('[data-clan-ship-room-target="conseil"]').click();
    await page.waitForTimeout(100);
    assert.notEqual((await stored()).clanShipDocking.roomId, 'conseil', 'The room target must be a walking destination');
    await waitVisit('aboard', 'conseil');
    await page.waitForFunction(() => {
      const scene = document.querySelector('[data-clan-interior]');
      return scene?.getAttribute('data-interior-moving') === 'false' && !scene.getAttribute('data-interior-target-room');
    }, null, { timeout: 45000 });
    const samples = await collectWalking();
    const rooms = ['soins'];
    for (const sample of samples) if (sample.room !== rooms.at(-1)) rooms.push(sample.room);
    assert.ok(rooms.length >= 4, `The cross-ship trip must include its intermediate rooms: ${rooms.join(' → ')}`);
    for (let index = 1; index < rooms.length; index++) {
      const distance = Math.abs(roomRing.indexOf(rooms[index]) - roomRing.indexOf(rooms[index - 1]));
      assert.ok(distance === 1 || distance === roomRing.length - 1, `Non-adjacent transition: ${rooms[index - 1]} → ${rooms[index]}`);
    }
    report.walking.transitions.push({ purpose: 'soins-to-conseil', rooms, samples: samples.length });
  });
  await check('The rendered hunter stops at a real fixture and pointer navigation goes around it', async () => {
    await point(450, 560);
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300); await page.keyboard.up('ArrowRight');
    await waitStopped();
    const againstTable = await actor();
    assert.ok(againstTable.x >= 450 && againstTable.x < 462, 'The massive council table footprint must stop direct input');
    await point(620, 540, false, false);
    await page.waitForTimeout(200);
    samePosition(await actor(), againstTable, 'An occupied destination must be refused instead of moving or snapping');
    await point(1020, 560);
    assert.ok((await actor()).x > 1000, 'The pointer route must reach the far side of the table');
  });
  await check('The archive service requires walking into reach and a separate interaction', async () => {
    await move('archives');
    await point(240, 645); await waitStopped();
    await page.locator('[data-interior-world]').focus();
    await page.keyboard.press('e'); await frames();
    assert.equal(await page.locator('[data-station-screen="codex"]').count(), 0, 'A distant interaction must not open the codex');
    const approach = { roomId: 'archives', before: await actor(), observedAfterPlanning: null, arrived: null };
    report.serviceApproaches.push(approach);
    await page.locator('[data-interior-service]').click();
    await page.waitForTimeout(100);
    assert.equal(await page.locator('[data-station-screen="codex"]').count(), 0, 'Approaching a service must not activate it');
    approach.observedAfterPlanning = await actor();
    await waitAtService('archives');
    approach.arrived = await actor();
    assert.equal(await page.locator('[data-interior-interact]').getAttribute('data-interior-ready'), 'true');
    assert.equal(await page.locator('[data-station-screen="codex"]').count(), 0, 'Arrival still requires confirmation');
    await page.locator('[data-interior-world]').focus();
    await page.keyboard.press('e');
    const dialog = page.locator('[data-station-screen="codex"]');
    await dialog.waitFor();
    await dialog.getByRole('button', { name: '← Retour au Clan Ship · Échap', exact: true }).click();
    await waitVisit('aboard', 'archives');
  });
  await check('Seven physical rooms and six existing services preserve their room and return position', async () => {
    const services = { conseil: 'clan-war', armurerie: 'armory', trophees: 'trophies', soins: 'medbay', archives: 'codex', entrainement: 'training' };
    for (const [room, service] of Object.entries(services)) {
      await move(room);
      const before = await actor();
      assert.equal(await page.locator('[data-interior-interact]').getAttribute('data-interior-ready'), 'true');
      await screenshot(`interior-${room}-desktop.png`);
      await interact();
      if (service === 'clan-war') {
        await page.locator('[data-clan-operations]').waitFor();
        await page.locator('[data-clan-operations-tab="post"]').click();
        await page.locator('[data-clan-general-war]').click();
        await page.locator('[data-clan-war-v85]').waitFor();
        await page.keyboard.press('Escape');
      } else {
        const dialog = page.locator(`[data-station-screen="${service}"]`);
        await dialog.waitFor();
        if (service === 'medbay' || service === 'training') {
          assert.equal(await dialog.getByRole('navigation', { name: 'Salles du vaisseau' }).isVisible(), false);
        }
        if (service === 'codex') {
          await axis(1, 0); await axis();
          samePosition(await actor(), before, 'The service overlay owns input while the actor is suspended');
        }
        await dialog.getByRole('button', { name: '← Retour au Clan Ship · Échap', exact: true }).click();
      }
      await clan().waitFor();
      await waitVisit('aboard', room);
      samePosition(await actor(), before, `The ${service} service must return to its physical approach point`);
      await page.waitForFunction(() => document.activeElement?.hasAttribute('data-interior-world'));
      if (service === 'clan-war') {
        await holdKeyUntilMovement('d', 'x', 1, before.x, 25);
        assert.ok((await actor()).x > before.x + 25, 'Walking must work immediately after closing the council');
      }
    }
    await move('hangar');
  });
  await check('Settings suspend the clan controller and a manual checkpoint preserves its room', async () => {
    await move('archives');
    await page.locator('[data-interior-world]').focus();
    await page.keyboard.down('d'); await page.waitForTimeout(120);
    await clan().getByRole('button', { name: 'Ouvrir les paramètres', exact: true }).click();
    const settings = page.getByRole('dialog', { name: 'Réglages du biomask' });
    await settings.waitFor();
    await frames(); // Let the 30 Hz presentation publish its last pre-pause foot position.
    const stopped = await actor();
    await page.waitForTimeout(300);
    samePosition(await actor(), stopped, 'The settings dialog stops a held walking key');
    await page.locator('[data-manual-save="1"]').click();
    await page.getByText('Sauvegarde manuelle 1 confirmée.', { exact: true }).waitFor();
    assert.equal((await stored()).clanShipDocking.roomId, 'archives');
    await pad(1, false); await pad(1, true);
    await settings.waitFor({ state: 'hidden' });
    await page.waitForTimeout(400);
    assert.equal((await stored()).clanShipDocking.roomId, 'archives');
    assert.equal((await stored()).clanShipDocking.status, 'aboard');
    samePosition(await actor(), stopped, 'Held Back and held movement cannot fall through the settings dialog');
    await page.keyboard.up('d');
    await pad(1, false);
  });
  await check('Switching browser tabs clears movement and requires a fresh input on return', async () => {
    // Playwright normally makes every page appear focused. Remove that
    // emulation so native tab activation exercises the real blur/visibility
    // handlers. Never replace document.hasFocus or dispatch synthetic blur.
    const focusSession = await context.newCDPSession(page);
    await focusSession.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    await page.bringToFront();
    await page.waitForFunction(() => !document.hidden && document.hasFocus(), null, { polling: 50, timeout: 10000 });
    report.focusTransitions.push(await page.evaluate(() => ({ phase: 'before', hidden: document.hidden, visibilityState: document.visibilityState, focused: document.hasFocus() })));
    await page.locator('[data-interior-world]').focus();
    await page.keyboard.down('d'); await page.waitForTimeout(120);
    const focusPage = await context.newPage();
    await focusPage.bringToFront();
    // Headed Chromium under Xvfb supplies an actual tab focus transition. A
    // headless target being created is not proof that the game lost focus.
    await page.waitForFunction(() => document.hidden || !document.hasFocus(), null, { polling: 50, timeout: 10000 });
    report.focusTransitions.push(await page.evaluate(() => ({ phase: 'background', hidden: document.hidden, visibilityState: document.visibilityState, focused: document.hasFocus() })));
    await page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-moving') === 'false', null, { polling: 50, timeout: 5000 });
    await page.waitForTimeout(250);
    const stopped = await actor();
    await page.waitForTimeout(250);
    samePosition(await actor(), stopped, 'A background tab must not keep walking');
    await focusPage.close(); await page.bringToFront();
    await page.waitForFunction(() => !document.hidden && document.hasFocus(), null, { polling: 50, timeout: 5000 });
    report.focusTransitions.push(await page.evaluate(() => ({ phase: 'restored', hidden: document.hidden, visibilityState: document.visibilityState, focused: document.hasFocus() })));
    await page.waitForTimeout(300);
    samePosition(await actor(), stopped, 'Returning focus must not resurrect held movement');
    await page.keyboard.up('d');
    await page.keyboard.down('d');
    await page.waitForFunction(x => Number(document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-actor-x')) > x + 25, stopped.x, { timeout: 3000 });
    await page.keyboard.up('d'); await waitStopped();
    await focusSession.detach();
  });
  await check('Save, main menu, reload and Continue restore the exact clan room', async () => {
    await saveAndMenu();
    await page.reload({ waitUntil: 'networkidle' });
    await continueCampaign();
    await page.locator('[data-campaign-location="clan-ship"]').waitFor();
    await waitVisit('aboard', 'archives');
    assert.equal(await clan().getAttribute('data-clan-ship-room'), 'archives');
    assert.equal((await actor()).moving, 'false', 'Loading a room must not restore an old walking command');
    await screenshot('03-archives-resumed.png');
  });
  await check('Loading the real manual checkpoint restores Archives after a later room visit', async () => {
    await move('trophees');
    await saveAndMenu();
    if (await page.locator('[data-menu-section="campaign"]').isVisible()) await page.locator('[data-menu-section="campaign"]').click();
    await page.locator('[data-menu-action="load"]').click();
    await page.locator('[data-campaign-slot="1"]').click();
    await page.locator('[data-checkpoint-id="manual-1"]').click();
    await page.getByRole('dialog', { name: 'Charger ce checkpoint ?' }).getByRole('button', { name: 'Confirmer le chargement', exact: true }).click();
    await page.locator('[data-campaign-session]').waitFor({ timeout: 60000 });
    await waitVisit('aboard', 'archives');
    const resumed = await actor();
    assert.ok(isClanShipInteriorWalkable('archives', resumed));
    await page.waitForTimeout(350);
    samePosition(await actor(), resumed, 'The restored checkpoint starts safely without an old route');
  });
  await check('Returning to the personal ship keeps the berth and blocks travel until undocking', async () => {
    await move('hangar'); await interact();
    await page.locator('[data-campaign-location="deck"]').waitFor();
    await waitVisit('docked');
    assert.equal(await page.locator('[data-open-wolf-castle]').isDisabled(), true, 'A clan berth must also block departure for the royal castle');
    await page.getByRole('button', { name: 'Yautja Prime · monde natal', exact: true }).click();
    await page.locator('[data-campaign-location="deck"]').waitFor();
    assert.equal((await stored()).clanShipDocking.status, 'docked');
    await page.getByRole('button', { name: 'Pause / réglages', exact: true }).click();
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await continueCampaign();
    await page.locator('[data-campaign-location="deck"]').waitFor();
    await waitVisit('docked');
    assert.equal(await page.locator('[data-open-wolf-castle]').isDisabled(), true, 'Restoring the berth must preserve the royal departure lock');
    await openClan(); await action('undock'); await waitVisit('free-flight');
    await page.locator('[data-campaign-location="deck"]').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-open-wolf-castle]')?.disabled === false);
  });
  await check('Approach cancellation is durable and never boards the clan ship', async () => {
    await openClan(); await action('approach'); await waitVisit('approach');
    await action('cancel-approach'); await waitVisit('free-flight');
    await page.locator('[data-campaign-location="deck"]').waitFor();
  });
  await check('Touch walking and room navigation work at 390px and 320px without horizontal overflow', async () => {
    await openClan(); await action('approach'); await action('dock'); await action('board');
    await waitVisit('aboard');
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const before = await actor();
      await point(before.x + 85, Math.min(680, before.y + 25), true); await waitStopped();
      const after = await actor();
      assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 25, `A touch must move the hunter at ${width}px`);
      await move('armurerie'); await move('hangar');
      const dimensions = await clan().evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
      assert.ok(dimensions.scroll <= dimensions.client + 2, `Clan Ship overflow at ${width}px: ${JSON.stringify(dimensions)}`);
      const documentWidth = await page.evaluate(() => ({ viewport: innerWidth, scroll: document.documentElement.scrollWidth }));
      assert.ok(documentWidth.scroll <= documentWidth.viewport + 2, `Page overflow at ${width}px: ${JSON.stringify(documentWidth)}`);
      if (width === 320) {
        const world = page.locator('[data-interior-world]');
        await world.focus();
        for (const control of await world.locator('button').all()) await control.focus();
        const nativeScroll = await page.locator('[data-interior-viewport]').evaluate(element => ({ left: element.scrollLeft, top: element.scrollTop }));
        assert.deepEqual(nativeScroll, { left: 0, top: 0 }, 'Focusing a scene control must not move the native viewport behind the authored camera');
        await world.focus();
        const viewport = page.locator('[data-interior-viewport]');
        await viewport.scrollIntoViewIfNeeded();
        const viewportBox = await viewport.boundingBox();
        assert.ok(viewportBox, 'The mobile room needs a visible viewport');
        const gesture = await context.newCDPSession(page);
        const swipeStart = { x: viewportBox.x + viewportBox.width * 0.25, y: viewportBox.y + viewportBox.height * 0.83 };
        const beforeSwipe = await actor();
        await gesture.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [swipeStart] });
        await gesture.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...swipeStart, y: swipeStart.y - 110 }] });
        await page.waitForTimeout(100);
        await gesture.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await gesture.detach();
        await page.waitForTimeout(240);
        samePosition(await actor(), beforeSwipe, 'A vertical floor swipe must scroll without issuing a walking command');
        const left = page.locator('[data-interior-move="left"]');
        await left.scrollIntoViewIfNeeded();
        const box = await left.boundingBox();
        assert.ok(box && box.width >= 44 && box.height >= 44, 'Touch controls need a usable 44px hit target');
        const touch = await context.newCDPSession(page);
        const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        const beforeHold = await actor();
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
        await waitForMovement('x', -1, beforeHold.x, 30);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, x: finger.x + 75 }] });
        await page.waitForTimeout(80);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await touch.detach();
        await waitStopped();
        const released = await actor();
        assert.ok(released.x < beforeHold.x - 30, 'Holding the touch pad must move the hunter');
        await page.waitForTimeout(260);
        samePosition(await actor(), released, 'Releasing outside the touch button must stop movement');
      }
    }
    await screenshot('04-hangar-mobile-320.png');
    await page.locator('[data-interior-approach-service]').scrollIntoViewIfNeeded();
    await screenshot('05-hangar-mobile-controls-320.png');
  });
  await check('Normal and reduced motion keep walking functional without looping motion in reduced mode', async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const start = await actor();
    await point(start.x - 75, Math.min(680, start.y + 15)); await waitStopped();
    assert.ok(Math.hypot((await actor()).x - start.x, (await actor()).y - start.y) > 25);
    await page.emulateMedia({ reducedMotion: 'reduce' }); await frames();
    assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
    const reducedStart = await actor();
    await point(reducedStart.x + 75, reducedStart.y); await waitStopped();
    assert.ok((await actor()).x > reducedStart.x + 25, 'Walking remains functional after enabling reduced motion');
    const looping = await interior().evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity).length);
    assert.equal(looping, 0, 'Decorative looping animations must stop for reduced motion');
  });
  await check('Clan ship and shared service artwork load without browser errors', async () => {
    await page.waitForLoadState('networkidle');
    const images = await clan().locator('img').evaluateAll(elements => elements.map(image => ({ src: image.getAttribute('src'), complete: image.complete, width: image.naturalWidth })));
    assert.ok(images.length >= 2, 'The physical room must display its art and the hunter');
    assert.ok(images.every(image => image.complete && image.width > 0), JSON.stringify(images));
    assert.deepEqual(report.errors, []);
    assert.deepEqual([...missing], [], 'The QA checkout must include all assets requested by this route');
    assert.equal(loadedRoomArt.size, 7, 'Each of the seven rooms must have loaded its own individual artwork');
    assert.equal(report.walking.rooms.length, 7, 'The actual hunter must visit all seven rooms');
    assert.ok(report.walking.samples > 100, 'Collision checks must cover physical movement, not only room labels');
  });
  await check('A pending escort doorway survives pause and remains cancellable by Stop, direction, Back, guidance and a new destination', async () => {
    // Disclosed initial campaign only: the production reducers prepare B04's
    // prerequisites and accepted escort. All movement and cancellation below
    // run through the real GameClient, inputs and campaign writer.
    const escortSeed = startedReturnEscort();
    escortSeed.profile.hunterName = 'QA attente du retour';
    escortSeed.settings.masterVolume = 0;
    const portable = escortSaves.parseSaveImport(escortSaves.exportSave(escortSeed));
    assert.ok(portable.save, 'The constructed escort fixture must pass the real save boundary');
    assert.equal(portable.save.clanShipReturnEscort.phase, 'escorting');
    report.escortFixture = { file: 'initial-escort-fixture.json',
      description: 'Synthetic adult prerequisites, B04 acceptance and start prepared by production reducers; those steps are not browser-played. The player starts at the real hangar spawn while the two returnees wait farther away. No physical movement, waiting-door state or cancellation is seeded.' };
    await fs.writeFile(path.join(out, report.escortFixture.file), JSON.stringify(portable.save, null, 2) + '\n');
    await context.close();
    const escortContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', hasTouch: true });
    await escortContext.addInitScript(initializeCampaign, { key: SAVE_STORAGE_KEY, save: portable.save });
    page = await escortContext.newPage(); observePage(page);
    await page.goto('http://127.0.0.1:4186', { waitUntil: 'networkidle', timeout: 120000 });
    await continueCampaign(); await interior().waitFor(); await frames();
    const waitForEscortAtDoor = async (guided = false) => {
      await page.locator(guided ? '[data-clan-ship-room-target="soins"]' : '[data-interior-door-target="soins"]').click();
      await page.waitForFunction(() => {
        const scene = document.querySelector('[data-clan-interior]');
        return scene?.getAttribute('data-interior-room') === 'hangar' &&
          scene.getAttribute('data-interior-door-route') === 'soins' &&
          scene.getAttribute('data-interior-moving') === 'false' &&
          Math.hypot(Number(scene.getAttribute('data-interior-actor-x')) - 128, Number(scene.getAttribute('data-interior-actor-y')) - 635) < 0.1;
      }, null, { timeout: 15000 });
      assert.equal((await stored()).clanShipDocking.roomId, 'hangar', 'The lone leader cannot save a room transfer before the escort reaches its threshold');
      const returnees = await page.locator('[data-return-escort-actor]').evaluateAll(nodes => nodes.map(node => ({
        x: Number(node.getAttribute('data-return-escort-x')), y: Number(node.getAttribute('data-return-escort-y')),
      })));
      assert.equal(returnees.length, 2);
      assert.ok(returnees.some(member => Math.hypot(member.x - 128, member.y - 635) > 64), 'An actual returnee remains outside the passage');
      assert.equal(await page.locator('[data-interior-cancel]').isEnabled(), true, 'Stop must stay available after walking finishes but an escort is still awaited');
      assert.equal(await page.locator('[data-interior-interact]').isDisabled(), true);
    };
    const assertCancelled = async reason => {
      await page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-door-route') === '');
      assert.equal(await interior().getAttribute('data-interior-target-room'), '', reason);
      assert.equal(await page.locator('[data-interior-cancel]').isDisabled(), true, reason);
      assert.equal((await stored()).clanShipDocking.roomId, 'hangar', reason);
    };
    await waitForEscortAtDoor();
    await screenshot('06-escort-passage-wait.png');
    await clan().getByRole('button', { name: 'Ouvrir les paramètres', exact: true }).click();
    const settings = page.getByRole('dialog', { name: 'Réglages du biomask' });
    await settings.waitFor();
    await pad(1, false); await pad(1, true); await settings.waitFor({ state: 'hidden' });
    await page.waitForTimeout(300);
    assert.equal(await interior().getAttribute('data-interior-door-route'), 'soins', 'Pausing and resuming cannot cancel an explicitly selected passage');
    assert.equal(await page.locator('[data-interior-cancel]').isEnabled(), true);
    await pad(1, false);
    await page.locator('[data-interior-cancel]').click(); await assertCancelled('Stop clears the pending passage');
    const stopped = await actor(); await page.waitForTimeout(300);
    samePosition(await actor(), stopped, 'A stopped escort passage cannot resume by itself');
    await waitForEscortAtDoor();
    await page.locator('[data-interior-world]').focus();
    await holdKeyUntilMovement('ArrowRight', 'x', 1, (await actor()).x, 30);
    await assertCancelled('Manual direction clears the pending passage');
    await waitForEscortAtDoor();
    await pad(1, false); await pad(1, true); await pad(1, false);
    await assertCancelled('Back clears the pending passage without starting another room route');
    await waitForEscortAtDoor();
    await page.locator('[data-clan-ship-room-target="hangar"]').click();
    await page.waitForFunction(() => {
      const scene = document.querySelector('[data-clan-interior]');
      return scene?.getAttribute('data-interior-door-route') === '' && scene.getAttribute('data-interior-target-room') === 'hangar';
    });
    assert.doesNotMatch(await page.locator('[data-interior-interact]').innerText(), /Passage vers/, 'A new service route clears the old doorway confirmation lock');
    await page.locator('[data-interior-cancel]').click(); await assertCancelled('The replacement route remains stoppable');
    await waitForEscortAtDoor(true);
    await clan().getByRole('button', { name: 'Arrêter le guidage', exact: true }).click();
    await assertCancelled('The room itinerary Stop also clears its pending escorted passage');
    await page.waitForLoadState('networkidle');
    assert.deepEqual(report.errors, []); assert.deepEqual([...missing], []);
  });
  report.passed = true;
} catch (error) {
  report.passed = false;
  report.failure = error.stack || String(error);
  if (page) {
    report.lastScene = await page.evaluate(key => {
      const scene = document.querySelector('[data-clan-interior]');
      return {
        visit: JSON.parse(localStorage.getItem(key) || 'null')?.clanShipDocking ?? null,
        scene: scene ? Object.fromEntries(Array.from(scene.attributes).filter(attribute => attribute.name.startsWith('data-')).map(attribute => [attribute.name, attribute.value])) : null,
        documentFocused: document.hasFocus(),
        hidden: document.hidden,
        visibilityState: document.visibilityState,
        activeElement: document.activeElement?.outerHTML?.slice(0, 1000) ?? null,
        recentWalking: window.__clanShipQaWalk?.slice(-12) ?? [],
      };
    }, SAVE_STORAGE_KEY).catch(() => null);
    await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: true }).catch(() => {});
    await fs.writeFile(path.join(out, 'failure-page.txt'), await page.locator('body').innerText().catch(() => 'Unavailable'));
  }
  console.error(error);
  process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  report.missingAssets = [...missing].sort();
  report.loadedRoomArt = [...loadedRoomArt].sort();
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  if (browser) await browser.close();
  if (server) await server.close();
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, output: out, missingAssets: missing.size, missingAssetPaths: [...missing].sort() }));
}
