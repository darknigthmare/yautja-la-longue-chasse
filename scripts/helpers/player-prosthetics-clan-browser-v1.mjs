import assert from 'node:assert/strict';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

/** Compare the complete clinical result, not just its balance and receipt count.
 * Travel/play time and the general save timestamp can change after treatment;
 * the medical dossier and these stable campaign/profile values cannot. */
export function comparePlayerMedicalReloadV1(expected, actual) {
  const snapshot = save => ({
    ownerCreatedAt: save?.createdAt,
    profile: save?.profile && {
      clanMarks: save.profile.clanMarks,
      honor: save.profile.honor,
      rankId: save.profile.rankId,
      acquiredRankIdV166: save.profile.acquiredRankIdV166,
    },
    prostheticsV1: save?.prostheticsV1,
  });
  const before = snapshot(expected), after = snapshot(actual);
  return {
    passed: !!before.ownerCreatedAt && !!before.profile && !!before.prostheticsV1 && isDeepStrictEqual(after, before),
    expected: before,
    actual: after,
  };
}

/** The native loader runs six workers, each with its own image deadline. A
 * batch of 76 images can legitimately exceed the generic 45-second UI wait.
 * This budget belongs only to that loader; neither movement nor CI deadlines
 * change. The absolute deadline is never restarted by a progress update. */
export function clanMotionLoadBudgetV1(total, concurrency, imageTimeoutMs) {
  assert(Number.isSafeInteger(total) && total > 0, 'native animation count must be positive');
  assert(Number.isSafeInteger(concurrency) && concurrency > 0, 'native animation concurrency must be positive');
  assert(Number.isSafeInteger(imageTimeoutMs) && imageTimeoutMs > 0, 'native image timeout must be positive');
  return Math.min(300_000, Math.ceil(total / concurrency) * imageTimeoutMs + 15_000);
}

/** Observe original DOM only. A complete counter alone never authorizes
 * movement: the native gate must leave and the actor's sprite must be decoded
 * and painted. Native errors/retry controls fail this run without retrying. */
export async function waitForClanMotionReadyV1({ read, concurrency, imageTimeoutMs,
  observations, onProgress = () => {}, now = () => performance.now(), pause }) {
  const started = now();
  let total = null, budgetMs = clanMotionLoadBudgetV1(1, concurrency, imageTimeoutMs);
  let previous = null;
  for (;;) {
    const observed = await read();
    const elapsedMs = Math.max(0, Math.round(now() - started));
    if (Number.isSafeInteger(observed.total) && observed.total > 0) {
      total = Math.max(total ?? 0, observed.total);
      budgetMs = clanMotionLoadBudgetV1(total, concurrency, imageTimeoutMs);
    }
    const nativeError = observed.error === true || observed.retry === true;
    const ready = observed.gate === false && observed.spriteReady === true;
    const state = nativeError ? 'native-error' : elapsedMs > budgetMs ? 'timeout' : ready ? 'ready'
      : elapsedMs >= budgetMs ? 'timeout' : 'loading';
    const sample = { state, elapsedMs, budgetMs, loaded: observed.loaded ?? null,
      total, gate: observed.gate, spriteReady: observed.spriteReady, message: observed.message ?? '' };
    if (!previous || state !== previous.state || sample.loaded !== previous.loaded || total !== previous.total ||
      sample.gate !== previous.gate || sample.spriteReady !== previous.spriteReady || elapsedMs - previous.elapsedMs >= 5_000) {
      observations.push(sample); onProgress(sample); previous = sample;
    }
    assert(!nativeError, `native clan animations reported an error or retry control: ${sample.message}`);
    assert(state !== 'timeout', `native clan animations incomplete after ${budgetMs}ms: ${JSON.stringify(sample)}`);
    if (ready) return sample;
    await pause(Math.min(250, budgetMs - elapsedMs));
  }
}

export const fixtureExports = `
export {migrateLegacyCampaignSlot,saveCampaignCheckpoint,loadCampaignSlots} from './app/game/systems/campaignSlots';
export {HOMEWORLD_BUILDINGS_V77,createHomeworldWorldActorV77} from './app/game/systems/homeworldWorldV77';
export {homeworldInteriorForBuildingV64,nearestHomeworldInteriorTargetV64} from './app/game/systems/homeworldInteriorsV64';
export {createHomeworldCheckpointV77,resolveHomeworldLocationV77} from './app/game/systems/homeworldLocationV77';
export {homeworldBuildingDoorwayV64} from './app/game/systems/homeworldGeometryV64';
export {homeworldInteriorRouteV112} from './app/game/systems/homeworldInteriorNavigationV112';
export {NATIVE_IMAGE_CONCURRENCY_V94,NATIVE_IMAGE_TIMEOUT_MS_V94} from './app/game/systems/nativeImagePreloadV94';
`;

function memoryStorage() {
  const values = new Map();
  return { values, get length() { return values.size; }, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key),
    key: index => [...values.keys()][index] ?? null };
}

/** A second declared campaign, with a native manual checkpoint at the interior
 * entrance. No callback, React state, actor position or service is injected
 * after launch; all walking, contact, treatment and writes use the real UI. */
export async function runClanMedicalQa({ browser, origin, q, check, report, output, screenshots = true }) {
  const declared = q.defaultSave('2026-12-08T12:00:00.000Z');
  declared.profile.hunterName = 'Clan reconstruction QA';
  declared.profile.clanMarks = 80; declared.settings.masterVolume = 0;
  const room = q.homeworldInteriorForBuildingV64('clan-lodge');
  const building = q.HOMEWORLD_BUILDINGS_V77.find(item => item.id === 'clan-lodge');
  assert(room && building, 'native clan room exists');
  const actor = { ...q.createHomeworldWorldActorV77(), ...room.spawn };
  const exterior = { ...q.createHomeworldWorldActorV77(), ...q.homeworldBuildingDoorwayV64(building).approach };
  declared.homeworld.locationV77 = q.createHomeworldCheckpointV77(declared.createdAt, building.levelId, actor, 'clan-lodge', exterior);
  assert.equal(q.resolveHomeworldLocationV77(declared.homeworld.locationV77, declared.createdAt).restored, true);
  const trauma = q.playerTraumaFromFailedHuntV1({ missionId: 'jungle-vey', outcome: 'failed', secondWindUsed: true,
    completedAt: '2026-12-08T12:10:00.000Z' }, 'declared-clan-browser-fixture');
  declared.prostheticsV1 = q.recordPlayerSevereInjuryV1(undefined, declared.createdAt, trauma,
    { confirmedSevere: true, protectedEncounter: false }).state;
  const initial = q.normalizeSave(declared);
  assert(q.parseSaveImport(JSON.stringify(initial)).save, 'declared clan campaign is valid');
  const storage = memoryStorage(); storage.setItem(q.SAVE_STORAGE_KEY, JSON.stringify(initial));
  const migrated = await q.migrateLegacyCampaignSlot(storage);
  assert.equal(migrated.ok, true, migrated.message);
  const slot = q.loadCampaignSlots(storage).slots.find(item => item.id === migrated.slotId);
  const saved = await q.saveCampaignCheckpoint(migrated.slotId,
    { kind: 'manual', index: 1, expectedRevision: slot.revision, location: 'homeworld' }, storage);
  assert.equal(saved.ok, true, saved.message);
  assert.equal(saved.checkpoint.resumeLocation, 'homeworld');
  const fixture = { owner: initial.createdAt, location: 'clan-lodge', spawn: room.spawn,
    marks: initial.profile.clanMarks, honor: initial.profile.honor, source: 'declared independent campaign; actual native checkpoint builder' };
  report.clanFixture = fixture;
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
  let clan;
  try {
    clan = await context.newPage(); clan.setDefaultTimeout(45000);
    clan.on('pageerror', error => report.errors.push('clan: ' + error.message));
    clan.on('response', response => {
      if (response.status() === 404 && /\/game\//.test(response.url())) report.missingAssets.push(new URL(response.url()).pathname);
    });
    await clan.addInitScript(entries => {
      if (!sessionStorage.getItem('medical-clan-fixture-loaded')) {
        for (const [key, value] of entries) localStorage.setItem(key, value);
        sessionStorage.setItem('medical-clan-fixture-loaded', 'true');
      }
    }, [...storage.values]);
    await clan.goto(origin, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await clan.locator('[data-campaign-menu="main"]').waitFor();
    await clan.locator('[data-menu-section="campaign"]').click();
    await clan.locator('[data-menu-action="continue"]').click();
    const hub = clan.locator('[data-homeworld-hub][data-homeworld-interior-id="clan-lodge"]');
    await hub.waitFor(); await clan.bringToFront();
    check('Clan: actual GameClient restores the declared interior entrance', await hub.isVisible(), fixture);
    const viewport = clan.locator('[data-homeworld-viewport]');
    // Let the entire native queue finish within its own bounded worker budget.
    // A DOM actor behind the loading gate is not proof of available movement.
    report.clanAnimationStartup = [];
    await waitForClanMotionReadyV1({
      concurrency: q.NATIVE_IMAGE_CONCURRENCY_V94, imageTimeoutMs: q.NATIVE_IMAGE_TIMEOUT_MS_V94,
      observations: report.clanAnimationStartup,
      onProgress: sample => console.log('Clan native animations: ' + JSON.stringify(sample)),
      pause: ms => clan.waitForTimeout(ms),
      read: () => clan.evaluate(() => {
        const gate = document.querySelector('[data-homeworld-motion-loading-v74]');
        const message = gate?.textContent ?? '';
        const counts = /Animations\s*:\s*(\d+)\s*\/\s*(\d+)/.exec(message);
        const actor = document.querySelector('[data-homeworld-actor]');
        // The native actor is a 0×0 ground anchor. Its painted descendant,
        // rather than that intentional empty socket, must be visible/decoded.
        const sprite = !!actor && [...actor.querySelectorAll('img')].some(image => {
          const box = image.getBoundingClientRect();
          return image.complete && image.naturalWidth > 0 && box.width > 0 && box.height > 0 &&
            getComputedStyle(image).visibility !== 'hidden';
        });
        return { gate: !!gate, spriteReady: sprite, message,
          error: gate?.getAttribute('role') === 'alert',
          retry: !!gate && [...gate.querySelectorAll('button')].some(button => button.textContent?.trim() === 'Réessayer les animations'),
          loaded: counts ? Number(counts[1]) : null, total: counts ? Number(counts[2]) : null };
      }),
    });
    check('Clan: original animation loading completes before avatar movement',
      report.clanAnimationStartup.at(-1)?.state === 'ready', report.clanAnimationStartup);
    const position = () => clan.evaluate(() => {
      const element = document.querySelector('[data-homeworld-actor]');
      if (!element) throw new Error('The native clan actor is absent');
      return { x: Number(element.dataset.x), y: Number(element.dataset.y) };
    });
    const entry = await position();
    check('Clan: the physician has not been reached by fixture injection',
      q.nearestHomeworldInteriorTargetV64(room, entry)?.pointId !== 'medbay-service', entry);
    const walk = async (targetId, detours = 0) => {
      const route = q.homeworldInteriorRouteV112(room, await position(), targetId);
      assert.equal(route.status, 'reachable', `native route to ${targetId}`);
      await viewport.focus();
      for (const target of route.points.slice(1)) {
        let stagnant = 0;
        for (let step = 0; step < 300; step++) {
          const before = await position(), dx = target.x - before.x, dy = target.y - before.y;
          if (Math.hypot(dx, dy) < 7) break;
          const keys = [];
          if (Math.abs(dx) >= 4) keys.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
          if (Math.abs(dy) >= 4) keys.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
          for (const key of keys) await clan.keyboard.down(key);
          await clan.waitForTimeout(35);
          for (const key of keys) await clan.keyboard.up(key);
          const after = await position();
          stagnant = Math.hypot(after.x - before.x, after.y - before.y) < .5 ? stagnant + 1 : 0;
          if (stagnant >= 35) {
            const state = await clan.evaluate(() => ({ focused: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName,
              dialogs: [...document.querySelectorAll('[role=dialog]')].map(node => node.getAttribute('aria-label') ?? node.textContent?.slice(0, 60)),
              loading: !!document.querySelector('[data-homeworld-motion-loading-v74]'), visibility: document.visibilityState }));
            // One long image carries the avatar past a turn, against a corner: a player looks again and walks around it.
            // A place that is really blocked still fails, after three routes planned from where the avatar stands.
            report.clanDetours = [...(report.clanDetours ?? []), { targetId, ...after, target, keys, ...state }];
            if (detours < 3) return walk(targetId, detours + 1);
            assert.fail(`native movement blocked before ${targetId}: ${JSON.stringify({ ...after, target, keys, ...state })}`);
          }
          assert(step < 299, `native route timeout to ${targetId}`);
        }
      }
      return position();
    };
    report.clanStation = await walk('medbay-service');
    check('Clan: keyboard walking reaches the actual medical point',
      q.nearestHomeworldInteriorTargetV64(room, report.clanStation)?.pointId === 'medbay-service', report.clanStation);
    await clan.locator('[data-homeworld-interior-target="point"]').click();
    await clan.getByRole('button', { name: 'Accéder au service', exact: true }).click();
    const workshop = clan.locator('[data-player-prosthetics-workshop="v1"]');
    await workshop.waitFor();
    check('Clan: native dialogue opens the reconstruction station',
      await workshop.getByText('Maison des soins · chambre de reconstruction', { exact: true }).isVisible());
    await workshop.getByRole('button', { name: /Tronc/ }).click();
    await workshop.getByRole('button', { name: 'Restaurer les fonctions · gratuit', exact: true }).click();
    await clan.waitForFunction(key => JSON.parse(localStorage.getItem(key)).prostheticsV1.limbs.torso.condition === 'sound', q.SAVE_STORAGE_KEY);
    const disk = () => clan.evaluate(key => JSON.parse(localStorage.getItem(key)), q.SAVE_STORAGE_KEY);
    const treated = await disk();
    check('Clan: restorative treatment is free and written at the observed station',
      treated.profile.clanMarks === fixture.marks && treated.profile.honor === fixture.honor &&
      treated.prostheticsV1.receipts.at(-1).locationId === 'clan-lodge');
    await workshop.getByRole('button', { name: /Bras gauche/ }).click();
    await workshop.getByRole('checkbox', { name: 'Je choisis cette transformation et accepte ses conséquences.', exact: true }).check();
    const elective = workshop.getByRole('button', { name: 'Poser · 40 marques', exact: true });
    check('Clan: a healthy limb can receive the actual elective operation', await elective.isEnabled());
    await elective.click();
    await clan.waitForFunction(key => JSON.parse(localStorage.getItem(key)).profile.clanMarks === 40, q.SAVE_STORAGE_KEY);
    const transformed = await disk();
    check('Clan: elective operation and payment share one saved result',
      transformed.prostheticsV1.receipts.length === treated.prostheticsV1.receipts.length + 1 &&
      transformed.prostheticsV1.limbs['left-arm']?.prosthesis?.reason === 'elective' &&
      transformed.profile.honor === fixture.honor, transformed.prostheticsV1);
    if (screenshots) await clan.screenshot({ path: path.join(output, 'clan-reconstruction.png'), fullPage: true });
    // The modal suspends movement. Leave using its real back control, then walk
    // away. There is intentionally no fabricated remote service callback.
    await clan.getByRole('button', { name: /Retour à la cité/ }).first().click();
    await workshop.waitFor({ state: 'hidden' });
    const away = await walk('exit');
    check('Clan: leaving the station removes the medical UI',
      q.nearestHomeworldInteriorTargetV64(room, away)?.kind === 'exit' && await workshop.count() === 0, away);
    report.clanRemoteRefusalScope = 'Observed: no medical UI away from its physical point. Transaction refusal outside a place remains covered by domain tests; no remote callback was injected.';
    await clan.reload({ waitUntil: 'domcontentloaded' });
    await clan.locator('[data-campaign-menu="main"]').waitFor();
    const reloaded = await disk();
    const reloadComparison = comparePlayerMedicalReloadV1(transformed, reloaded);
    check('Clan: treatment and elective receipt survive full reload',
      reloadComparison.passed, reloadComparison);
  } catch (error) {
    report.clanFailure = error.message;
    if (clan) {
      report.clanBody = (await clan.locator('body').innerText().catch(() => '')).slice(0, 10000);
      if (screenshots) await clan.screenshot({ path: path.join(output, 'clan-failure.png'), fullPage: true }).catch(() => {});
    }
    throw error;
  } finally { await context.close(); }
}
