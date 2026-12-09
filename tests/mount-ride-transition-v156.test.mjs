import test from 'node:test';
import assert from 'node:assert/strict';
import { MountRideTransitionV156, MOUNT_RIDE_TRANSITION_MS_V156 } from '../app/game/systems/mobility/mountRideTransitionV156.ts';

test('fresh animated departure mounts first; an existing saved journey resumes seated', () => {
  const fresh = new MountRideTransitionV156(true, 0);
  assert.equal(fresh.canRide, false);
  assert.equal(fresh.seatAmount, 0);
  fresh.mount();
  fresh.advance(500);
  assert.equal(fresh.canRide, false);
  assert.ok(fresh.seatAmount > 0 && fresh.seatAmount < 1);
  // A repeated Resume must not restart a partially completed gesture.
  fresh.mount();
  fresh.advance(600);
  assert.equal(fresh.canRide, true);
  assert.equal(fresh.seatAmount, 1);
  assert.equal(new MountRideTransitionV156(true, 64).canRide, true);
  assert.equal(new MountRideTransitionV156(false, 0).canRide, true);
});

test('a finish can only be claimed after reaching the ground and only once', () => {
  const rider = new MountRideTransitionV156(true, 12);
  assert.equal(rider.beginFinish('return'), true);
  assert.equal(rider.beginFinish('dismount'), false);
  rider.advance(MOUNT_RIDE_TRANSITION_MS_V156 - 1);
  assert.equal(rider.claimFinish(), null);
  assert.equal(rider.canRide, false);
  rider.advance(1);
  assert.equal(rider.seatAmount, 0);
  assert.equal(rider.claimFinish(), 'return');
  for (let i = 0; i < 10; i++) {
    rider.advance(1000);
    assert.equal(rider.claimFinish(), null);
    assert.equal(rider.beginFinish('dismount'), false);
  }
});

test('cancelled dismount never yields a finish transaction and permits another journey', () => {
  const rider = new MountRideTransitionV156(true, 12);
  rider.beginFinish('dismount');
  rider.advance(400);
  rider.stayMounted();
  rider.advance(5000);
  assert.equal(rider.canRide, true);
  assert.equal(rider.claimFinish(), null);
  assert.equal(rider.seatAmount, 1);
  assert.equal(rider.beginFinish('return'), true);
});

test('a rejected finish can be retried explicitly without replaying on subsequent frames', () => {
  const rider = new MountRideTransitionV156(true, 120);
  rider.beginFinish('dismount');
  rider.advance(1100);
  assert.equal(rider.claimFinish(), 'dismount');
  rider.stayMounted();
  rider.advance(1100);
  assert.equal(rider.claimFinish(), null);
  assert.equal(rider.canRide, true);
  assert.equal(rider.beginFinish('dismount'), true);
  rider.advance(1100);
  assert.equal(rider.claimFinish(), 'dismount');
});

test('reduced motion completes both directions immediately and leaves no transition lock', () => {
  const rider = new MountRideTransitionV156(true, 0);
  rider.mount();
  rider.advance(0, true);
  assert.equal(rider.canRide, true);
  rider.beginFinish('return');
  rider.advance(0, true);
  assert.equal(rider.moving, false);
  assert.equal(rider.seatAmount, 0);
  assert.equal(rider.claimFinish(), 'return');
});

test('a concurrent registry change blocks both simulation eligibility and a pending finish', () => {
  const rider = new MountRideTransitionV156(true, 12);
  rider.beginFinish('return');
  rider.advance(400);
  rider.block();
  rider.advance(2000, true);
  assert.equal(rider.claimFinish(), null);
  assert.equal(rider.canRide, false);
  assert.equal(rider.beginFinish('dismount'), false);
});

test('invalid deltas cannot corrupt the rider pose, while elapsed overshoot settles exactly', () => {
  const rider = new MountRideTransitionV156(true, 0);
  rider.mount();
  for (const delta of [NaN, Infinity, -100]) rider.advance(delta);
  assert.equal(rider.seatAmount, 0);
  rider.advance(10000);
  assert.equal(rider.seatAmount, 1);
  assert.equal(rider.canRide, true);
});
