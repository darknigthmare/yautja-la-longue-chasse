import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { biomaskHuntRuntimeV1 as r, createBiomaskHuntFixtureV1 as fixture } from './helpers/biomask-hunt-runtime-v1.mjs';

// Exact existing Jungle image, decoded without alteration. The test adapter
// supplies only Canvas.getImageData; the real host selects, caches and fits it.
const source = r.hunterMaskRigPath('jungle');
const bytes = execFileSync('git', ['show', 'HEAD:public' + source], { maxBuffer: 32 * 1024 * 1024 });
const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const image = { src: source, currentSrc: source, complete: true, naturalWidth: info.width, naturalHeight: info.height, rgba: data, reads: 0 };
console.log('Native mask evidence ' + JSON.stringify({ source, sha256: createHash('sha256').update(bytes).digest('hex'), width: info.width, height: info.height }));
const plain = value => JSON.parse(JSON.stringify(value));

function ground(appearance = {}) {
  const f = fixture(appearance);
  assert(f.command('drop')); f.advance(2);
  f.assets = r.createEmptyHunterAssetBank(); f.assets.hunterMask = image;
  f.collider = r.huntGroundBiomaskColliderV4(f.state, f.assets); assert(f.collider);
  f.centre = { x: f.collider.bounds.x + f.collider.bounds.width / 2, y: f.collider.bounds.y + f.collider.bounds.height / 2 };
  f.state.player.x = f.state.player.biomaskV1.ground.x + 400;
  f.state.player.invulnerability = 0; f.state.soundEvents = [];
  return f;
}
function projectile(f, overrides = {}) {
  return { id: 'ground-mask-shot', x: f.centre.x - 100, y: f.centre.y,
    velocityX: 4000, velocityY: 0, radius: 2, life: 1, damage: 17,
    hostile: true, coverGraceSeconds: 0, recovery: 'none', maxTargetHits: 1, ...overrides };
}
function shoot(f, overrides = {}) {
  f.state.projectiles = [projectile(f, overrides)];
  r.updateProjectiles(f.state, f.mission, .05, f.assets);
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

test('the real authored alpha is measured once and follows the native fit without owner-facing drift', () => {
  const f = ground(), before = plain(f.collider);
  assert.equal(image.reads, 1); assert(f.collider.bounds.width < 50 && f.collider.bounds.height < 50);
  f.state.player.facing = -1; f.state.player.x += 80;
  assert.deepEqual(plain(r.huntGroundBiomaskColliderV4(f.state, f.assets)), before);
  const superHunter = ground({ bodyMorphId: 'super' });
  assert.notDeepEqual(plain(superHunter.collider.matrix), before.matrix);
  assert.equal(image.reads, 1, 'the same decoded image is not read again for another body fit');
});

test('a fast actual projectile damages only the grounded shell and keeps its identity/contact point', () => {
  const f = ground(), mask = plain(f.state.player.biomaskV1), health = f.state.player.health;
  shoot(f);
  assert.equal(f.state.player.biomaskV1.condition, 83); assert.equal(f.state.player.health, health);
  assert.equal(f.state.player.biomaskV1.maskId, mask.maskId);
  assert.deepEqual(plain(f.state.player.biomaskV1.ground), mask.ground);
  assert.equal(f.state.player.biomaskV1.operation, null); assert.equal(f.state.projectiles.length, 0);
  assert(f.state.soundEvents.includes('mask-damage'));
  assert(!f.state.soundEvents.includes('mask-air-release') && !f.state.soundEvents.includes('mask-failure'));
});

for (const before of [true, false]) test(`the nearest physical contact wins with a thin cover ${before ? 'before' : 'after'} the mask`, () => {
  const f = ground();
  f.state.world.covers = [{ id: 'thin-cover', x: f.centre.x + (before ? -60 : 50), y: f.centre.y - 20,
    width: 1, height: 40, protection: 1, destructible: false }];
  shoot(f); assert.equal(f.state.player.biomaskV1.condition, before ? 100 : 83);
  assert.equal(f.state.projectiles.length, 0);
});

test('an actual hunter body in front receives the hit before the ground object', () => {
  const f = ground(), p = f.state.player, health = p.health;
  p.x = f.centre.x - 65; shoot(f);
  assert(p.health < health); assert.equal(p.biomaskV1.condition, 100);
});

for (const before of [true, false]) test(`the mutating device resolver ${before ? 'wins before' : 'does not mutate behind'} the mask`, () => {
  const f = ground(), point = { x: f.centre.x + (before ? -55 : 55), y: f.centre.y };
  const created = r.createMotionDetectorV275({ id: 'mask-contact-detector', origin: point, destination: point, elapsedSeconds: f.state.elapsed });
  assert(created.ok); created.device.phase = 'active'; f.state.motionSensorsV275 = [created.device];
  shoot(f);
  assert.equal(f.state.motionSensorsV275.length, before ? 0 : 1);
  assert.equal(f.state.player.biomaskV1.condition, before ? 100 : 83);
});

test('alpha padding and absent/unreadable images do not create a phantom plate', () => {
  const f = ground(); shoot(f, { y: f.collider.bounds.y - 10 }); assert.equal(f.state.player.biomaskV1.condition, 100);
  f.assets.hunterMask = null; assert.equal(r.huntGroundBiomaskColliderV4(f.state, f.assets), null);
  shoot(f); assert.equal(f.state.player.biomaskV1.condition, 100);
  f.assets.hunterMask = { ...image, rgba: undefined, reads: 0 };
  assert.equal(r.huntGroundBiomaskColliderV4(f.state, f.assets), null);
  shoot(f); assert.equal(f.state.player.biomaskV1.condition, 100);
});

test('condition zero remains a solid recoverable piece and survives the real checkpoint codec', () => {
  const f = ground(); shoot(f, { damage: 120 });
  const broken = plain(f.state.player.biomaskV1);
  assert.equal(broken.condition, 0); assert.equal(broken.operation, null); assert.equal(broken.location, 'ground');
  f.state.soundEvents = []; shoot(f);
  assert.equal(f.state.projectiles.length, 0);
  const struckAgain = plain(f.state.player.biomaskV1);
  const { groundMotionV6: firstMotion, ...firstState } = broken;
  const { groundMotionV6: secondMotion, ...secondState } = struckAgain;
  assert.deepEqual(secondState, firstState, 'another physical hit never heals, replaces or transfers the broken shell');
  assert(secondMotion.vx > firstMotion.vx, 'the new impact adds its bounded physical impulse');
  assert.deepEqual(plain(f.state.soundEvents), ['mask-damage']);
  const envelope = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, 'resume'), 0); assert(envelope);
  const decoded = r.deserializeActiveHuntCheckpoint(envelope); assert(decoded);
  const next = fixture(), restored = r.restoreCheckpoint(next.state, decoded.checkpoint, 'resume');
  assert.deepEqual(plain(restored.player.biomaskV1), struckAgain);
  assert(r.huntGroundBiomaskColliderV4(restored, f.assets));
});

test('pickup transfers the exact object once: ground hits apply before transfer, never after', () => {
  const f = ground(), p = f.state.player;
  p.x = p.biomaskV1.ground.x + 32 - p.width / 2;
  assert(f.command('recover')); f.advance(.47);
  assert.equal(p.biomaskV1.location, 'ground'); shoot(f); assert.equal(p.biomaskV1.condition, 83);
  assert.equal(p.biomaskV1.operation, null, 'an impact cancels the gesture before hand transfer');
  assert.equal(f.command('recover'), false, 'the interrupted moving shell cannot be collected yet');
  settle(f); p.x = p.biomaskV1.ground.x + 32 - p.width / 2;
  assert(f.command('recover')); f.advance(.49); assert.equal(p.biomaskV1.location, 'stowed');
  assert.equal(r.huntGroundBiomaskColliderV4(f.state, f.assets), null);
  shoot(f); assert.equal(p.biomaskV1.condition, 83); assert.equal(p.biomaskV1.ground, null);
  f.advance(1); assert.equal(f.command('recover'), false);
});

for (const recovery of ['pickup', 'return']) test(`a friendly recoverable projectile keeps its ${recovery} path on mask contact`, () => {
  const f = ground(); shoot(f, { hostile: false, weaponId: recovery === 'pickup' ? 'combistick' : 'shuriken', recovery });
  assert.equal(f.state.player.biomaskV1.condition, 83); assert.equal(f.state.projectiles.length, 1);
  const shot = f.state.projectiles[0];
  if (recovery === 'pickup') { assert(shot.spentPickup); assert.equal(shot.damage, 0); }
  else { assert(shot.returning); assert.equal(shot.coverGraceSeconds, .18); }
});

test('the real fixed-step host forwards its loaded assets to the projectile collision', () => {
  const f = ground(); f.state.projectiles = [projectile(f)];
  r.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance,
    'hunter', f.input, .05, () => assert.fail('No mission should end'), undefined, undefined, undefined, undefined, f.assets);
  assert.equal(f.state.player.biomaskV1.condition, 83);
});
