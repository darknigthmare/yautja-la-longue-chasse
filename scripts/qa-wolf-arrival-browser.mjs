import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

// Actual GameClient, campaign archives, castle movement, arrival and HuntCanvas.
// Browser storage is isolated. Only input and deliberate storage faults are injected.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.env.WOLF_ARRIVAL_QA_OUTPUT || 'outputs/qa-wolf-arrival');
const port = Number(process.env.WOLF_ARRIVAL_QA_PORT || 4187);
const assetsRequired = process.env.WOLF_ARRIVAL_REQUIRE_ASSETS !== '0';
const headed = process.env.WOLF_ARRIVAL_HEADED === '1';
await fs.mkdir(out, { recursive: true });
const bundle = await build({
  stdin: { contents: "export {PLANET_ARRIVAL_DURATION_MS} from './app/game/systems/planetArrival.ts'; export {defaultSave,SAVE_STORAGE_KEY} from './app/game/save.ts'; export {ACTIVE_HUNT_STORAGE_KEY} from './app/game/systems/activeHuntSave.ts'; export {GALAXY_NAVIGATION} from './app/game/galaxyNavigation.ts'; export {shipInsertionCharge,hasShipInsertionDebit} from './app/game/systems/shipInsertionEnergy.ts';", resolveDir: root },
  bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent',
});
const { PLANET_ARRIVAL_DURATION_MS, defaultSave, SAVE_STORAGE_KEY, ACTIVE_HUNT_STORAGE_KEY, GALAXY_NAVIGATION, shipInsertionCharge, hasShipInsertionDebit } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const missionRoute = GALAXY_NAVIGATION.sectors.flatMap(sector => sector.systems.flatMap(system =>
  system.bodies.flatMap(body => body.missions.map(mission => ({ sector, system, body, mission }))))).find(route => route.mission.id === 'jungle-vey');
assert.ok(missionRoute, 'The real navigation registry must expose the initial jungle contract');
const seed = defaultSave('2026-11-04T10:00:00.000Z');
const shipTriadPlan = { version: 1, method: 'ship', team: 'triad', shipCloak: true };
seed.profile.hunterName = 'QA Château et arrivée';
seed.settings.masterVolume = 0;
const checkoutCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const workingTreeDirty = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim().length > 0;
const report = { startedAt: new Date().toISOString(), checkoutCommit, workingTreeDirty, sourceCommit: process.env.WOLF_ARRIVAL_SOURCE_COMMIT || checkoutCommit,
  runtime: 'actual desktop GameClient via Vite', headed, assetGateRequired: assetsRequired, checks: [], errors: [], missingAssets: [], requestedAssets: [], screenshots: [], focusTransitions: [], viewportTransitions: [], stationClickAttempts: [] };
const missing = new Set(), requested = new Set();
let server, browser, page;

try {
  if (process.env.WOLF_ARRIVAL_SOURCE_COMMIT) {
    assert.equal(checkoutCommit, process.env.WOLF_ARRIVAL_SOURCE_COMMIT, 'Browser evidence must exercise the requested source commit');
    assert.equal(workingTreeDirty, false, 'Published browser evidence requires a clean source checkout');
  }
  server = await createServer({ configFile: path.join(root, 'desktop/vite.config.ts'), server: { host: '127.0.0.1', port, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: !headed,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  const check = async (name, run) => {
    try { await run(); report.checks.push({ name, passed: true }); console.log('PASS', name); }
    catch (error) { report.checks.push({ name, passed: false, message: error.message }); throw error; }
  };
  const startContext = async (label, reducedMotion = 'reduce') => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion });
    await context.addInitScript(({ key, save, huntKey, label }) => {
      if (!localStorage.getItem('__wolfArrivalSeeded')) {
        localStorage.setItem(key, JSON.stringify(save));
        localStorage.setItem('__wolfArrivalSeeded', label);
      }
      const pad = { index: 0, id: 'wolf-arrival-qa', connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false })) };
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
      const api = { pad, mounts: 0, canvasIdentities: new WeakSet(), activeRunIds: [], handoffWrites: [], clickSequence: 0, lastClick: null, castleClicks: [], failArrivalHandoff: false,
        failMandateReward: false, mandateRewardRefusals: 0 };
      const originalSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (this === localStorage && name === key) {
          let parsed; try { parsed = JSON.parse(value); } catch { /* The runtime validates its own payload. */ }
          if (parsed?.planetArrival?.status === 'complete') {
            if (api.failArrivalHandoff) throw new DOMException('QA: arrival handoff quota', 'QuotaExceededError');
            api.handoffWrites.push(parsed.planetArrival.runId);
          }
          if (api.failMandateReward && parsed?.wolfCastle?.dungeon?.status === 'completed' && parsed.wolfCastle.dungeon.reward.claimed) {
            api.mandateRewardRefusals += 1;
            throw new DOMException('QA: mandate reward quota', 'QuotaExceededError');
          }
        }
        if (this === localStorage && name === huntKey) {
          try { const run = JSON.parse(value)?.runId; if (run) api.activeRunIds.push(run); } catch { /* Observe only. */ }
        }
        return originalSet.call(this, name, value);
      };
      document.addEventListener('click', event => {
        if (!event.isTrusted) return;
        // Count every native click before filtering castle controls. A click on
        // another element must never be mistaken for an undelivered press.
        const sequence = ++api.clickSequence;
        const control = event.target instanceof Element ? event.target.closest('[data-wolf-castle-target], [data-wolf-castle-interact], [data-wolf-castle-action]') : null;
        const observation = {
          sequence, at: performance.now(), element: event.target instanceof Element ? event.target.tagName : null,
          target: control?.getAttribute('data-wolf-castle-target') ?? null, interaction: control?.getAttribute('data-wolf-castle-interact') ?? null,
          action: control?.getAttribute('data-wolf-castle-action') ?? null, disabled: control?.matches(':disabled') ?? false,
          room: document.querySelector('[data-wolf-castle-room]')?.getAttribute('data-wolf-castle-room'),
          position: { ...document.querySelector('[data-wolf-castle-interior]')?.dataset },
        };
        api.lastClick = observation;
        if (!control) return;
        api.castleClicks.push(observation);
        if (api.castleClicks.length > 40) api.castleClicks.shift();
      }, true);
      const observe = () => {
        for (const canvas of document.querySelectorAll('.hunt-screen canvas.hunt-canvas')) {
          if (!api.canvasIdentities.has(canvas)) { api.canvasIdentities.add(canvas); api.mounts += 1; }
        }
      };
      new MutationObserver(observe).observe(document, { childList: true, subtree: true });
      Object.assign(window, { __wolfArrivalQa: api });
    }, { key: SAVE_STORAGE_KEY, save: seed, huntKey: ACTIVE_HUNT_STORAGE_KEY, label });
    const current = await context.newPage();
    current.setDefaultTimeout(20_000);
    current.on('pageerror', error => report.errors.push({ context: label, message: error.message }));
    current.on('request', request => { const url = new URL(request.url()); if (url.pathname.startsWith('/game/')) requested.add('public' + url.pathname); });
    current.on('response', response => {
      const url = new URL(response.url());
      if (url.pathname.startsWith('/game/') && (response.status() >= 400 ||
          (response.request().resourceType() === 'image' && response.headers()['content-type']?.includes('text/html')))) missing.add(url.pathname);
    });
    return { context, page: current };
  };
  const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_STORAGE_KEY);
  const huntStored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), ACTIVE_HUNT_STORAGE_KEY);
  const assertCloakEnergy = async runId => {
    const save = await stored(), shipId = 'classic-predator-spaceship';
    assert.equal(shipInsertionCharge(save.shipInsertionEnergy, save.createdAt, shipId), 70);
    assert.equal(hasShipInsertionDebit(save.shipInsertionEnergy, save.createdAt, runId, shipId), true);
    assert.equal(save.shipInsertionEnergy.departures.length, 1, 'Pause, reload, failed handoff and Skip share one departure debit.');
    assert.equal(save.shipInsertionEnergy.departures[0].runId, runId);
    return { charge: 70, runId, departures: save.shipInsertionEnergy.departures.length };
  };
  const continueCampaign = async () => {
    await page.locator('[data-campaign-menu]').waitFor();
    if (await page.locator('[data-menu-section="campaign"]').isVisible()) await page.locator('[data-menu-section="campaign"]').click();
    await page.locator('[data-menu-action="continue"]').click();
    await page.locator('[data-campaign-session]').waitFor({ timeout: 90_000 });
  };
  const openApp = async () => { await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'networkidle', timeout: 120_000 }); await continueCampaign(); };
  const screenshot = async filename => { await page.screenshot({ path: path.join(out, filename), fullPage: true }); report.screenshots.push(filename); };
  const resizeViewport = async viewport => {
    const requirePanel = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.dataset.wolfArrivalViewportProbe = '';
      probe.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;visibility:hidden;pointer-events:none';
      document.body.append(probe);
      return !!document.querySelector('[data-wolf-castle-status], [data-arrival-run]');
    });
    try {
      await page.setViewportSize(viewport);
      // Device metrics and two animation frames can precede the viewport-unit
      // and media-query recalculation in headed Chromium. Wait for actual CSS
      // dimensions and, when resizing a panel, its screen-safe padding. Returning
      // to the personal deck has no castle/arrival panel. Never wait for overflow to disappear.
      await page.waitForFunction(({ width, height, requirePanel }) => {
        const rect = document.querySelector('[data-wolf-arrival-viewport-probe]')?.getBoundingClientRect();
        const safe = document.querySelector('[data-wolf-castle-status], [data-arrival-run]')?.closest('.screen-safe');
        const expectedPadding = width <= 760 ? 14 : Math.min(64, Math.max(18, width * .04));
        return innerWidth === width && innerHeight === height && rect &&
          Math.abs(rect.width - width) < 1 && Math.abs(rect.height - height) < 1 &&
          matchMedia('(max-width: 760px)').matches === (width <= 760) &&
          (!requirePanel || safe && Math.abs(parseFloat(getComputedStyle(safe).paddingInlineStart) - expectedPadding) < .1);
      }, { ...viewport, requirePanel });
      report.viewportTransitions.push(await page.evaluate(() => {
        const card = document.querySelector('[data-wolf-castle-status], [data-arrival-run]');
        const safe = card?.closest('.screen-safe');
        const rect = document.querySelector('[data-wolf-arrival-viewport-probe]').getBoundingClientRect();
        return { width: innerWidth, height: innerHeight, cssWidth: rect.width, cssHeight: rect.height,
          cardWidth: card?.clientWidth, cardScroll: card?.scrollWidth,
          arrivalSceneWidth: card?.querySelector('[data-arrival-scene]')?.clientWidth,
          padding: safe ? getComputedStyle(safe).paddingInlineStart : null };
      }));
    } finally {
      await page.locator('[data-wolf-arrival-viewport-probe]').evaluateAll(probes => probes.forEach(probe => probe.remove()));
    }
  };
  const padButton = async (index, pressed) => {
    await page.evaluate(({ index, pressed }) => { window.__wolfArrivalQa.pad.buttons[index] = { pressed, touched: pressed, value: pressed ? 1 : 0 }; }, { index, pressed });
    await page.waitForTimeout(180);
  };
  const waitCastle = async (roomId, status = 'aboard') => {
    await page.waitForFunction(({ key, roomId, status }) => {
      const visit = JSON.parse(localStorage.getItem(key))?.wolfCastle;
      return visit?.roomId === roomId && visit.status === status;
    }, { key: SAVE_STORAGE_KEY, roomId, status });
    await page.locator(`[data-wolf-castle-room="${roomId}"][data-wolf-castle-status="${status}"]`).waitFor();
  };
  const targetStation = async id => {
    // A click near an installation already interacts. Otherwise it sets a real
    // walking route; wait for proximity and use the contextual interaction.
    const currentRoom = await page.locator('[data-wolf-castle-room]').getAttribute('data-wolf-castle-room');
    const immediate = page.locator(`[data-wolf-castle-interact="${id}"]`);
    if (await immediate.isVisible() && await immediate.isEnabled()) {
      await immediate.click();
      return;
    }
    const target = page.locator(`[data-wolf-castle-target="${id}"]`);
    const observeClick = () => page.evaluate(id => {
      const api = window.__wolfArrivalQa;
      const room = document.querySelector('[data-wolf-castle-room]');
      const interior = document.querySelector('[data-wolf-castle-interior]');
      const button = document.querySelector(`[data-wolf-castle-target="${id}"]`);
      const box = button?.getBoundingClientRect(), style = button ? getComputedStyle(button) : null;
      return { sequence: api.clickSequence, lastClick: api.lastClick, documentTimeOrigin: performance.timeOrigin,
        room: room?.getAttribute('data-wolf-castle-room'), status: room?.getAttribute('data-wolf-castle-status'),
        x: interior?.getAttribute('data-wolf-castle-x'), y: interior?.getAttribute('data-wolf-castle-y'),
        stopped: interior?.getAttribute('data-wolf-castle-moving') === 'false',
        dialog: !!document.querySelector('[data-wolf-castle-dialog], [role="dialog"], [role="alertdialog"]'),
        error: !!room?.querySelector('[role="alert"]'), focused: document.hasFocus(), hidden: document.hidden,
        targetReady: button instanceof HTMLButtonElement && !button.disabled && !button.closest('[inert]') &&
          box.width > 0 && box.height > 0 && style.visibility === 'visible' && style.pointerEvents !== 'none' };
    }, id);
    const initial = await observeClick();
    const mayRepeatUndeliveredPress = state => state.documentTimeOrigin === initial.documentTimeOrigin &&
      state.sequence === initial.sequence && state.room === currentRoom && state.status === 'aboard' &&
      initial.room === currentRoom && initial.status === 'aboard' && initial.stopped && state.stopped &&
      initial.x !== null && initial.x !== undefined && initial.y !== null && initial.y !== undefined &&
      state.x === initial.x && state.y === initial.y && !initial.dialog && !initial.error && !state.dialog && !state.error &&
      state.focused && !state.hidden && state.targetReady;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const before = attempt === 1 ? initial : await observeClick();
      if (attempt === 2) assert.ok(mayRepeatUndeliveredPress(before), `Castle target ${id}: scene changed before the single native re-emission`);
      const entry = { id, room: currentRoom, attempt,
        reason: attempt === 1 ? 'initial-native-press' : 'previous-press-produced-no-document-click', before };
      report.stationClickAttempts.push(entry);
      try { await target.click(); }
      catch (error) { entry.error = error.message; entry.after = await observeClick().catch(() => null); throw error; }
      const after = await observeClick(); entry.after = after;
      if (after.sequence !== before.sequence) {
        entry.outcome = 'click-observed';
        assert.equal(after.documentTimeOrigin, before.documentTimeOrigin, 'The native click must remain in the same document');
        assert.equal(after.sequence, before.sequence + 1, `Castle target ${id}: unexpected additional document clicks`);
        assert.equal(after.lastClick?.sequence, after.sequence, 'The native click receipt must match the monotone counter');
        assert.deepEqual({ target: after.lastClick?.target, interaction: after.lastClick?.interaction, action: after.lastClick?.action,
          room: after.lastClick?.room, disabled: after.lastClick?.disabled },
        { target: id, interaction: null, action: null, room: currentRoom, disabled: false }, `Castle target ${id}: native click reached the wrong control or room`);
        break;
      }
      entry.outcome = 'no-document-click';
      assert.equal(attempt, 1, `Castle target ${id}: the single native re-emission also produced no click`);
      entry.retryAllowed = mayRepeatUndeliveredPress(after);
      assert.ok(entry.retryAllowed, `Castle target ${id}: no click was delivered and the scene is no longer unchanged and ready`);
    }
    await page.waitForFunction(({ id, room }) => {
      if (document.querySelector('[data-wolf-castle-dialog]')) return true;
      if (document.querySelector('[data-wolf-castle-room]')?.getAttribute('data-wolf-castle-room') !== room) return true;
      const button = document.querySelector(`[data-wolf-castle-interact="${id}"]`);
      // Finish the physical route and its final position checkpoint before
      // issuing the separate interaction. Becoming briefly in range while
      // still walking does not mean the save has released the action yet.
      const stopped = document.querySelector('[data-wolf-castle-interior]')?.getAttribute('data-wolf-castle-moving') === 'false';
      return button && !button.disabled && stopped;
    }, { id, room: currentRoom });
    const stillSameRoom = await page.locator('[data-wolf-castle-room]').getAttribute('data-wolf-castle-room') === currentRoom;
    if (stillSameRoom && !await page.locator('[data-wolf-castle-dialog]').count()) {
      await page.locator(`[data-wolf-castle-interact="${id}"]`).click();
    }
  };
  const moveRoom = async id => { await targetStation(`door:${id}`); await waitCastle(id); };
  const castleAction = async type => { await page.locator(`[data-wolf-castle-action="${type}"]`).click(); };
  const resumeCombat = async () => {
    const resume = page.locator('[data-wolf-combat-resume]');
    if (await resume.isVisible()) await resume.click();
  };
  const backgroundTab = async inspectPaused => {
    const context = page.context();
    const focusSession = await context.newCDPSession(page);
    await focusSession.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    await page.bringToFront();
    await page.waitForFunction(() => !document.hidden && document.hasFocus());
    report.focusTransitions.push(await page.evaluate(() => ({ phase: 'before', hidden: document.hidden, focused: document.hasFocus() })));
    const other = await context.newPage();
    try {
      await other.bringToFront();
      await page.waitForFunction(() => document.hidden || !document.hasFocus(), null, { polling: 50 });
      report.focusTransitions.push(await page.evaluate(() => ({ phase: 'background', hidden: document.hidden, focused: document.hasFocus() })));
      await inspectPaused();
    } finally {
      await other.close(); await page.bringToFront();
      await page.waitForFunction(() => !document.hidden && document.hasFocus(), null, { polling: 50 });
      report.focusTransitions.push(await page.evaluate(() => ({ phase: 'restored', hidden: document.hidden, focused: document.hasFocus() })));
      await focusSession.detach();
    }
  };
  const combatSnapshot = () => page.locator('[data-wolf-combat-status]').evaluate(element => ({
    status: element.getAttribute('data-wolf-combat-status'),
    encounter: Number(element.getAttribute('data-wolf-combat-encounter')),
    elapsed: Number(element.getAttribute('data-wolf-combat-elapsed')),
    playerX: Number(element.getAttribute('data-wolf-combat-player-x')),
    playerY: Number(element.getAttribute('data-wolf-combat-player-y')),
    enemyX: Number(element.getAttribute('data-wolf-combat-enemy-x')),
    enemyY: Number(element.getAttribute('data-wolf-combat-enemy-y')),
    enemyPhase: element.getAttribute('data-wolf-combat-enemy-phase'),
    enemyPhaseMs: Number(element.getAttribute('data-wolf-combat-enemy-ms')),
    strike: element.getAttribute('data-wolf-combat-enemy-strike'),
    attackMs: Number(element.getAttribute('data-wolf-combat-player-attack-ms')),
    attackCooldownMs: Number(element.getAttribute('data-wolf-combat-attack-cooldown-ms')),
    defenseCooldownMs: Number(element.getAttribute('data-wolf-combat-defense-cooldown-ms')),
  }));
  const heldKeys = new Set();
  const combatDirections = async (x = 0, y = 0) => {
    const wanted = new Set([...(x > 0 ? ['ArrowRight'] : x < 0 ? ['ArrowLeft'] : []), ...(y > 0 ? ['ArrowDown'] : y < 0 ? ['ArrowUp'] : [])]);
    for (const key of heldKeys) if (!wanted.has(key)) { await page.keyboard.up(key); heldKeys.delete(key); }
    for (const key of wanted) if (!heldKeys.has(key)) { await page.keyboard.down(key); heldKeys.add(key); }
  };
  const playRoyalEncounter = async () => {
    const deadline = Date.now() + 90_000;
    let lastCommandAt = -1000;
    while (Date.now() < deadline) {
      const state = await combatSnapshot();
      if (state.status !== 'active') {
        await combatDirections();
        assert.ok(['intermission', 'victory'].includes(state.status), JSON.stringify(state));
        return;
      }
      const dx = state.enemyX - state.playerX, dy = state.enemyY - state.playerY;
      await combatDirections(Math.abs(dx) > 130 ? Math.sign(dx) : 0, Math.abs(dy) > 10 ? Math.sign(dy) : 0);
      // Read the actual scene; issue ordinary remapped keyboard input. No
      // simulation state, health, clock or save payload is changed by this player.
      if (state.elapsed > lastCommandAt + 100 && state.enemyPhase === 'windup' && state.enemyPhaseMs < 200 &&
          state.enemyPhaseMs > 30 && state.defenseCooldownMs === 0 && state.attackMs === 0) {
        await page.keyboard.press(state.strike === 'thrust' ? 'k' : 'Space');
        lastCommandAt = state.elapsed;
      } else if (state.elapsed > lastCommandAt + 100 && state.enemyPhase === 'recovery' && state.attackCooldownMs === 0 &&
          Math.abs(dx) < 145 && Math.abs(dy) < 35) {
        await page.keyboard.press('j');
        lastCommandAt = state.elapsed;
      }
      await page.waitForTimeout(35);
    }
    await combatDirections();
    throw new Error('The real-input royal encounter did not finish within 90 seconds');
  };
  const openDeparture = async () => {
    await page.locator('[data-campaign-location="deck"]').waitFor();
    const quick = page.getByRole('button', { name: 'Accès rapide aux installations', exact: true });
    if (await quick.getAttribute('aria-expanded') !== 'true') await quick.click();
    const shortcutDetails = page.locator('[data-ship-interior="2.5d"] [data-ship-shortcuts]');
    if (await shortcutDetails.getAttribute('open') === null) await shortcutDetails.locator('summary').click();
    await shortcutDetails.getByRole('navigation', { name: 'Accès alternatif aux interfaces, la position du chasseur est conservée', exact: true }).getByRole('button', { name: /^DÉPART/ }).click();
  };
  const launchMission = async plan => {
    await openDeparture();
    // A new campaign has no selected mission. Follow the actual map and its
    // autopilot legs, then validate the briefing before returning to the airlock.
    await page.locator('[data-galaxy-v10-level="galaxy"]').waitFor();
    for (const [label, nextLevel] of [[missionRoute.sector.name, 'sector'], [missionRoute.system.name, 'system'], [missionRoute.body.name, 'planet']]) {
      await page.locator('.galaxy-v10-spatial-map button').filter({ hasText: label }).first().click();
      await page.getByRole('button', { name: 'Entrer', exact: true }).click({ timeout: 45_000 });
      await page.locator(`[data-galaxy-v10-level="${nextLevel}"]`).waitFor();
    }
    await page.locator('.galaxy-v10-dossier-nav').getByRole('button', { name: missionRoute.mission.title, exact: false }).click();
    await page.getByRole('button', { name: 'Préparer la chasse', exact: true }).click();
    if (plan) {
      const panel = page.locator('[data-insertion-plan]');
      // Follow the player's native briefing disclosure before requiring its controls.
      const insertionDetails = page.locator('details').filter({ has: panel });
      await insertionDetails.waitFor({ state: 'attached' });
      if (await insertionDetails.getAttribute('open') === null) await insertionDetails.locator('summary').click();
      await panel.waitFor();
      if (plan.team === 'triad') {
        await panel.getByRole('button', { name: 'Recruter Ka’rhek', exact: true }).click();
        await panel.locator('[data-expedition-member="karhek"][data-availability="ready"][data-assigned-ship="reserve"]').waitFor();
        await panel.getByRole('button', { name: 'Recruter Sa’keth', exact: true }).click();
        await panel.locator('[data-expedition-member="saketh"][data-availability="ready"][data-assigned-ship="reserve"]').waitFor();
        const recruited = (await stored()).expeditionRoster;
        assert.equal(recruited.version, 2);
        assert.deepEqual(recruited.members.map(member => member.assignedShipId), [null, null],
          'An agreement must not assign either companion to the personal hull.');
        await screenshot('28-triad-recruited-reserve.png');
        const karhek = panel.locator('[data-expedition-member="karhek"]');
        await karhek.getByRole('button', { name: 'Affecter au vaisseau', exact: true }).click();
        await panel.locator('[data-expedition-member="karhek"][data-assigned-ship="classic-predator-spaceship"]').waitFor();
        await karhek.getByRole('button', { name: 'Mettre en réserve', exact: true }).click();
        await panel.locator('[data-expedition-member="karhek"][data-assigned-ship="reserve"]').waitFor();
        const returnedToReserve = (await stored()).expeditionRoster;
        assert.deepEqual(returnedToReserve, recruited, 'Reserve must keep the agreement, availability and receipt history.');
        assert.equal(await karhek.getByRole('button', { name: 'Recruter Ka’rhek', exact: true }).count(), 0,
          'A reserved companion must never need to be recruited again.');
        for (const id of ['karhek', 'saketh']) {
          await panel.locator(`[data-expedition-member="${id}"]`).getByRole('button', { name: 'Affecter au vaisseau', exact: true }).click();
          await panel.locator(`[data-expedition-member="${id}"][data-assigned-ship="classic-predator-spaceship"]`).waitFor();
        }
        const roster = (await stored()).expeditionRoster;
        assert.equal(roster.ownerCreatedAt, seed.createdAt);
        assert.deepEqual(roster.members.map(member => ({ id: member.id, ship: member.assignedShipId, availability: member.availability })), [
          { id: 'karhek', ship: 'classic-predator-spaceship', availability: 'ready' },
          { id: 'saketh', ship: 'classic-predator-spaceship', availability: 'ready' },
        ], 'Only the explicit assignment buttons may durably assign both recruited hunters to the selected hull.');
        report.rosterPreparation = { recruited, returnedToReserve, assigned: roster };
        await screenshot('29-triad-assigned-to-hull.png');
      }
      await panel.locator(`input[name="insertion-method"][value="${plan.method}"]`).check();
      await panel.locator(`input[name="insertion-team"][value="${plan.team}"]`).check();
      assert.equal(await panel.getAttribute('data-insertion-plan'), `${plan.method}-${plan.team}`);
      if (plan.shipCloak) {
        const energy = panel.locator('[data-insertion-energy]');
        assert.equal(await energy.getAttribute('data-charge'), '100');
        assert.equal(await energy.getAttribute('data-after-cloak'), '70');
        const control = panel.getByRole('checkbox', { name: 'Camouflage optique du vaisseau', exact: true });
        await control.check();
        await panel.getByText('Signature visuelle atténuée', { exact: true }).waitFor();
        assert.equal(await control.isChecked(), true);
        const campaign = await stored();
        assert.equal(shipInsertionCharge(campaign.shipInsertionEnergy, campaign.createdAt, 'classic-predator-spaceship'), 100,
          'Selecting camouflage previews the cost; the real deployment commits it.');
        report.cloakBriefing = { enabled: true, chargeBefore: 100, previewAfter: 70 };
      }
    }
    await page.getByRole('button', { name: 'Valider la destination', exact: true }).click();
    await page.locator('[data-galaxy-v10-level]').waitFor({ state: 'detached' });
    await openDeparture();
    await page.getByRole('button', { name: 'Déployer le chasseur', exact: true }).click();
    await page.locator('[data-arrival-run]').waitFor({ timeout: 90_000 });
    await page.waitForFunction(() => document.querySelector('[data-arrival-run]')?.getAttribute('data-arrival-status') !== 'prepared', null, { timeout: 30_000 });
    if (await page.locator('[data-arrival-status="paused"]').count()) await page.getByRole('button', { name: 'Reprendre l’arrivée', exact: true }).click();
    await page.locator('[data-arrival-status="playing"]').waitFor();
  };
  const assertSingleHunt = async runId => {
    await page.locator('.hunt-screen canvas.hunt-canvas').waitFor({ timeout: 90_000 });
    await page.waitForFunction(({ key, runId }) => JSON.parse(localStorage.getItem(key))?.runId === runId, { key: ACTIVE_HUNT_STORAGE_KEY, runId }, { timeout: 90_000 });
    assert.equal(await page.locator('[data-arrival-run]').count(), 0, 'Arrival must be unmounted before gameplay');
    assert.equal(await page.locator('.hunt-screen canvas.hunt-canvas').count(), 1);
    const probe = await page.evaluate(() => ({ mounts: window.__wolfArrivalQa.mounts, runIds: [...new Set(window.__wolfArrivalQa.activeRunIds)] }));
    assert.equal(probe.mounts, 1, JSON.stringify(probe));
    assert.deepEqual(probe.runIds, [runId]);
    assert.equal((await huntStored()).configuration.appearance.presetId, seed.appearance.presetId);
  };

  let first = await startContext('castle-and-skip');
  page = first.page;
  await check('Main menu resumes the existing campaign on the personal deck', async () => {
    await openApp(); await page.locator('[data-campaign-location="deck"]').waitFor();
  });
  const beforeCastle = await stored();
  await check('The orbital castle remains separate from the personal hull and Clan Ship', async () => {
    await page.locator('[data-wolf-castle-entry]').click();
    await waitCastle('royal-berth', 'approach');
    await screenshot('01-castle-orbit-desktop.png');
    await castleAction('board'); await waitCastle('royal-berth');
    const save = await stored();
    assert.equal(save.wolfCastle.personalShipId, 'classic-predator-spaceship');
    assert.equal(save.wolfCastle.locationId, 'wolf-orbital-castle');
    assert.deepEqual(save.clanShipDocking, beforeCastle.clanShipDocking);
  });
  await check('Walking reaches the airlock, vestibule, gallery and real archive terminal', async () => {
    const beforeTravel = (await stored()).wolfCastle.revision;
    await moveRoom('royal-airlock');
    assert.ok((await stored()).wolfCastle.revision >= beforeTravel + 2, 'The first long walk must survive its real position checkpoint before the doorway transition');
    await moveRoom('royal-vestibule'); await moveRoom('royal-gallery'); await moveRoom('royal-archives');
    await targetStation('archive'); await castleAction('read-archive');
    assert.equal((await stored()).wolfCastle.archiveRead, true);
    await screenshot('02-castle-archives-desktop.png');
  });
  await check('Castle room and personal hull survive menu, reload and Continue', async () => {
    await page.locator('[data-wolf-castle-menu]').click();
    const pausedVisit = (await stored()).wolfCastle;
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign(); await waitCastle('royal-archives');
    assert.equal((await stored()).wolfCastle.personalShipId, 'classic-predator-spaceship');
    assert.deepEqual((await stored()).wolfCastle.position, pausedVisit.position);
  });
  await check('The audience and council preserve one campaign decision', async () => {
    await moveRoom('royal-gallery'); await moveRoom('royal-audience');
    await targetStation('audience'); await castleAction('hear-audience');
    assert.equal((await stored()).wolfCastle.audience, 'pending');
    await screenshot('03-castle-audience-desktop.png');
    await moveRoom('royal-council'); await targetStation('council'); await castleAction('accept-audience');
    assert.equal((await stored()).wolfCastle.audience, 'accepted');
  });
  await check('The three-seal court trial is traversed and completed without campaign rewards', async () => {
    await moveRoom('royal-service-pass'); await moveRoom('royal-court');
    await targetStation('trial'); await castleAction('start-trial');
    for (const [index, seal] of ['threshold', 'zenith', 'return'].entries()) {
      await targetStation(`seal:${seal}`);
      await page.waitForFunction(({ key, expected }) => JSON.parse(localStorage.getItem(key))?.wolfCastle?.trial?.progress === expected, { key: SAVE_STORAGE_KEY, expected: index + 1 });
    }
    await targetStation('trial'); await castleAction('finish-trial');
    const save = await stored();
    assert.equal(save.wolfCastle.trial.status, 'complete');
    assert.equal(save.wolfCastle.trial.attempts, 1);
    assert.equal(save.wolfCastle.visitedRooms.length, 9);
    assert.deepEqual(save.inventory, beforeCastle.inventory);
    assert.deepEqual(save.missionProgress, beforeCastle.missionProgress);
    await screenshot('04-castle-court-desktop.png');
  });
  await check('The royal court starts a real three-guard fight with damage and a saved exact position', async () => {
    await targetStation('combat'); await castleAction('start-combat');
    await page.locator('[data-wolf-combat-status="active"]').waitFor();
    await resumeCombat();
    await page.waitForFunction(() => Number(document.querySelector('[data-wolf-combat-status]')?.getAttribute('data-wolf-combat-player-health')) < 100, null, { timeout: 20_000 });
    await page.locator('[data-wolf-combat-pause]').click();
    const before = (await stored()).wolfCastle;
    assert.equal(before.combat.status, 'active');
    assert.ok(before.combat.player.health < 100);
    assert.equal(before.position.x, before.combat.player.x);
    assert.equal(before.position.y, before.combat.player.y);
    await page.waitForTimeout(500);
    assert.deepEqual((await stored()).wolfCastle.combat, before.combat);
    await screenshot('16-castle-combat-paused-desktop.png');
  });
  await check('A paused fight survives menu and reload without recovering health or resetting the guard', async () => {
    const before = (await stored()).wolfCastle;
    await page.locator('[data-wolf-castle-menu]').click();
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign(); await waitCastle('royal-court');
    await page.locator('[data-wolf-combat-resume]').waitFor();
    assert.deepEqual((await stored()).wolfCastle.combat, before.combat);
    assert.deepEqual((await stored()).wolfCastle.position, before.position);
    await page.waitForTimeout(400);
    assert.deepEqual((await stored()).wolfCastle.combat, before.combat);
    await resumeCombat();
  });
  await check('A real browser tab change pauses the fight and returning never resumes it implicitly', async () => {
    let paused;
    await backgroundTab(async () => {
      await page.waitForFunction(() => document.querySelector('[data-wolf-combat-status]')?.getAttribute('data-wolf-combat-paused') === 'true', null, { polling: 50 });
      paused = (await stored()).wolfCastle;
      await page.waitForTimeout(400);
      assert.deepEqual((await stored()).wolfCastle.combat, paused.combat);
    });
    await page.waitForTimeout(300);
    assert.deepEqual((await stored()).wolfCastle.combat, paused.combat);
    await resumeCombat();
  });
  await check('Taking the announced hits ends in defeat, then restart creates one fresh attempt', async () => {
    await page.locator('[data-wolf-combat-status="defeat"]').waitFor({ timeout: 60_000 });
    const failed = (await stored()).wolfCastle.combat;
    assert.equal(failed.status, 'defeat'); assert.equal(failed.player.health, 0);
    assert.equal(failed.attempt, 1); assert.equal(failed.dossier.victories, 0);
    await screenshot('17-castle-combat-defeat.png');
    await castleAction('start-combat'); await resumeCombat();
    await page.locator('[data-wolf-combat-status="active"]').waitFor();
    assert.equal((await stored()).wolfCastle.combat.attempt, 2);
    assert.equal((await stored()).wolfCastle.combat.player.health, 100);
  });
  await check('Combat controls fit 320 pixels and abandoning unlocks the same court safely', async () => {
    await resizeViewport({ width: 320, height: 844 });
    const box = await page.locator('[data-wolf-castle-status]').evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
    assert.ok(box.scroll <= box.client + 2, JSON.stringify(box));
    await page.locator('[data-wolf-combat-command="attack"]').click();
    await page.waitForTimeout(420);
    await page.locator('[data-wolf-combat-command="evade"]').click();
    await page.locator('[data-wolf-combat-pause]').click();
    await screenshot('18-castle-combat-mobile-320.png');
    await castleAction('abandon-combat');
    assert.equal((await stored()).wolfCastle.combat.status, 'abandoned');
    assert.equal((await stored()).wolfCastle.roomId, 'royal-court');
    await resizeViewport({ width: 1440, height: 1000 });
  });
  await check('Ordinary keyboard movement, timed parries, dodges and attacks defeat the three guards', async () => {
    await targetStation('combat'); await castleAction('start-combat'); await resumeCombat();
    for (let encounter = 0; encounter < 3; encounter++) {
      await playRoyalEncounter();
      const completed = (await stored()).wolfCastle.combat;
      assert.equal(completed.encounterIndex, encounter);
      if (encounter < 2) { await castleAction('next-combat'); await resumeCombat(); }
    }
    const visit = (await stored()).wolfCastle;
    assert.equal(visit.combat.status, 'victory'); assert.equal(visit.combat.dossier.victories, 1);
    assert.equal(visit.combat.attempt, 3);
    assert.ok(visit.combat.stats.hits > 0 && visit.combat.stats.parries > 0 && visit.combat.stats.evades > 0);
    assert.deepEqual((await stored()).inventory, beforeCastle.inventory);
    assert.deepEqual((await stored()).missionProgress, beforeCastle.missionProgress);
    await screenshot('19-castle-combat-victory.png');
    await page.getByRole('button', { name: 'Revenir à la cour', exact: true }).click();
  });
  await check('Castle navigation and return remain usable at 390 and 320 pixels', async () => {
    for (const width of [390, 320]) {
      await resizeViewport({ width, height: 844 });
      const dimensions = await page.locator('[data-wolf-castle-status]').evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
      assert.ok(dimensions.scroll <= dimensions.client + 2, `${width}px overflow: ${JSON.stringify(dimensions)}`);
      await page.locator('[data-wolf-castle-map]').click();
      await page.getByRole('button', { name: 'Fermer la consultation', exact: true }).click();
    }
    await screenshot('05-castle-court-mobile-320.png');
    await moveRoom('royal-service-pass'); await moveRoom('royal-vestibule'); await moveRoom('royal-airlock'); await moveRoom('royal-berth');
    await targetStation('personal-ship'); await castleAction('depart');
    await page.locator('[data-campaign-location="deck"]').waitFor();
    assert.equal((await stored()).wolfCastle.status, 'departed');
    await resizeViewport({ width: 1440, height: 1000 });
  });

  const beforeMandate = await stored();
  const waitMandate = async status => {
    await page.waitForFunction(({ key, status }) => JSON.parse(localStorage.getItem(key))?.wolfCastle?.dungeon?.status === status,
      { key: SAVE_STORAGE_KEY, status });
    await page.locator(`[data-wolf-dungeon-status="${status}"]`).waitFor();
  };
  await check('The accepted audience grants a new mandate whose objectives require fresh station interactions', async () => {
    await page.locator('[data-wolf-castle-entry]').click(); await waitCastle('royal-berth', 'approach');
    await castleAction('board'); await waitCastle('royal-berth');
    await moveRoom('royal-airlock'); await moveRoom('royal-vestibule'); await moveRoom('royal-gallery'); await moveRoom('royal-audience');
    await targetStation('audience'); await castleAction('accept-dungeon'); await waitMandate('accepted');
    const visit = (await stored()).wolfCastle;
    assert.equal(visit.archiveRead, true, 'The archive was already consulted before accepting this mandate');
    assert.equal(visit.audience, 'accepted');
    assert.deepEqual(visit.dungeon.objectives, { archives: false, gallery: false, council: false });
    assert.equal(visit.dungeon.attempts, 0); assert.equal(visit.dungeon.combat, null);
    assert.deepEqual(visit.dungeon.reward, { claimed: false, receipt: null });
    assert.deepEqual(visit.combat, beforeMandate.wolfCastle.combat);
    await page.locator('[data-wolf-dungeon-journal]').click();
    for (const objective of ['archives', 'gallery', 'council']) {
      assert.equal(await page.locator(`[data-wolf-dungeon-objective="${objective}"]`).getAttribute('data-complete'), 'false');
    }
    await screenshot('22-mandate-accepted-journal.png');
    await page.getByRole('button', { name: 'Fermer la consultation', exact: true }).click();
  });
  await check('A partially explored mandate survives Save, menu, reload and Continue with the same training dossier', async () => {
    await moveRoom('royal-gallery'); await moveRoom('royal-archives');
    await targetStation('archive'); await castleAction('inspect-dungeon-archive');
    await page.locator('[data-wolf-castle-dialog]').waitFor({ state: 'detached' });
    const before = (await stored()).wolfCastle;
    assert.equal(before.dungeon.status, 'accepted');
    assert.deepEqual(before.dungeon.objectives, { archives: true, gallery: false, council: false });
    await page.locator('[data-wolf-castle-menu]').click();
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign(); await waitCastle('royal-archives');
    await waitMandate('accepted');
    const resumed = await stored();
    assert.deepEqual(resumed.wolfCastle.dungeon, before.dungeon);
    assert.deepEqual(resumed.wolfCastle.position, before.position);
    assert.deepEqual(resumed.wolfCastle.combat, beforeMandate.wolfCastle.combat);
    assert.equal(resumed.profile.clanMarks, beforeMandate.profile.clanMarks);
    await page.locator('[data-wolf-dungeon-journal]').click();
    for (const objective of ['archives', 'gallery', 'council']) {
      assert.equal(await page.locator(`[data-wolf-dungeon-objective="${objective}"]`).getAttribute('data-complete'), String(objective === 'archives'));
    }
    await screenshot('23-mandate-partial-resume.png');
    await page.getByRole('button', { name: 'Fermer la consultation', exact: true }).click();
  });
  await check('The gallery and council complete the three objectives and unlock the separate sentinel encounter', async () => {
    await moveRoom('royal-gallery'); await targetStation('gallery'); await castleAction('inspect-dungeon-gallery');
    await page.locator('[data-wolf-castle-dialog]').waitFor({ state: 'detached' });
    assert.deepEqual((await stored()).wolfCastle.dungeon.objectives, { archives: true, gallery: true, council: false });
    await moveRoom('royal-audience'); await moveRoom('royal-council');
    await targetStation('council'); await castleAction('inspect-dungeon-council'); await waitMandate('ready');
    assert.deepEqual((await stored()).wolfCastle.dungeon.objectives, { archives: true, gallery: true, council: true });
    await moveRoom('royal-service-pass'); await moveRoom('royal-court');
    await targetStation('combat'); await castleAction('start-dungeon-combat'); await waitMandate('active'); await resumeCombat();
    await page.locator('[data-wolf-combat-scenario="dungeon"][data-wolf-combat-status="active"]').waitFor();
    assert.equal((await stored()).wolfCastle.dungeon.attempts, 1);
    assert.deepEqual((await stored()).wolfCastle.combat, beforeMandate.wolfCastle.combat);
    // Take one announced hit so a reload or phase transition cannot conceal a
    // health reset behind a full-health starting state.
    await page.waitForFunction(() => Number(document.querySelector('[data-wolf-combat-scenario="dungeon"]')?.getAttribute('data-wolf-combat-player-health')) < 100);
    await page.locator('[data-wolf-combat-pause]').click(); await page.locator('[data-wolf-combat-resume]').waitFor();
    const paused = (await stored()).wolfCastle.dungeon.combat;
    assert.ok(paused.player.health > 0 && paused.player.health < 100);
    assert.equal(paused.status, 'active'); assert.equal(paused.encounterIndex, 0);
  });
  await check('The paused mandate reloads the same sentinel, damaged health, position and elapsed time before explicit resume', async () => {
    const before = (await stored()).wolfCastle;
    await page.locator('[data-wolf-castle-menu]').click();
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign(); await waitCastle('royal-court');
    await page.locator('[data-wolf-combat-scenario="dungeon"][data-wolf-combat-paused="true"]').waitFor();
    await page.locator('[data-wolf-combat-resume]').waitFor();
    assert.deepEqual((await stored()).wolfCastle.dungeon, before.dungeon);
    assert.deepEqual((await stored()).wolfCastle.position, before.position);
    assert.deepEqual((await stored()).wolfCastle.combat, beforeMandate.wolfCastle.combat);
    const pausedFrame = await combatSnapshot();
    await page.waitForTimeout(400);
    assert.deepEqual(await combatSnapshot(), pausedFrame);
    assert.deepEqual((await stored()).wolfCastle.dungeon, before.dungeon);
    await screenshot('24-mandate-boss-paused-resume.png');
    await resumeCombat();
  });
  await check('Real movement, parries, dodges and attacks beat all sentinel phases without healing or an early reward', async () => {
    for (let encounter = 0; encounter < 3; encounter++) {
      await playRoyalEncounter();
      const save = await stored(), dungeon = save.wolfCastle.dungeon;
      assert.equal(dungeon.combat.scenario, 'dungeon'); assert.equal(dungeon.combat.encounterIndex, encounter);
      assert.equal(dungeon.combat.status, encounter < 2 ? 'intermission' : 'victory');
      assert.equal(save.profile.clanMarks, beforeMandate.profile.clanMarks);
      assert.deepEqual(dungeon.reward, { claimed: false, receipt: null });
      if (encounter < 2) {
        const health = dungeon.combat.player.health;
        await castleAction('next-dungeon-phase');
        await page.locator(`[data-wolf-combat-scenario="dungeon"][data-wolf-combat-status="active"][data-wolf-combat-encounter="${encounter + 1}"]`).waitFor();
        assert.equal((await stored()).wolfCastle.dungeon.combat.player.health, health, 'The sentinel must not restore health between phases');
        await resumeCombat();
      }
    }
    await waitMandate('victory');
    const visit = (await stored()).wolfCastle;
    assert.equal(visit.dungeon.attempts, 1); assert.equal(visit.dungeon.combat.dossier.victories, 1);
    assert.ok(visit.dungeon.combat.stats.hits > 0 && visit.dungeon.combat.stats.parries > 0 && visit.dungeon.combat.stats.evades > 0);
    assert.deepEqual(visit.combat, beforeMandate.wolfCastle.combat);
    await screenshot('25-mandate-boss-victory.png');
  });
  await check('The return guide reaches the audience and a refused reward write keeps the victory and balance unclaimed', async () => {
    const victory = (await stored()).wolfCastle.dungeon;
    await page.locator('[data-wolf-dungeon-return]').click();
    // The guide walks to the next door; crossing it still requires the normal
    // contextual interaction, just as when exploring the castle manually.
    await page.waitForFunction(() => {
      const door = document.querySelector('[data-wolf-castle-interact="door:royal-service-pass"]');
      const stopped = document.querySelector('[data-wolf-castle-interior]')?.getAttribute('data-wolf-castle-moving') === 'false';
      return door && !door.disabled && stopped;
    });
    await page.locator('[data-wolf-castle-interact="door:royal-service-pass"]').click(); await waitCastle('royal-service-pass');
    await moveRoom('royal-council'); await moveRoom('royal-audience'); await targetStation('audience');
    assert.deepEqual((await stored()).wolfCastle.dungeon, victory);
    await page.evaluate(() => { window.__wolfArrivalQa.failMandateReward = true; });
    await castleAction('extract-dungeon');
    await page.locator('[data-wolf-castle-status] [role="alert"]').waitFor();
    assert.ok(await page.evaluate(() => window.__wolfArrivalQa.mandateRewardRefusals > 0), 'The final main-save write must actually have been refused');
    const refused = await stored();
    assert.deepEqual(refused.wolfCastle.dungeon, victory);
    assert.equal(refused.profile.clanMarks, beforeMandate.profile.clanMarks);
    assert.equal(await page.locator('[data-wolf-dungeon-status]').getAttribute('data-wolf-dungeon-status'), 'victory');
    assert.equal(await page.locator('[data-wolf-dungeon-reward]').getAttribute('data-wolf-dungeon-reward'), 'false');
    assert.ok(await page.locator('[data-wolf-castle-action="extract-dungeon"]').isEnabled());
    await screenshot('26-mandate-reward-refused.png');
  });
  let completedMandate;
  await check('Retrying the same audience action commits exactly two marks together with the campaign receipt', async () => {
    await page.evaluate(() => { window.__wolfArrivalQa.failMandateReward = false; });
    await castleAction('extract-dungeon'); await waitMandate('completed');
    const save = await stored(); completedMandate = save.wolfCastle.dungeon;
    assert.deepEqual(completedMandate.reward, { claimed: true, receipt: `wolf-castle-first-mandate:${beforeMandate.createdAt}` });
    assert.equal(save.profile.clanMarks, beforeMandate.profile.clanMarks + 2);
    assert.equal(save.profile.honor, beforeMandate.profile.honor);
    for (const key of ['inventory', 'missionProgress', 'trophies', 'clanShipDocking']) assert.deepEqual(save[key], beforeMandate[key], key);
    assert.deepEqual(save.wolfCastle.combat, beforeMandate.wolfCastle.combat);
    assert.deepEqual(save.wolfCastle.trial, beforeMandate.wolfCastle.trial);
    await targetStation('audience'); await page.locator('[data-wolf-dungeon-completed]').waitFor();
    assert.equal(await page.locator('[data-wolf-castle-action="extract-dungeon"], [data-wolf-castle-action="accept-dungeon"]').count(), 0);
    await page.getByRole('button', { name: 'Fermer la consultation', exact: true }).click();
  });
  await check('The completed mandate keeps one receipt and one reward after reload, another audience consultation and departure', async () => {
    await page.locator('[data-wolf-castle-menu]').click();
    await page.getByRole('button', { name: 'Sauvegarder et revenir au menu principal', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign(); await waitCastle('royal-audience'); await waitMandate('completed');
    assert.deepEqual((await stored()).wolfCastle.dungeon, completedMandate);
    assert.equal((await stored()).profile.clanMarks, beforeMandate.profile.clanMarks + 2);
    await targetStation('audience'); await page.locator('[data-wolf-dungeon-completed]').waitFor();
    assert.equal(await page.locator('[data-wolf-castle-action="extract-dungeon"], [data-wolf-castle-action="accept-dungeon"]').count(), 0);
    await screenshot('27-mandate-completed-resume.png');
    await page.getByRole('button', { name: 'Fermer la consultation', exact: true }).click();
    await moveRoom('royal-gallery'); await moveRoom('royal-vestibule'); await moveRoom('royal-airlock'); await moveRoom('royal-berth');
    await targetStation('personal-ship'); await castleAction('depart'); await page.locator('[data-campaign-location="deck"]').waitFor();
    assert.equal((await stored()).wolfCastle.status, 'departed');
    assert.deepEqual((await stored()).wolfCastle.dungeon, completedMandate);
    assert.deepEqual((await stored()).wolfCastle.combat, beforeMandate.wolfCastle.combat);
    assert.equal((await stored()).profile.clanMarks, beforeMandate.profile.clanMarks + 2);
  });

  let skipRun;
  await check('Real recruitment and a cloaked ship-triad briefing freeze one paid campaign run before any hunt mounts', async () => {
    await launchMission(shipTriadPlan);
    const save = await stored();
    skipRun = save.planetArrival.runId;
    assert.equal(save.planetArrival.personalShipId, 'classic-predator-spaceship');
    assert.equal(save.planetArrival.destinationId, 'planet-oseris-iv');
    assert.equal(save.planetArrival.hunterPresetId, seed.appearance.presetId);
    assert.equal(save.planetArrivalRun.runId, skipRun);
    assert.deepEqual(save.planetArrival.insertion, shipTriadPlan);
    assert.deepEqual(save.planetArrivalRun.configuration.insertion, shipTriadPlan);
    assert.equal(save.planetArrivalRun.configuration.insertionShipId, save.planetArrival.personalShipId);
    assert.equal(save.planetArrivalRun.configuration.insertionEnergyRunId, skipRun);
    await assertCloakEnergy(skipRun);
    assert.equal(await page.locator('.hunt-screen').count(), 0);
    assert.equal(await huntStored(), null);
  });
  await check('A real browser tab change suspends arrival and preserves the same mission on return', async () => {
    let elapsed;
    await backgroundTab(async () => {
      await page.waitForFunction(() => document.querySelector('[data-arrival-run]')?.getAttribute('data-arrival-status') === 'paused', null, { polling: 50 });
      elapsed = await page.locator('[data-arrival-run]').getAttribute('data-arrival-elapsed');
      await page.waitForTimeout(400);
      assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-elapsed'), elapsed);
    });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-elapsed'), elapsed);
    assert.equal((await stored()).planetArrival.runId, skipRun);
    await assertCloakEnergy(skipRun);
    await page.getByRole('button', { name: 'Reprendre l’arrivée', exact: true }).click();
    await page.locator('[data-arrival-status="playing"]').waitFor();
  });
  await check('Arrival pause freezes active time and reduced-motion keeps the same mission', async () => {
    // Resume disappears before the scene focuses Pause on its next animation
    // frame. Wait for that focus before sending the single keyboard pause.
    await page.waitForFunction(() => {
      const arrival = document.querySelector('[data-arrival-run][data-arrival-status="playing"]');
      const active = document.activeElement;
      return document.hasFocus() && !document.hidden && active instanceof HTMLButtonElement &&
        arrival?.contains(active) && active.textContent?.trim() === 'Pause' && !active.disabled && active.getClientRects().length > 0;
    });
    report.focusTransitions.push(await page.evaluate(() => ({
      phase: 'before-arrival-escape', focused: document.hasFocus(), hidden: document.hidden,
      arrivalStatus: document.querySelector('[data-arrival-run]')?.getAttribute('data-arrival-status'),
      activeElement: document.activeElement?.outerHTML.slice(0,500),
    })));
    await page.keyboard.press('Escape');
    await page.locator('[data-arrival-status="paused"]').waitFor();
    const pausedTime = await page.locator('[data-arrival-run]').getAttribute('data-arrival-elapsed');
    await page.waitForTimeout(650);
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-elapsed'), pausedTime);
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-reduced-motion'), 'true');
    assert.equal((await stored()).planetArrival.runId, skipRun);
    await resizeViewport({ width: 320, height: 844 });
    const box = await page.locator('[data-arrival-run]').evaluate(element => {
      const outer = element.getBoundingClientRect();
      const panel = element.querySelector('[aria-labelledby="arrival-pause-title"] > div');
      const children = [panel, ...panel.querySelectorAll('button')];
      return { width: element.clientWidth, scroll: element.scrollWidth, sceneWidth: element.querySelector('[data-arrival-scene]')?.clientWidth,
        clipped: children.filter(child => { const rect = child.getBoundingClientRect(); return rect.left < outer.left || rect.right > outer.right; }).map(child => child.textContent) };
    });
    assert.ok(box.scroll <= box.width + 2, JSON.stringify(box));
    assert.ok(box.sceneWidth <= box.width, 'The scene aspect ratio must not impose a wider canvas than the mobile card');
    assert.deepEqual(box.clipped, [], 'The mobile pause panel and its controls must remain inside the arrival card');
    await screenshot('06-arrival-pause-mobile-320.png');
    await resizeViewport({ width: 1440, height: 1000 });
  });
  await check('Arrival menu, reload and Continue retain the same run without a gameplay sidecar', async () => {
    await page.getByRole('button', { name: 'Enregistrer et revenir au menu', exact: true }).click();
    await page.locator('[data-campaign-menu]').waitFor();
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign();
    await page.locator('[data-arrival-status="paused"]').waitFor({ timeout: 90_000 });
    assert.equal((await stored()).planetArrival.runId, skipRun);
    assert.equal((await stored()).planetArrivalRun.runId, skipRun);
    await assertCloakEnergy(skipRun);
    assert.equal(await huntStored(), null);
  });
  await check('A refused handoff leaves the hunt unmounted and can retry the same run once', async () => {
    await page.evaluate(() => { window.__wolfArrivalQa.failArrivalHandoff = true; });
    await page.getByRole('button', { name: /^Passer l’arrivée/ }).click();
    await page.locator('[data-arrival-status="recoverable-error"]').waitFor();
    assert.equal(await page.locator('.hunt-screen').count(), 0);
    assert.equal(await huntStored(), null);
    assert.notEqual((await stored()).planetArrival.status, 'complete');
    await assertCloakEnergy(skipRun);
    await screenshot('07-arrival-handoff-recovery.png');
    await page.evaluate(() => { window.__wolfArrivalQa.failArrivalHandoff = false; });
    await page.getByRole('button', { name: 'Réessayer le départ', exact: true }).focus();
    await padButton(0, false); await padButton(0, true);
    await assertSingleHunt(skipRun);
    await page.waitForFunction(key => {
      const snapshot = JSON.parse(localStorage.getItem(key))?.snapshot;
      return snapshot?.checkpoint?.insertion?.companions?.length === 2;
    }, ACTIVE_HUNT_STORAGE_KEY, { timeout: 30000 });
    const hunt = await huntStored(), insertion = hunt.snapshot.checkpoint.insertion;
    assert.deepEqual(hunt.configuration.insertion, shipTriadPlan);
    assert.equal(hunt.configuration.insertionShipId, 'classic-predator-spaceship');
    assert.equal(hunt.configuration.insertionEnergyRunId, skipRun);
    assert.deepEqual(insertion.plan, shipTriadPlan);
    assert.deepEqual(insertion.companions.map(member => member.id), ['karhek', 'saketh']);
    assert.deepEqual(insertion.patrolIds, [`${insertion.runId}:insertion-patrol-0`],
      'Camouflage requests fewer patrols; only the first safe jungle placement is available among those two attempts.');
    assert.equal(insertion.searchUntil, 18);
    const enemyIds = new Set(hunt.snapshot.checkpoint.enemies.map(enemy => enemy.id));
    assert.ok(insertion.patrolIds.every(id => enemyIds.has(id)), 'The cloaked insertion still creates its actual patrol enemy.');
    await page.locator('[data-hunt-surface-ship-ready="true"]').waitFor({ timeout: 90000 });
    assert.equal(await page.locator('.hunt-screen').getAttribute('data-hunt-insertion-method'), 'ship');
    assert.equal(await page.locator('.hunt-screen').getAttribute('data-hunt-insertion-team'), 'triad');
    assert.equal(await page.locator('.hunt-screen').getAttribute('data-hunt-insertion-run-id'), skipRun);
    assert.equal(await page.locator('.hunt-screen').getAttribute('data-hunt-insertion-ship-id'), 'classic-predator-spaceship');
    assert.deepEqual((await stored()).expeditionRoster.members.map(member => member.id), ['karhek', 'saketh']);
    report.shipTriadHandoff = { runId: skipRun, plan: insertion.plan, companions: insertion.companions, energy: await assertCloakEnergy(skipRun),
      patrolIds: insertion.patrolIds, searchUntil: insertion.searchUntil, realPatrolCount: insertion.patrolIds.length };
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => window.__wolfArrivalQa.mounts), 1);
    await padButton(0, false);
    await screenshot('08-hunt-after-skip.png');
  });
  await check('Reload after handoff resumes the real hunt and never replays arrival', async () => {
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign();
    await page.locator('.hunt-screen canvas.hunt-canvas').waitFor({ timeout: 90_000 });
    assert.equal(await page.locator('[data-arrival-run]').count(), 0);
    assert.equal((await huntStored()).missionId, 'jungle-vey');
    assert.deepEqual((await huntStored()).configuration.insertion, shipTriadPlan);
    assert.deepEqual((await huntStored()).snapshot.checkpoint.insertion.plan, shipTriadPlan);
    assert.equal((await huntStored()).snapshot.checkpoint.insertion.companions.length, 2);
    assert.equal((await huntStored()).configuration.insertionEnergyRunId, skipRun);
    await assertCloakEnergy(skipRun);
    assert.equal(await page.evaluate(() => window.__wolfArrivalQa.mounts), 1);
  });
  await first.context.close();

  first = await startContext('natural-arrival', 'no-preference');
  page = first.page;
  let naturalRun;
  await check('A second isolated campaign launches the full moving arrival', async () => {
    await openApp(); await launchMission(); naturalRun = (await stored()).planetArrival.runId;
    assert.notEqual(naturalRun, skipRun);
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-reduced-motion'), 'false');
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-method'), 'pod');
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-team'), 'solo');
    await page.waitForTimeout(800); await screenshot('20-arrival-orbit.png');
  });
  await check('The title, actual carrier and separate capsule are presented before the descent', async () => {
    await page.locator('[data-arrival-shot="title"]').waitFor({ timeout: 25_000 });
    await page.waitForTimeout(900); await screenshot('09-arrival-destination-title.png');
    await page.locator('[data-arrival-shot="carrier"]').waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000); await screenshot('10-arrival-carrier.png');
    await page.locator('[data-arrival-shot="release"]').waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000); await screenshot('11-arrival-pod-release.png');
    assert.equal(await page.locator('.hunt-screen').count(), 0);
  });
  await check('Descent reload retains mission and run, then explicitly resumes the same shot', async () => {
    await page.locator('[data-arrival-shot="descent"]').waitFor({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await screenshot('21-arrival-descent.png');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.locator('[data-arrival-status="paused"]').waitFor();
    assert.equal((await stored()).planetArrival.runId, naturalRun);
    await page.reload({ waitUntil: 'networkidle' }); await continueCampaign();
    await page.locator('[data-arrival-shot="descent"][data-arrival-status="paused"]').waitFor({ timeout: 90_000 });
    assert.equal((await stored()).planetArrival.runId, naturalRun);
    assert.equal(await page.locator('[data-arrival-run]').getAttribute('data-arrival-elapsed'), '31000');
    await page.getByRole('button', { name: 'Reprendre l’arrivée', exact: true }).click();
    await page.locator('[data-arrival-status="playing"]').waitFor();
  });
  await check('Atmosphere, ground impact and the selected hunter lead to exactly one natural handoff', async () => {
    await page.locator('[data-arrival-shot="atmosphere"]').waitFor({ timeout: 16_000 });
    await page.waitForTimeout(600); await screenshot('12-arrival-atmosphere.png');
    await page.locator('[data-arrival-shot="landing"]').waitFor({ timeout: 16_000 });
    await page.locator('[data-arrival-scene][data-arrival-contact="true"]').waitFor({ timeout: 16_000 });
    await screenshot('13-arrival-ground-impact.png');
    assert.equal(await page.locator('[data-arrival-scene]').getAttribute('data-arrival-contact'), 'true');
    await page.locator('[data-arrival-ground-pod="true"]').waitFor();
    await page.locator('[data-arrival-shot="egress"]').waitFor({ timeout: 10_000 });
    await page.waitForTimeout(2_800); await screenshot('14-arrival-hunter-egress.png');
    assert.equal((await stored()).planetArrival.runId, naturalRun);
    await assertSingleHunt(naturalRun);
    assert.equal((await stored()).planetArrival.completedBy, 'natural');
    assert.equal((await stored()).planetArrival.elapsedMs, PLANET_ARRIVAL_DURATION_MS);
    await screenshot('15-hunt-after-natural-arrival.png');
  });
  await check('The complete route has no browser exception and every requested visual is available', async () => {
    await page.waitForLoadState('networkidle');
    assert.deepEqual(report.errors, []);
    if (assetsRequired) assert.deepEqual([...missing], [], 'Materialize the observed sparse-checkout assets before final qualification');
  });
  report.passed = true;
} catch (error) {
  report.passed = false; report.failure = error.stack || String(error);
  if (page) {
    report.failureState = await page.evaluate(key => ({ focused: document.hasFocus(), hidden: document.hidden,
      activeElement: document.activeElement?.outerHTML.slice(0,500),
      interior: document.querySelector('[data-wolf-castle-interior]')?.dataset,
      clickSequence: window.__wolfArrivalQa?.clickSequence, lastClick: window.__wolfArrivalQa?.lastClick,
      castleClicks: window.__wolfArrivalQa?.castleClicks ?? [],
      castle: JSON.parse(localStorage.getItem(key) || 'null')?.wolfCastle,
    }), SAVE_STORAGE_KEY).catch(() => null);
    await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: true }).catch(() => {});
    await fs.writeFile(path.join(out, 'failure-page.txt'), await page.locator('body').innerText().catch(() => 'Unavailable'));
  }
  console.error(error); process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString(); report.missingAssets = [...missing].sort(); report.requestedAssets = [...requested].sort();
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await fs.writeFile(path.join(out, 'observed-assets.json'), JSON.stringify({ source: 'Observed requests from real GameClient wolf-castle and planet-arrival browser route', paths: report.requestedAssets }, null, 2) + '\n');
  if (browser) await browser.close(); if (server) await server.close();
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, output: out, missingAssets: missing.size, assetGateRequired: assetsRequired }));
  // Duplicate compact, existing evidence after the browser has closed so a
  // remote review can inspect CI output without changing any native capture.
  if (process.env.GITHUB_ACTIONS === 'true') {
    const review = JSON.stringify(Object.fromEntries(["startedAt","finishedAt","sourceCommit","checkoutCommit","workingTreeDirty","headed","assetGateRequired","passed","checks","rosterPreparation","screenshots","cloakBriefing","shipTriadHandoff","focusTransitions","viewportTransitions","stationClickAttempts","errors","missingAssets","failure","failureState"]
      .filter(key => report[key] !== undefined).map(key => [key, report[key]])));
    const chunkSize = 12_000, parts = Math.ceil(review.length / chunkSize);
    for (let part = 0; part < parts; part++) console.log('QA_REVIEW_JSON ' + JSON.stringify({
      suite: 'wolf', sourceCommit: report.sourceCommit, part, parts, characters: review.length,
      text: review.slice(part * chunkSize, (part + 1) * chunkSize),
    }));
  }
}
