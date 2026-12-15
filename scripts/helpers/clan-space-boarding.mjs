import assert from 'node:assert/strict';

// The existing HuntCanvas QA hook only supplies observations. All movement,
// interactions, retries and final confirmation use the same controls as the player.
function observeHunt(canvas) {
  const state = canvas.__huntQaState;
  if (!state) return null;
  const { player, boss, trophyRitual, boardingReturnV13: boarding, world } = state;
  const center = actor => actor.x + actor.width / 2;
  const x = center(player);
  const distance = actor => Math.abs(center(actor) - x);
  const enemies = [...state.enemies, boss].filter(actor => actor.active && actor.alive)
    .sort((a, b) => distance(a) - distance(b));
  const purge = state.bossMechanics.missionId === 'volcano-bad-blood' &&
    state.bossMechanics.purgeSeconds != null && !state.bossMechanics.purgeResolved;
  const interact = purge ? state.purgeConsoleNodes.find(node => !node.recovered)
    : state.phase === 'target' ? state.recoveryNodes.find(node => !node.recovered) : null;
  const target = state.scanNodes.find(node => !node.scanned);
  const returning = boarding?.phase === 'return';
  let destination = returning ? state.insertion.origin.x
    : interact?.x ?? target?.x ?? (state.phase === 'extraction' ? world.extraction.x :
      state.phase === 'trophy' || boss.active ? center(boss) : center(enemies[0] ?? boss));
  // A jump can miss a floor switch. Backtrack to its plate instead of
  // jumping indefinitely against the sealed bulkhead.
  const terrain = state.customLevel?.terrain?.primitives ?? [];
  const sealed = terrain.filter(p => p.kind === 'sealed-door' &&
    state.customTerrainV1?.state.openedAt[p.id] === undefined &&
    (center(p) - x) * (center(p) - destination) <= 0)
    .sort((a, b) => distance(a) - distance(b))[0];
  const plate = sealed && terrain.find(p => p.kind === 'pressure-plate' && p.id === sealed.plateId);
  if (plate) destination = center(plate);
  const withinReach = (node, radius) => Math.hypot(x - node.x, player.y + player.height / 2 - node.y) <= radius;
  const ready = !plate && !returning && interact && withinReach(interact, purge ? 110 : 105);
  const enemy = enemies.find(actor => Math.abs(actor.y + actor.height - player.y - player.height) < 115);
  const ritual = trophyRitual?.phase === 'cue' && trophyRitual.status === 'active' ? trophyRitual : null;
  return {
    phase: boarding?.phase ?? state.phase, elapsed: state.elapsed, x, destination,
    floor: player.grounded && !player.climbing && Math.abs(player.y + player.height - world.floorY) <= 3,
    stationary: Math.abs(player.velocityX) < 1 && Math.abs(player.velocityY) < 1,
    health: player.health, maximum: player.maxHealth, facing: player.facing,
    healing: !!player.medicompTreatment && !player.medicompTreatment.interrupted,
    canHeal: player.grounded && !player.climbing && player.melee.phase === 'idle' &&
      player.melee.defensePhase === 'neutral' && (player.medicompTreatment?.phase === 'application' ||
        player.medicomps > 0 && player.healCooldown <= 0),
    enemy: enemy && center(enemy), enemyId: enemy?.id, enemyHealth: enemy?.health,
    unstudied: enemy === boss && !boss.scanned,
    paused: state.paused, plate: plate?.id, purge, ready: !!ready,
    scan: state.scanNodes.some(n => !n.scanned && withinReach(n, 430)) ||
      enemies.some(e => !e.scanned && withinReach({ x: center(e), y: e.y + e.height / 2 }, 470)),
    ritual: !!state.trophyExtracting, cue: ritual?.sequence[ritual.cueIndex], index: ritual && [ritual.cueIndex, ritual.mistakes].join('/'), cueSeconds: ritual?.cueElapsedSeconds,
    captive: returning && state.boardingCaptivesV10?.some(actor => actor.status === 'restrained' && distance(actor) < 80),
  };
}

// The opening preserves a focus-loss pause. Wait for either a simulation
// tick or the real pause dialog, and use the same explicit resume as a player.
async function waitForBoardingInput(page, canvas) {
  if (!await page.evaluate(() => document.hasFocus())) await page.bringToFront();
  await page.waitForFunction(node => {
    const state = node.__huntQaState;
    return (state?.elapsed > 0 && !state.paused) ||
      document.querySelector('[role="dialog"][aria-labelledby="hunt-pause-title"]') !== null;
  }, canvas);
  const pause = page.locator('[role="dialog"][aria-labelledby="hunt-pause-title"]');
  if (await pause.isVisible()) {
    await pause.getByRole('button', { name: 'Reprendre', exact: true }).click();
    await pause.waitFor({ state: 'hidden' });
  }
  await page.waitForFunction(node => node.__huntQaState?.elapsed > 0 && !node.__huntQaState.paused, canvas);
}

async function driveHunt(page, scene, beforeDecision) {
  const hunt = scene.locator('[data-hunt-native-x]');
  const canvas = hunt.locator('canvas.hunt-canvas');
  const held = new Set();
  const hold = async (code, down) => {
    if (down === held.has(code)) return;
    if (down) { await page.keyboard.down(code); held.add(code); }
    else { await page.keyboard.up(code); held.delete(code); }
  };
  const release = async () => { for (const code of held) await hold(code, false); };
  const controls = { left: 'KeyQ', right: 'KeyD', interact: 'KeyE', melee: 'KeyJ' };
  // Headed software rendering can take four wall seconds for one second
  // on deck. Allow the same three checkpoint retries and physical walk back.
  const phases = [], deadline = Date.now() + 16 * 60_000;
  let nextScan = 0, nextUse = 0, nextHit = 0, nextHeal = 0, cue, previous, retries = 0;
  let lastMovement = 0, lastContact = 0;
  if (!await scene.locator('[data-ship-boarding-v1="decision"]').count()) await hunt.focus();
  try {
    while (Date.now() < deadline) {
      const s = await canvas.evaluate(observeHunt);
      assert.ok(s, 'HuntCanvas observation unavailable');
      if (phases.at(-1)?.phase !== s.phase) {
        phases.push({ phase: s.phase, x: s.x, elapsed: s.elapsed });
        console.log('BOARDING', s.phase, Math.round(s.x), Math.round(s.elapsed));
      }
      if (s.phase === 'decision') {
        await release();
        await beforeDecision();
        await scene.locator('[data-boarding-departure="claim"]').click();
        await scene.locator('[data-boarding-native-hud-v13]').waitFor();
        await hunt.focus();
        continue;
      }
      if (s.phase === 'dead' && retries < 3) {
        await release();
        await scene.getByRole('button', { name: /^(Réessayer|Reprendre au relais)$/ }).click();
        retries++;
        previous = cue = undefined;
        nextScan = nextUse = nextHit = nextHeal = lastMovement = lastContact = 0;
        await hunt.focus();
        continue;
      }
      assert.ok(!['dead', 'finished'].includes(s.phase), 'Boarding ended before a safe return');
      if (s.paused) {
        await release();
        const pause = page.locator('[role="dialog"][aria-labelledby="hunt-pause-title"]');
        if (await pause.isVisible()) {
          await page.bringToFront();
          await pause.getByRole('button', { name: 'Reprendre', exact: true }).click();
          await pause.waitFor({ state: 'hidden' });
          await hunt.focus();
        } else await page.waitForTimeout(100);
        continue;
      }
      if (s.ritual) {
        await release();
        if (s.cue && s.index !== cue && s.cueSeconds >= .45) {
          await page.keyboard.press(controls[s.cue]);
          cue = s.index;
        }
        await page.waitForTimeout(40);
        continue;
      }
      cue = undefined;
      const gap = s.destination - s.x;
      if (s.phase === 'return' && !s.plate && Math.abs(gap) <= 95 && s.floor) {
        await release();
        if (!s.stationary) { await page.waitForTimeout(45); continue; }
        assert.ok(phases.some(item => item.phase === 'decision'), 'Boarding decision never observed');
        return { phases, retries };
      }
      const close = s.enemy != null && Math.abs(s.enemy - s.x) < 95;
      // A treatment needs neutral input until it finishes or is interrupted.
      if (s.healing || (!close && !s.purge && s.canHeal && s.health < s.maximum * .55 && s.elapsed >= nextHeal)) {
        await release();
        if (!s.healing) { await page.keyboard.press('KeyH'); nextHeal = s.elapsed + .5; }
        await page.waitForTimeout(75);
        continue;
      }
      if (!close || s.enemyId !== previous?.enemyId || s.enemyHealth !== previous?.enemyHealth) lastContact = s.elapsed;
      const blocked = close && s.elapsed - lastContact > 1.4;
      const pursue = close && !s.plate && !s.purge && !s.ready;
      const direction = pursue
        ? (!blocked && Math.sign(s.enemy - s.x) === s.facing ? 0 : Math.sign(s.enemy - s.x))
        : s.ready || Math.abs(gap) < 25 ? 0 : Math.sign(gap);
      await hold('KeyD', direction > 0);
      await hold('KeyQ', direction < 0);
      if (!direction || !previous || Math.abs(s.x - previous.x) > 2) lastMovement = s.elapsed;
      if (direction && (s.elapsed - lastMovement > .65 || (pursue && blocked))) {
        lastContact = s.elapsed;
        await page.keyboard.press('Space', { delay: 240 });
        lastMovement = s.elapsed;
      }
      if (s.scan && s.elapsed >= nextScan) {
        await page.keyboard.press('KeyV'); nextScan = s.elapsed + 1;
      }
      if (close && !s.unstudied && s.elapsed >= nextHit) {
        await page.keyboard.press('KeyJ'); nextHit = s.elapsed + .25;
      }
      if ((s.captive || s.ready || !s.plate && ['trophy', 'extraction'].includes(s.phase) && Math.abs(gap) < 68)
          && s.elapsed >= nextUse) {
        await page.keyboard.press('KeyE'); nextUse = s.elapsed + .3;
      }
      previous = s;
      await page.waitForTimeout(45);
    }
    assert.fail('Timed out playing native boarding: ' + JSON.stringify({ phases, previous }));
  } finally { await release(); }
}

async function holdIntent(page, scene, intent, until) {
  const button = scene.locator('[data-native-intent="' + intent + '"]');
  await button.focus();
  await page.keyboard.down('Enter');
  try { await until.waitFor({ timeout: 40_000 }); }
  finally { await page.keyboard.up('Enter'); }
}

export async function completeBoardingAttack({ page, scene, canvas, unchanged, touch = false }) {
  const activate = button => touch ? button.tap() : button.click();
  const journey = await driveHunt(page, scene, unchanged);
  assert.ok(await canvas.evaluate(node => node.isConnected), 'Return must keep the outbound HuntCanvas');
  await canvas.dispose();
  const hud = scene.locator('[data-boarding-native-hud-v13]');
  await hud.locator('[data-bearing="here"]').waitFor();
  const passengers = hud.locator('details');
  if (await passengers.count()) {
    if (!await passengers.evaluate(node => node.open)) await passengers.locator('summary').click();
    const leave = passengers.getByRole('button', { name: /Laisser les captifs/ });
    // Try to embark any rescued passenger first. Explicitly record anyone
    // still stranded instead of assuming that reaching the hatch extracted them.
    if (await leave.isVisible()) {
      const interact = hud.locator('[data-native-intent="interact"]');
      await interact.focus();
      await page.keyboard.down('Enter');
      try { await leave.waitFor({ state: 'hidden', timeout: 5_000 }); }
      catch (error) { if (error.name !== 'TimeoutError') throw error; }
      finally { await page.keyboard.up('Enter'); }
    }
    if (await leave.isVisible()) {
      await leave.click();
      await hud.getByRole('button', { name: 'Confirmer cet abandon' }).click();
    }
  }
  if (!await hud.locator('[data-native-intent="thrust"]').isVisible()) {
    await holdIntent(page, scene, 'interact', hud.locator('[data-native-intent="thrust"]'));
  }
  const departure = scene.locator('[data-ship-boarding-v1="departure"][data-ship-fate="prize"]');
  await holdIntent(page, scene, 'thrust', departure);
  await unchanged();
  await activate(departure.locator('[data-boarding-cinematic-continue]'));
  const debrief = scene.locator('[data-ship-boarding-v1="debrief"][data-outcome="captured"]');
  await debrief.waitFor();
  await unchanged();
  return { journey, debrief };
}

export async function playClanBoarding({ page, domain, stored, touch = false, onDebrief }) {
  const before = await stored(), operations = before.clanShipOperations;
  const { kind, history } = operations.spaceEncounter;
  const board = page.locator('[data-clan-space-order="board"]');
  const scene = page.locator('[data-direct-boarding="' + kind + '"]');
  const briefing = scene.locator('[data-ship-boarding-v1="briefing"][data-direction="attack"]');
  const activate = button => touch ? button.tap() : button.click();
  const unchanged = async () => {
    const current = await stored();
    assert.deepEqual(current.clanShipOperations, operations, 'No boarding order before the report is confirmed');
    assert.equal(current.profile.clanMarks, before.profile.clanMarks);
  };
  const seed = domain.spaceBattleSeedFromTextV1([operations.ownerCreatedAt,
    operations.activeContract.contractId, operations.revision].join(':'));
  const shipClass = domain.createSpaceBattleStateV1(seed).enemy.classId;
  const expected = 'ship-boarding-attack-' + shipClass + '-' + seed.toString(16);
  assert.ok(await board.isEnabled());
  await activate(board);
  await briefing.waitFor({ timeout: 90_000 });
  const liveController = page.locator('[data-clan-operations][data-clan-realtime]');
  assert.equal(await liveController.count(), 1, 'The clan must yield menu and checkpoint control while aboard');
  assert.ok((await briefing.getAttribute('data-level-id')).startsWith(expected));
  assert.equal(await page.locator('[data-space-boarding-turn],[data-space-boarding-action]').count(), 0);
  await unchanged();
  await activate(briefing.locator('[data-ship-boarding-exit]'));
  await scene.waitFor({ state: 'detached' });
  assert.equal(await liveController.count(), 0, 'Closing the briefing must restore periodic checkpoints');
  await unchanged();
  await page.waitForFunction(() => document.activeElement?.getAttribute('data-clan-space-order') === 'board');

  await activate(board);
  await activate(briefing.locator('[data-boarding-approach="stealth"]'));
  const levelId = await briefing.getAttribute('data-level-id');
  assert.ok(levelId.startsWith(expected + '-stealth'));
  await activate(briefing.locator('[data-ship-boarding-start]'));
  const hunt = scene.locator('[data-ship-boarding-v1="hunt"][data-boarding-native-v13="true"]');
  await hunt.waitFor({ timeout: 90_000 });
  assert.equal(await hunt.getAttribute('data-level-id'), levelId);
  const start = page.locator('[data-mission-opening-v78]').getByRole('button', { name: 'Commencer la chasse', exact: true });
  await start.waitFor({ timeout: 120_000 });
  await activate(start);
  const canvas = await hunt.locator('canvas.hunt-canvas').elementHandle();
  await waitForBoardingInput(page, canvas);
  assert.equal(await liveController.count(), 1, 'The hunt must retain controls after the briefing');
  assert.equal(await hunt.locator('[data-hunt-native-x]').getAttribute('data-hunt-first-person-v1'), 'classic');
  await unchanged();
  const { journey, debrief } = await completeBoardingAttack({ page, scene, canvas, unchanged, touch });
  if (onDebrief) await onDebrief();
  await activate(debrief.locator('[data-ship-boarding-continue]'));
  await scene.waitFor({ state: 'detached' });
  const after = await stored();
  assert.equal(after.clanShipOperations.revision, operations.revision + 1);
  assert.deepEqual(after.clanShipOperations.spaceEncounter.history, [...history, 'board']);
  if (kind === 'recovery') {
    assert.equal(after.profile.clanMarks, before.profile.clanMarks, 'Only extraction pays the recovery reward');
    assert.equal(after.clanShipOperations.spaceEncounter.objectiveProgress, 2);
  }
  return { after, journey: { ...journey, kind, touch, levelId, beforeRevision: operations.revision,
    afterRevision: after.clanShipOperations.revision, beforeTurn: operations.spaceEncounter.turn,
    afterTurn: after.clanShipOperations.spaceEncounter.turn, objectiveReturnedThroughNativeCallback: true } };
}

/** The opening and pause overlays are portals, while the physical return
 * stays in the original hunt. Observations never move an actor. */
export async function playBoardingWithdrawal({ page, scene, direction, shot, standalone = false }) {
  const held = async (key, wait) => {
    await page.keyboard.down(key);
    try { await wait(); } finally { await page.keyboard.up(key); }
  };
  await scene.locator('[data-ship-boarding-start]').click();
  const field = scene.locator('[data-hunt-native-x]');
  await page.locator('[data-mission-opening-v78]').getByRole('button', { name: 'Commencer la chasse', exact: true })
    .click({ timeout: 120_000 });
  const canvas = await field.locator('canvas.hunt-canvas').elementHandle();
  try {
    await waitForBoardingInput(page, canvas);
    await field.focus();
    const reach = (key, offset) => held(key, () => page.waitForFunction(({ node, offset }) => {
      const { player, insertion } = node.__huntQaState;
      const dx = player.x + player.width / 2 - insertion.origin.x;
      return offset > 95 ? dx >= offset : Math.abs(dx) <= offset && player.grounded;
    }, { node: canvas, offset }));
    await shot(standalone ? '02-insertion' : '03-boarding-level');
    await reach('ArrowRight', 125);
    await page.keyboard.press('Space', { delay: 180 });
    await reach('ArrowRight', 245);
    await page.keyboard.press('KeyJ');
    await shot(standalone ? '03-corridor-strike' : '04-boarding-fight');
    if (standalone) {
      await page.keyboard.press('KeyC');
      await reach('ArrowRight', 360);
      await shot('04-cloak-advance');
      await reach('ArrowRight', 480);
      await page.keyboard.press('KeyK');
      await shot('05-deeper');
    }
    await page.keyboard.press('Escape');
    const pause = page.locator('[role="dialog"][aria-labelledby="hunt-pause-title"]');
    await pause.waitFor();
    if (standalone) await shot('06-pause');
    const pauseButtons = await pause.getByRole('button').allInnerTexts();
    await pause.getByRole('button', { name: /Décrocher et regagner le sas/ }).click();
    if (direction === 'attack') {
      await scene.getByRole('button', { name: 'Retraite physique vers le sas' }).click();
      const hud = scene.locator('[data-boarding-native-hud-v13]');
      await hud.locator('[data-bearing="left"]').waitFor();
      assert.ok(await canvas.evaluate(node => node.isConnected), 'The outbound hunt must survive the decision');
      await field.focus();
      await reach('ArrowLeft', 35);
      await page.waitForFunction(node => {
        const { player, world } = node.__huntQaState;
        return player.grounded && !player.climbing && Math.abs(player.velocityX) < 1 &&
          Math.abs(player.y + player.height - world.floorY) <= 3;
      }, canvas);
      await hud.locator('[data-bearing="here"]').waitFor();
      const group = hud.locator('details');
      if (await group.count()) {
        if (!await group.evaluate(node => node.open)) await group.locator('summary').click();
        for (const name of [/Laisser les acolytes restants/, /Laisser les captifs restants/]) {
          const leave = group.getByRole('button', { name });
          if (!await leave.isVisible()) continue;
          await leave.click();
          await hud.getByRole('button', { name: 'Confirmer cet abandon' }).click();
          await leave.waitFor({ state: 'hidden' });
        }
      }
      // Hold the actual bound key without relying on keyboard auto-repeat.
      await field.focus();
      await held('KeyE', () => hud.locator('[data-native-intent="thrust"]').waitFor());
      await holdIntent(page, scene, 'thrust', scene.locator('[data-boarding-cinematic-continue]'));
      await scene.locator('[data-boarding-cinematic-continue]').click();
    }
    const outcome = direction === 'attack' ? 'withdrawn' : 'lost';
    await scene.locator('[data-ship-boarding-v1="debrief"][data-outcome="' + outcome + '"]').waitFor();
    return { pauseButtons, outcome };
  } finally {
    await canvas.dispose();
  }
}
