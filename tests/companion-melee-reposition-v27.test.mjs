import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const insertion = qa.load('app/game/systems/huntInsertion.ts');
const worlds = qa.load('app/game/systems/worldBlueprints.ts');
const kits = qa.load('app/game/systems/companionCloseCombatV27.ts');
const planning = qa.load('app/game/systems/companionMeleeRepositionV27.ts');
const copy = value => JSON.parse(JSON.stringify(value));
const intersects = (a, b) => a.x < b.x + b.width - 1e-6 && a.x + a.width > b.x + 1e-6 &&
  a.y < b.y + b.height - 1e-6 && a.y + a.height > b.y + 1e-6;
const solid = (id, x, y, width, height) => ({ id, x, y, width, height, collision: 'solid',
  material: 'stone', routeId: 'ground', noiseMultiplier: 1, trackPersistence: 1 });

function fixture(direction = 1, order = 'follow') {
  const world = { ...worlds.worldBlueprintFor('jungle-vey'), platforms: [], hazards: [], covers: [], climbables: [] };
  const state = insertion.createHuntInsertion({ version: 1, method: 'ship', team: 'triad' }, 'v27-reposition', world);
  const [actor, partner] = state.companions;
  Object.assign(actor, { x: 500, y: world.floorY - actor.height, order, attackCooldown: 0 });
  Object.assign(partner, { x: 1900, order: 'hold', status: 'extracted' });
  const player = { x: 570, y: world.floorY - 112, width: 64, height: 112, facing: direction };
  const enemy = { id: 'screened', x: 630, y: world.floorY - 112, width: 64, height: 112,
    active: true, alive: true, boss: false, pendingAttackId: 'live-attack', pendingAttackTargetId: 'hunter' };
  if (direction === -1) for (const body of [actor, player, enemy]) body.x = 1200 - body.x - body.width;
  const input = { delta: 1 / 60, elapsed: 1, world, player, enemies: [enemy], extracting: false,
    enemyBrains: { screened: { mode: 'engage', lostContactSeconds: 0 } }, covers: [] };
  return { state, actor, partner, player, enemy, world, input };
}

function tick(t, delta = 1 / 60) {
  const oldX = t.actor.x;
  t.input.delta = delta; t.input.elapsed += delta;
  const hits = insertion.stepHuntCompanions(t.state, t.input);
  assert.ok(Math.abs(t.actor.x - oldX) <= 400 * Math.min(.1, delta) + 1e-6,
    'every displacement remains bounded by the existing physical speed');
  return hits.filter(hit => hit.memberId === t.actor.id);
}

function reachFlight(t, ready = () => !t.actor.grounded) {
  for (let frame = 0; frame < 300 && !ready(); frame += 1) tick(t);
  assert.ok(ready(), 'the expected flight phase must be reached within a bounded simulation');
}

test('V27.3 screened follow performs a short real retreat and safe jump in both directions', () => {
  for (const direction of [1, -1]) for (const steps of [[1 / 60], [.1], [1 / 30, .1, 1 / 120]]) {
    const t = fixture(direction), startX = t.actor.x, keys = Object.keys(t.actor).sort();
    let retreated = false, airborne = false, hit;
    for (let frame = 0; frame < 300 && !hit; frame += 1) {
      const hits = tick(t, steps[frame % steps.length]);
      retreated ||= (t.actor.x - startX) * direction < -5;
      airborne ||= !t.actor.grounded;
      assert.equal(intersects(t.actor, t.player), false, 'the passage never crosses the player body');
      assert.equal(intersects(t.actor, t.enemy), false, 'the passage never crosses the hostile body');
      if (!hits.length) { assert.equal(t.actor.attackCooldown, 0); assert.equal(t.actor.attackFlash, 0); }
      hit = hits[0];
    }
    assert.ok(retreated && airborne && hit, `${direction}/${steps}: real movement must clear the screened enemy`);
    assert.equal(hit.enemyId, t.enemy.id); assert.equal(hit.damage, 9);
    assert.deepEqual(Object.keys(t.actor).sort(), keys, 'the manoeuvre adds no saved actor fields');
  }
});

test('V27.3 a present partner can screen the same physical manoeuvre without being pushed', () => {
  const t = fixture();
  t.player.x = 350;
  Object.assign(t.partner, { x: 570, y: t.actor.y, status: 'active', attackCooldown: 5 });
  const before = { x: t.partner.x, y: t.partner.y, health: t.partner.health };
  let hit;
  for (let frame = 0; frame < 300 && !hit; frame += 1) {
    hit = tick(t)[0];
    assert.equal(intersects(t.actor, t.partner), false);
    assert.equal(intersects(t.actor, t.enemy), false);
  }
  assert.ok(hit);
  assert.deepEqual({ x: t.partner.x, y: t.partner.y, health: t.partner.health }, before);
});

test('V27.3 unsafe ceiling, retreat wall, hazard and world edge refuse the whole detour', () => {
  const cases = [
    ['ceiling', t => t.world.platforms.push(solid('ceiling', 350, t.world.floorY - 225, 520, 20))],
    ['retreat wall', t => t.world.platforms.push(solid('wall', 450, t.world.floorY - 180, 30, 180))],
    ['retreat hazard', t => t.world.hazards.push({ id: 'danger', x: 430, y: t.world.floorY - 24,
      width: 64, height: 24, damagePerSecond: 1 })],
    ['landing hazard', t => t.world.hazards.push({ id: 'danger', x: 760, y: t.world.floorY - 24,
      width: 90, height: 24, damagePerSecond: 8 })],
    ['world edge', t => { t.world.width = 750; }],
  ];
  for (const [label, change] of cases) {
    const t = fixture(); change(t);
    for (let frame = 0; frame < 90; frame += 1) {
      assert.equal(tick(t).length, 0, label);
      assert.equal(t.actor.jumpTargetX, null, label + ': no unverified leap');
      assert.equal(t.actor.grounded, true, label);
      assert.equal(intersects(t.actor, t.player), false, label);
      assert.equal(t.actor.health, t.actor.maxHealth, label + ': refusal does not enter a hazard');
    }
  }
});

test('V27.3 other orders never start an opportunistic melee flank', () => {
  for (const order of ['hold', 'guard', 'regroup', 'extract']) {
    const t = fixture(1, order), startX = t.actor.x;
    t.input.extracting = order === 'extract';
    for (let frame = 0; frame < 60; frame += 1) {
      tick(t);
      assert.equal(t.actor.jumpTargetX, null, order);
      assert.equal(t.actor.grounded, true, order);
      if (order === 'hold') assert.equal(t.actor.x, startX, 'holding remains stationary');
    }
  }
  const t = fixture();
  t.input.enemyBrains.screened.mode = 'flee';
  for (let frame = 0; frame < 60; frame += 1) { tick(t); assert.equal(t.actor.jumpTargetX, null); }
});

test('V27.3 a committed passage survives a real insertion restore without a planner cache', () => {
  const a = fixture();
  reachFlight(a);
  for (let frame = 0; frame < 16; frame += 1) tick(a);
  const restored = insertion.restoreHuntInsertion(copy(a.state), a.state.runId, a.world);
  assert.ok(restored); assert.ok(restored.companions[0].jumpTargetX !== null);
  const b = { ...a, state: restored, actor: restored.companions[0], partner: restored.companions[1],
    input: { ...a.input } };
  let hitA, hitB;
  for (let frame = 0; frame < 120 && !hitA; frame += 1) {
    hitA = tick(a)[0]; hitB = tick(b)[0];
    assert.deepEqual(copy(a.state.companions), copy(b.state.companions));
    assert.deepEqual(copy(hitA ?? null), copy(hitB ?? null));
  }
  assert.ok(hitA && hitB);
});

test('V27.3 a moving player can interrupt a flight without being crossed after contact', () => {
  const t = fixture();
  reachFlight(t, () => !t.actor.grounded && t.actor.velocityY >= -100);
  // Place the moving player just below the near-apex body, outside its current box.
  t.player.x = t.actor.x + 20;
  t.player.y = t.actor.y + t.actor.height + 8;
  let landedOnActor = false;
  for (let frame = 0; frame < 75; frame += 1) {
    tick(t, .1);
    assert.equal(intersects(t.actor, t.player), false, 'live collision persists after actor contact');
    assert.equal(intersects(t.actor, t.enemy), false);
    landedOnActor ||= t.actor.grounded && t.actor.y + t.actor.height < t.world.floorY - 1;
  }
  assert.ok(landedOnActor, 'the scenario actually interrupts the flight on a moving body');
  t.player.x = 350; t.player.y = t.world.floorY - t.player.height;
  for (let frame = 0; frame < 90 && t.actor.y + t.actor.height < t.world.floorY - 1; frame += 1) tick(t);
  assert.ok(t.actor.grounded && Math.abs(t.actor.y + t.actor.height - t.world.floorY) < 1e-6,
    'removing the obstruction restores an ordinary fall onto real world support');
});

test('V27.3 hold can interrupt airborne horizontal intent without teleporting or losing collision', () => {
  const t = fixture();
  reachFlight(t);
  t.actor.order = 'hold'; t.actor.velocityX = 0;
  const x = t.actor.x;
  for (let frame = 0; frame < 90; frame += 1) {
    tick(t); assert.equal(t.actor.x, x);
    assert.equal(intersects(t.actor, t.player), false);
  }
  assert.ok(t.actor.grounded);
});

test('V27.3 follow steps off a player who walks under the flight and then stops', () => {
  const t = fixture();
  for (const body of [t.actor, t.player, t.enemy]) body.x += 1000;
  let launched = false, contacted = false, reachedFloor = false, stoppedPlayerX;
  for (let frame = 0; frame < 600 && !reachedFloor; frame += 1) {
    if (launched && !contacted) t.player.x += 190 / 60;
    tick(t);
    launched ||= !t.actor.grounded;
    assert.equal(intersects(t.actor, t.player), false);
    assert.equal(intersects(t.actor, t.enemy), false);
    if (!contacted && launched && t.actor.grounded && t.actor.y + t.actor.height < t.world.floorY - 1) {
      contacted = true; stoppedPlayerX = t.player.x;
    }
    if (contacted) {
      assert.equal(t.player.x, stoppedPlayerX, 'the blocker stays present; the escort must step off by itself');
      reachedFloor = t.actor.grounded && Math.abs(t.actor.y + t.actor.height - t.world.floorY) < 1e-6;
    }
  }
  assert.ok(launched && contacted, 'the moving player must actually intercept the airborne body');
  assert.ok(reachedFloor, 'follow cannot remain permanently perched on actor support');
});

test('V27.3 planning is pure and can continue a safe retreat beyond immediate spear range', () => {
  const t = fixture(), before = copy(t.state);
  const friends = [{ ...t.player, status: 'active' }];
  const request = { body: t.actor, target: t.enemy, kit: kits.companionCloseCombatKitV27(t.actor.id, 'follow'),
    friends, obstacles: [...friends, t.enemy], world: t.world };
  const first = planning.companionMeleeRepositionV27(request);
  assert.equal(first?.kind, 'retreat'); assert.deepEqual(copy(t.state), before);
  let outsideReach = false, airborne = false;
  for (let frame = 0; frame < 100 && !airborne; frame += 1) {
    tick(t);
    outsideReach ||= Math.abs((t.actor.x + 32) - (t.enemy.x + 32)) > request.kit.reach;
    airborne ||= !t.actor.grounded;
  }
  assert.ok(outsideReach && airborne, 'retreat is not cancelled merely by leaving current strike range');
});
