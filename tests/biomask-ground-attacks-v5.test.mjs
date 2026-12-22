import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { biomaskHuntRuntimeV1 as r, createBiomaskHuntFixtureV1 as fixture } from './helpers/biomask-hunt-runtime-v1.mjs';
import { biomaskGroundRadialContactV5, biomaskGroundRectContactV5 } from '../app/game/biomaskGroundAttacksV5.ts';

const source = r.hunterMaskRigPath('jungle');
const bytes = await readFile(new URL('../public' + source, import.meta.url));
const digest = createHash('sha256').update(bytes).digest('hex');
assert.equal(digest, '8200cc50718767c07ec461808688a1f3e7135e8e325a71dc16a172a2e29ae709');
const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const image = { src: source, currentSrc: source, complete: true, naturalWidth: info.width, naturalHeight: info.height, rgba: data, reads: 0 };
console.log('Native V5 attack asset ' + JSON.stringify({ source, sha256: digest, width: info.width, height: info.height }));
const plain = value => JSON.parse(JSON.stringify(value));

function ground(missionId = 'jungle-vey') {
  const f = fixture({}, missionId);
  assert(f.command('drop')); f.advance(2);
  f.assets = r.createEmptyHunterAssetBank(); f.assets.hunterMask = image;
  f.collider = r.huntGroundBiomaskColliderV4(f.state, f.assets); assert(f.collider);
  f.centre = { x: f.collider.bounds.x + f.collider.bounds.width / 2, y: f.collider.bounds.y + f.collider.bounds.height / 2 };
  f.state.player.x = f.centre.x + 700;
  f.state.player.invulnerability = 0; f.state.soundEvents = [];
  return f;
}
function settle(f) {
  for (let frame = 0; frame < 240; frame++) {
    f.state.elapsed += 1 / 60;
    r.updateHunterBiomaskV1(f.state, f.input, 1 / 60, f.assets);
  }
  assert.equal(f.state.player.biomaskV1.groundMotionV6.vx, 0);
  assert.equal(f.state.player.biomaskV1.groundMotionV6.lift, 0);
  f.collider = r.huntGroundBiomaskColliderV4(f.state, f.assets); assert(f.collider);
  f.centre = { x: f.collider.bounds.x + f.collider.bounds.width / 2, y: f.collider.bounds.y + f.collider.bounds.height / 2 };
}
function step(f, seconds = 1 / 60) {
  r.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance,
    'hunter', f.input, seconds, () => assert.fail('This contact must not complete the mission'),
    undefined, undefined, undefined, undefined, f.assets);
}
function wall(f, kind = 'cover', protection = 1) {
  const rect = { id: 'ground-attack-wall', x: f.centre.x - 26, y: f.centre.y - 180, width: 3, height: 190 };
  if (kind === 'solid') f.state.world.platforms = [{ ...rect, collision: 'solid', material: 'metal', noiseMultiplier: 1, trackPersistence: 0 }];
  else f.state.world.covers = [{ ...rect, protection, destructible: false }];
}
function prey(f, x, id = 'native-splash-target') {
  const enemy = r.makeEnemy(id, 'soldier', f.mission.id, x, f.state.world.width, 1000, 0, 0, 1, 1);
  enemy.active = true; enemy.attackCooldown = 10;
  f.state.enemies.push(enemy); return enemy;
}
function shootPlasma(f, target = f.centre, weaponId = 'plasma-caster') {
  const p = f.state.player;
  f.save.loadout.weaponIds = [weaponId, 'wristblades'];
  p.activeWeaponSlot = 0; p.weaponCooldown = 0; p.weaponChargeSeconds = 1.5; p.energy = p.maxEnergy;
  p.x = f.centre.x - 230; p.y = f.state.world.floorY - p.height; p.facing = 1;
  p.aiming = true; p.aimPoint = { ...target };
  f.input.keyboardHeld.add('aim');
  f.input.pointerScreen = { x: target.x - f.state.cameraX, y: target.y - (f.state.cameraY ?? 0) };
  r.updateAimState(f.state, f.input, f.save.loadout, 1 / 60, f.save.inventory, f.save.appearance);
  r.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.projectiles.length, 1, 'the real weapon must pay and emit one projectile');
  const shot = plain(f.state.projectiles[0]);
  r.updateProjectiles(f.state, f.mission, .4, f.assets);
  return shot;
}
function bossAttack(f, attackId = 'vey-flare') {
  const boss = f.state.boss;
  boss.active = true; boss.alive = true; boss.facing = 1;
  boss.x = f.centre.x - 95 - boss.width / 2; boss.y = f.state.world.floorY - boss.height;
  r.executeBossAttack(f.state, f.mission, 'hunter', attackId, 1, f.assets);
}
function beginAerial(f) {
  const p = f.state.player;
  f.save.loadout.weaponIds = ['wristblades', 'plasma-caster']; p.activeWeaponSlot = 0;
  p.x = f.collider.bounds.x - 58 - p.width / 2; p.y = f.state.world.floorY - p.height - 38;
  p.previousY = p.y; p.grounded = false; p.velocityY = 0; p.facing = 1;
  f.input.pressed.add('melee'); step(f);
  assert.equal(p.melee.actionKind, 'aerial', 'the real airborne melee input selects its authored attack');
}

test('real plasma impact applies splash to the exposed shell without touching the hunter body', () => {
  const f = ground(), enemy = prey(f, f.centre.x - 82), health = f.state.player.health;
  const identity = plain(f.state.player.biomaskV1);
  const shot = shootPlasma(f);
  assert(enemy.health < enemy.maxHealth, 'the primary enemy must receive the real projectile');
  assert.equal(f.state.player.biomaskV1.condition, Math.max(0, 100 - r.resolveHunterSplashDamage(shot.damage, 0)));
  assert.equal(f.state.player.health, health);
  assert.equal(f.state.player.biomaskV1.maskId, identity.maskId);
  assert.deepEqual(plain(f.state.player.biomaskV1.ground), identity.ground);
  assert.equal(f.state.player.biomaskV1.operation, null);
  assert.equal(f.state.soundEvents.filter(event => event === 'mask-damage').length, 1);
});

for (const kind of ['cover', 'solid']) test(`real splash is stopped by an intervening ${kind} while the primary impact remains real`, () => {
  const f = ground(), enemy = prey(f, f.centre.x - 82);
  wall(f, kind); shootPlasma(f);
  assert(enemy.health < enemy.maxHealth); assert.equal(f.state.player.biomaskV1.condition, 100);
});

test('partial cover attenuates real splash and an out-of-radius impact leaves the object intact', () => {
  const covered = ground(); prey(covered, covered.centre.x - 82); wall(covered, 'cover', .5);
  const shot = shootPlasma(covered), damage = 100 - covered.state.player.biomaskV1.condition;
  assert(damage > 0 && damage < r.resolveHunterSplashDamage(shot.damage, 0));
  const far = ground(), enemy = prey(far, far.centre.x - 155);
  shootPlasma(far); assert(enemy.health < enemy.maxHealth); assert.equal(far.state.player.biomaskV1.condition, 100);
});

for (const weaponId of ['plasma-caster', 'energy-rifle']) test(`a direct ${weaponId} shell contact applies its direct dose once, without an extra splash dose`, () => {
  const f = ground(), shot = shootPlasma(f, f.centre, weaponId);
  assert.equal(f.state.player.biomaskV1.condition, Math.max(0, 100 - shot.damage));
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.soundEvents.filter(event => event === 'mask-damage').length, 1);
});

test('an authored boss area attack affects the object in its real envelope and respects both obstruction paths', () => {
  const clear = ground(), health = clear.state.player.health;
  bossAttack(clear);
  assert(clear.state.player.biomaskV1.condition < 100); assert.equal(clear.state.player.health, health);
  for (const kind of ['cover', 'solid']) {
    const f = ground(); wall(f, kind); bossAttack(f); assert.equal(f.state.player.biomaskV1.condition, 100);
  }
  const far = ground(); far.centre.x += 600; bossAttack(far); assert.equal(far.state.player.biomaskV1.condition, 100);
});

test('the authored neurospore cloud still harms a living body without wearing its detached shell', () => {
  const mission = Object.values(r.MISSION_BY_ID).find(entry => entry.boss.attacks.some(attack => attack.id === 'hivemind-spores'));
  assert(mission);
  const f = ground(mission.id), p = f.state.player;
  p.x = f.centre.x + 20 - p.width / 2;
  const health = p.health;
  bossAttack(f, 'hivemind-spores');
  assert(p.health < health); assert.equal(p.biomaskV1.condition, 100);
});

test('real aerial melee input damages the same object once per action and survives a mid-action checkpoint', () => {
  const f = ground(), health = f.state.player.health;
  beginAerial(f);
  let action;
  for (let frame = 0; frame < 60 && f.state.player.biomaskV1.condition === 100; frame++) { step(f); action = plain(f.state.player.melee); }
  const worn = f.state.player.biomaskV1.condition;
  assert(worn < 100); assert.equal(f.state.player.health, health);
  assert(action.hitTargetIds.some(id => id.startsWith('ground-biomask:')));
  const envelope = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, 'resume'), 0); assert(envelope);
  const decoded = r.deserializeActiveHuntCheckpoint(envelope); assert(decoded);
  const resumed = ground(); resumed.state = r.restoreCheckpoint(resumed.state, decoded.checkpoint, 'resume');
  assert.equal(resumed.state.paused, true);
  step(resumed); assert.equal(resumed.state.player.biomaskV1.condition, worn);
  resumed.input.pressed.add('pause'); step(resumed);
  for (let frame = 0; frame < 60; frame++) step(resumed);
  assert.equal(resumed.state.player.biomaskV1.condition, worn, 'resuming the same attack never repeats its object contact');
});

test('two earlier bodies consume the actual two-target aerial budget before the shell', () => {
  const f = ground();
  const first = prey(f, f.collider.bounds.x - 65, 'melee-first-body');
  const second = prey(f, f.collider.bounds.x - 45, 'melee-second-body');
  beginAerial(f);
  assert.equal(r.currentHuntMeleeAttack(f.state.player.melee).maxTargetHits, 2);
  for (let frame = 0; frame < 60; frame++) step(f);
  assert(first.health < first.maxHealth); assert(second.health < second.maxHealth);
  assert.equal(f.state.player.biomaskV1.condition, 100);
});

for (const kind of ['cover', 'solid']) test(`the real aerial hitbox cannot damage the shell through a ${kind}`, () => {
  const f = ground(); wall(f, kind); beginAerial(f);
  for (let frame = 0; frame < 60; frame++) step(f);
  assert.equal(f.state.player.biomaskV1.condition, 100);
});

test('an executed boss melee can contact the shell, while an earlier hunter body keeps primary collision priority', () => {
  const f = ground(), health = f.state.player.health;
  bossAttack(f, 'vey-knife'); assert(f.state.player.biomaskV1.condition < 100); assert.equal(f.state.player.health, health);
  const body = ground(); body.state.player.x = body.centre.x - 50 - body.state.player.width / 2;
  const before = body.state.player.health;
  bossAttack(body, 'vey-knife'); assert(body.state.player.health < before); assert.equal(body.state.player.biomaskV1.condition, 100);
});

for (const bodyFirst of [false, true]) test(`a real regular-enemy telegraph resolves once against the ${bodyFirst ? 'earlier body' : 'nearer ground shell'}`, () => {
  const f = ground(), p = f.state.player;
  const enemy = r.makeEnemy('native-melee-contact', 'cryostalker-runner', f.mission.id,
    f.centre.x - 117, f.state.world.width, 1000, 18, 0, 1, 1);
  assert.equal(enemy.kind, 'beast'); enemy.active = true; enemy.facing = 1;
  enemy.telegraph = .01; enemy.pendingAttackId = 'regular-melee'; enemy.pendingAttackTargetId = 'hunter'; enemy.attackCooldown = 2;
  f.state.enemies = [enemy];
  p.x = f.centre.x + (bodyFirst ? -50 : 100) - p.width / 2;
  const health = p.health;
  r.updateRegularEnemy(f.state, enemy, f.mission, .02, f.assets);
  assert.equal(enemy.pendingAttackId, null, 'the real telegraph must finish');
  if (bodyFirst) { assert(p.health < health); assert.equal(p.biomaskV1.condition, 100); }
  else { assert.equal(p.health, health); assert(p.biomaskV1.condition < 100); }
  const after = p.biomaskV1.condition;
  r.updateRegularEnemy(f.state, enemy, f.mission, .02, f.assets);
  assert.equal(p.biomaskV1.condition, after, 'cooldown prevents repeated frame damage');
});

test('the Enforcer pursuit strike meets the nearer ground shell through the same regular-enemy resolver', () => {
  const f = ground(), p = f.state.player, boss = f.state.boss;
  const native = r.makeEnemy('enforcer-ground-contact', 'cryostalker-runner', f.mission.id,
    f.centre.x - 117, f.state.world.width, 1000, 18, 0, 1, 1);
  Object.assign(boss, native, { boss: true, active: true, alive: true, facing: 1, telegraph: .01,
    pendingAttackId: 'regular-melee', pendingAttackTargetId: 'hunter', attackCooldown: 2 });
  f.state.enforcerPursuitV5 = { protection: 100, maxProtection: 100, retreatSeconds: 0, contactLostSeconds: 0, outcome: null };
  p.x = f.centre.x + 100 - p.width / 2;
  const health = p.health;
  r.updateBoss(f.state, f.mission, 'hunter', .02, f.assets);
  assert.equal(boss.pendingAttackId, null, 'the real telegraph must finish');
  assert.equal(p.health, health); assert(p.biomaskV1.condition < 100);
});

test('the actual terminal sanctuary purge breaks the detached shell before retaining the existing lethal body outcome', () => {
  const f = ground('volcano-bad-blood');
  f.state.boss.active = true; f.state.boss.health = f.state.boss.maxHealth * .1;
  f.state.bossMechanics.purgeSeconds = .01; f.state.bossMechanics.purgeResolved = false;
  f.state.bossMechanics.attackCooldownSeconds = 10;
  f.state.secondWindUsed = true; f.state.player.invulnerability = 0;
  wall(f, 'solid');
  const identity = plain(f.state.player.biomaskV1);
  r.updateBoss(f.state, f.mission, 'hunter', .02, f.assets);
  assert.equal(f.state.bossMechanics.purgeResolved, true);
  assert.equal(f.state.player.health, 0, 'the existing authored fatal outcome is unchanged');
  assert.equal(f.state.player.biomaskV1.condition, 0);
  assert.equal(f.state.player.biomaskV1.location, 'ground'); assert.equal(f.state.player.biomaskV1.operation, null);
  assert.equal(f.state.player.biomaskV1.maskId, identity.maskId);
  assert.deepEqual(plain(f.state.player.biomaskV1.ground), identity.ground);
  assert.equal(r.captureCheckpoint(f.state, 'resume').player.biomaskV1.condition, 0);
});

test('a broken shell stays recoverable and a later area attack cannot follow it across pickup transfer', () => {
  const f = ground(); f.state.player.biomaskV1.condition = 1;
  bossAttack(f); assert.equal(f.state.player.biomaskV1.condition, 0);
  assert.equal(f.state.player.biomaskV1.location, 'ground'); assert.equal(f.state.player.biomaskV1.operation, null);
  assert(!f.state.soundEvents.includes('mask-air-release') && !f.state.soundEvents.includes('mask-failure'));
  f.state.boss.active = false;
  const p = f.state.player; p.x = p.biomaskV1.ground.x + 32 - p.width / 2;
  assert.equal(f.command('recover'), false, 'the freshly struck shell must stop before pickup');
  settle(f); p.x = p.biomaskV1.ground.x + 32 - p.width / 2;
  assert(f.command('recover')); f.advance(.47);
  bossAttack(f); assert.equal(p.biomaskV1.location, 'ground');
  assert.equal(p.biomaskV1.operation, null, 'the new impact interrupts the unfinished pickup');
  assert.equal(f.command('recover'), false);
  f.state.boss.active = false; settle(f); p.x = p.biomaskV1.ground.x + 32 - p.width / 2;
  assert(f.command('recover')); f.advance(.52); assert.equal(p.biomaskV1.location, 'stowed');
  assert.equal(p.biomaskV1.condition, 0);
  const transferred = plain(p.biomaskV1); p.x = f.centre.x + 700;
  bossAttack(f); assert.deepEqual(plain(p.biomaskV1), transferred);
  f.state.boss.active = false; f.advance(1); assert.equal(f.command('recover'), false);
});

test('missing native art and a paused fixed step create neither a phantom target nor a new attack', () => {
  const absent = ground(); absent.assets.hunterMask = null; bossAttack(absent);
  beginAerial(absent); for (let frame = 0; frame < 60; frame++) step(absent);
  assert.equal(absent.state.player.biomaskV1.condition, 100);
  const paused = ground(); beginAerial(paused); paused.state.paused = true;
  const before = plain(paused.state.player.melee);
  for (let frame = 0; frame < 30; frame++) step(paused);
  assert.deepEqual(plain(paused.state.player.melee), before); assert.equal(paused.state.player.biomaskV1.condition, 100);
});

test('blast and hitbox contacts use the fitted polygon, reject empty corners and retain the exact pickup guard', () => {
  const f = ground(), b = f.collider.bounds;
  const center = biomaskGroundRadialContactV5(f.centre, 1, f.collider); assert(center);
  assert.equal(center.distance, 0); assert.deepEqual(center.ground, plain(f.state.player.biomaskV1.ground));
  const emptyCorner = { x: b.x, y: b.y };
  assert.equal(biomaskGroundRadialContactV5(emptyCorner, .001, f.collider), null);
  assert.equal(biomaskGroundRectContactV5(emptyCorner, { ...emptyCorner, width: .001, height: .001 }, f.collider), null);
  assert.equal(biomaskGroundRectContactV5(f.centre, { x: b.x + b.width, y: b.y, width: 10, height: b.height }, f.collider), null);
  assert.equal(biomaskGroundRadialContactV5(f.centre, Infinity, f.collider), null);
});
