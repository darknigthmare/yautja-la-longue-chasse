import assert from 'node:assert/strict';
import test from 'node:test';
import {createIslesQaFlashYieldV277} from '../app/game/isles/islesQaFlashYieldV277.ts';

const flash = seq => ({maskFlash: {seq}});

test('the latch is inert unless the QA harness arms it', () => {
  const latch = createIslesQaFlashYieldV277();
  assert.equal(latch.enabled(), false);
  latch.sent(flash(1));
  assert.equal(latch.takeSkip(), false);
});

test('an armed sender skips exactly one draw per new published pulse', () => {
  const latch = createIslesQaFlashYieldV277();
  assert.equal(latch.setEnabled(true), true);
  latch.sent({});
  assert.equal(latch.takeSkip(), false, 'a packet without a pulse never yields');
  latch.sent(flash(1));
  assert.equal(latch.takeSkip(), true);
  assert.equal(latch.takeSkip(), false, 'the request is consumed by one frame');
  latch.sent(flash(1)); latch.sent(flash(1));
  assert.equal(latch.takeSkip(), false, 'later packets of the same pulse do not yield again');
  latch.sent(flash(2));
  assert.equal(latch.takeSkip(), true, 'a new public flash yields once more');
});

test('an undelivered packet does not yield, and its pulse yields when it is delivered', () => {
  const latch = createIslesQaFlashYieldV277();
  latch.setEnabled(true);
  latch.sent(flash(3), false);
  assert.equal(latch.takeSkip(), false);
  latch.sent(flash(3), true);
  assert.equal(latch.takeSkip(), true);
});

test('disarming drops a pending skip and stops later ones', () => {
  const latch = createIslesQaFlashYieldV277();
  latch.setEnabled(true);
  latch.sent(flash(4));
  assert.equal(latch.setEnabled(false), false);
  assert.equal(latch.takeSkip(), false);
  latch.sent(flash(5));
  assert.equal(latch.takeSkip(), false);
});
