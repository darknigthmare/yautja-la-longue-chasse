import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { biomaskHuntRuntimeV1 as r, createBiomaskHuntFixtureV1 as fixture } from './helpers/biomask-hunt-runtime-v1.mjs';

const source = r.hunterMaskRigPath('jungle');
const bytes = execFileSync('git', ['show', 'HEAD:public' + source], { maxBuffer: 8 * 1024 * 1024 });
assert.equal(createHash('sha256').update(bytes).digest('hex'), '8200cc50718767c07ec461808688a1f3e7135e8e325a71dc16a172a2e29ae709');
const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const image = { src: source, currentSrc: source, complete: true, naturalWidth: info.width, naturalHeight: info.height, rgba: data, reads: 0 };
const plain = value => JSON.parse(JSON.stringify(value));
function ground() {
  const f = fixture(); assert(f.command('drop')); f.advance(2);
  f.assets = r.createEmptyHunterAssetBank(); f.assets.hunterMask = image;
  const collider = r.huntGroundBiomaskColliderV4(f.state, f.assets); assert(collider);
  f.centre = { x: collider.bounds.x + collider.bounds.width / 2, y: collider.bounds.y + collider.bounds.height / 2 };
  f.state.soundEvents = []; return f;
}
function shoot(f) {
  const p = f.state.player, target = f.centre;
  f.save.loadout.weaponIds = ['plasma-caster', 'wristblades']; p.activeWeaponSlot = 0;
  p.weaponCooldown = 0; p.weaponChargeSeconds = 1.5; p.energy = p.maxEnergy;
  p.x = target.x - 230; p.y = f.state.world.floorY - p.height; p.facing = 1;
  p.aiming = true; p.aimPoint = { ...target }; f.input.keyboardHeld.add('aim');
  f.input.pointerScreen = { x: target.x - f.state.cameraX, y: target.y - (f.state.cameraY ?? 0) };
  r.updateAimState(f.state, f.input, f.save.loadout, 1 / 60, f.save.inventory, f.save.appearance);
  r.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.projectiles.length, 1);
  r.updateProjectiles(f.state, f.mission, .4, f.assets);
  f.input.keyboardHeld.clear(); assert(f.state.player.biomaskV1.groundMotionV6);
}
function tick(f, dt = 1 / 60) { r.updateHunterBiomaskV1(f.state, f.input, dt, f.assets); }
function settle(f) { for (let i = 0; i < 240; i++) tick(f); }

test('the real Hunt projectile starts bounded translation, bounce and rotation on the same native object', () => {
  const f = ground(), before = plain(f.state.player.biomaskV1), health = f.state.player.health;
  shoot(f); const condition = f.state.player.biomaskV1.condition; tick(f, .05);
  const flight = plain(f.state.player.biomaskV1);
  assert(flight.ground.x > before.ground.x); assert(flight.groundMotionV6.lift > 0);
  assert.notEqual(flight.groundMotionV6.angle, 0); assert.equal(flight.maskId, before.maskId);
  const reads = image.reads; settle(f);
  assert.equal(image.reads, reads, 'moving collision does not re-read native alpha');
  assert.equal(f.state.player.biomaskV1.condition, condition); assert.equal(f.state.player.health, health);
  assert.equal(f.state.player.biomaskV1.groundMotionV6.vx, 0);
  assert.notEqual(f.state.player.biomaskV1.groundMotionV6.angle, 0);
});

test('Hunt checkpoint and resume preserve exact mid-flight position, angle and substep remainder', () => {
  const f = ground(); shoot(f); tick(f, .107);
  const before = plain(f.state.player.biomaskV1);
  const envelope = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, 'resume'), 0); assert(envelope);
  const decoded = r.deserializeActiveHuntCheckpoint(envelope); assert(decoded);
  const resumed = ground(); resumed.state = r.restoreCheckpoint(resumed.state, decoded.checkpoint, 'resume');
  assert.equal(resumed.state.paused, true); tick(resumed, .1);
  assert.deepEqual(plain(resumed.state.player.biomaskV1), before);
  resumed.state.paused = false; resumed.state.soundEvents = []; f.state.soundEvents = [];
  tick(f, .137); tick(resumed, .137);
  assert.deepEqual(plain(resumed.state.player.biomaskV1), plain(f.state.player.biomaskV1));
  assert.deepEqual(plain(resumed.state.soundEvents), plain(f.state.soundEvents));
});

test('Hunt refuses moving pickup, then recovers the moved shell with condition intact', () => {
  const f = ground(); shoot(f); tick(f, .05);
  const p = f.state.player; p.x = p.biomaskV1.ground.x + 15 - p.width / 2;
  assert.equal(f.command('recover'), false); assert.equal(p.biomaskV1.operation, null);
  settle(f); const condition = p.biomaskV1.condition, moved = plain(p.biomaskV1.ground);
  p.x = moved.x + 15 - p.width / 2; assert(f.command('recover')); tick(f, .49);
  assert.equal(p.biomaskV1.location, 'stowed'); assert.equal(p.biomaskV1.ground, null);
  assert.equal(p.biomaskV1.condition, condition); assert.equal(p.biomaskV1.groundMotionV6, undefined);
  assert.equal(r.huntGroundBiomaskColliderV4(f.state, f.assets), null);
});

test('Hunt terrain support stops the shell at a ledge instead of placing it on an invented lower floor', () => {
  const f = ground(); shoot(f); const before = plain(f.state.player.biomaskV1.ground);
  f.state.world.floorY += 100;
  tick(f, .1);
  assert.deepEqual(plain(f.state.player.biomaskV1.ground), before);
  assert.equal(f.state.player.biomaskV1.groundMotionV6.vx, 0);
});

test('Hunt physical cover uses the native shell edge and keeps body health separate', () => {
  const f = ground(); shoot(f);
  const collider = r.huntGroundBiomaskColliderV4(f.state, f.assets), health = f.state.player.health;
  const wall = { id: 'v6-motion-wall', x: collider.bounds.x + collider.bounds.width + 2, y: f.centre.y - 100, width: 3, height: 150, protection: 1, destructible: false };
  f.state.world.covers = [wall]; const start = f.state.player.biomaskV1.ground.x;
  tick(f, .1);
  assert(f.state.player.biomaskV1.ground.x < start + 3);
  assert.equal(f.state.player.health, health);
  assert(f.state.soundEvents.includes('mask-ground'));
});

test('a boarding hunt saves the hit and the rest of a sliding shell, never each frame of its slide', () => {
  const f = ground(), key = () => r.boardingNativeHuntPersistenceKeyV14(f.state), before = key();
  shoot(f); tick(f); const moving = key(), from = plain(f.state.player.biomaskV1.ground);
  assert.notEqual(moving, before);
  for (let i = 0; i < 4; i++) { tick(f); assert.equal(key(), moving); }
  assert.notDeepEqual(plain(f.state.player.biomaskV1.ground), from, 'the shell really slides meanwhile');
  settle(f); assert.notEqual(key(), moving);
});
