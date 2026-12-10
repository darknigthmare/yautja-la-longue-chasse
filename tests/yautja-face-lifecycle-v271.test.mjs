import test from 'node:test';
import assert from 'node:assert/strict';
import { getHuntFacePerformance, triggerHuntFaceCue, attachHuntVocalReceipt, sampleHuntFace, setHuntFaceIntent, clearHuntFacePerformance } from '../app/game/huntFacePerformance.ts';
import { YAUTJA_FACE_FAMILIES_V267, deformYautjaFacePointV267 } from '../app/game/facialPerformanceV267.ts';

const sample = (owner, now, options = {}) => sampleHuntFace(owner, { morph: 'classic', now, ...options });
const articulation = face => ({ jawOpen: face.jawOpen, throatCompression: face.throatCompression, mandibles: face.mandibles });
const neutral = face => {
  for (const key of ['jawOpen', 'throatCompression', 'upperFaceTension', 'browLift', 'leftBlink', 'rightBlink', 'gazeX', 'gazeY']) assert.equal(face[key], 0, key);
  for (const amount of Object.values(face.mandibles)) assert.equal(amount, 0);
  assert.equal(face.cue, 'idle');
};
function voice(cue = 'roar', age = .7) {
  const clock = { age };
  const receipt = { cue, startedAt: 0, duration: cue === 'pain' ? .75 : 2.1, source: 'synth', time: () => clock.age };
  return { clock, receipt };
}

test('confirmed death settles the last visible voice, gaze and effort, then becomes exactly still', () => {
  const owner = {}, sound = voice();
  attachHuntVocalReceipt(owner, sound.receipt); sample(owner, 1);
  setHuntFaceIntent(owner, { gaze: { x: .8, y: -.4 }, exertion: .8 });
  const before = sample(owner, 1.2, { reduceMotion: true });
  const start = sample(owner, 1.2, { alive: false });
  assert.deepEqual(articulation(start), articulation(before));
  assert.equal(start.gazeX, before.gazeX);
  assert.equal(getHuntFacePerformance(owner).vocalReceipt, undefined);
  const half = sample(owner, 1.32, { alive: false });
  assert.ok(Math.abs(half.jawOpen - before.jawOpen * .5) < 1e-10);
  neutral(sample(owner, 1.45, { alive: false }));
  for (const now of [4.79, 9.49, 1000]) neutral(sample(owner, now, { alive: false }));
});

test('a first observed dead head does not begin a spontaneous blink or invent an expression', () => {
  const owner = {};
  setHuntFaceIntent(owner, { gaze: { x: 1, y: 1 }, exertion: 1 });
  triggerHuntFaceCue(owner, 'roar', 4.1);
  triggerHuntFaceCue(owner, 'blink', 4.7);
  neutral(sample(owner, 4.79, { alive: false }));
  neutral(sample(owner, 5, { alive: false }));
});

test('a receipt consumed at death cannot resume after revival, but a fresh audible receipt can', () => {
  const owner = {}, old = voice(), fresh = voice('pain', .2);
  attachHuntVocalReceipt(owner, old.receipt); sample(owner, 1);
  sample(owner, 1.1, { alive: false }); sample(owner, 1.4, { alive: false });
  old.clock.age = .8; attachHuntVocalReceipt(owner, old.receipt);
  neutral(sample(owner, 2, { alive: true, reduceMotion: true }));
  assert.equal(getHuntFacePerformance(owner).vocalReceipt, undefined);
  attachHuntVocalReceipt(owner, fresh.receipt);
  assert.equal(sample(owner, 2.01, { alive: true, reduceMotion: true }).jawOpen, 0);
  fresh.clock.age = .31;
  const next = sample(owner, 2.12, { alive: true, reduceMotion: true });
  assert.equal(next.cue, 'pain'); assert.ok(next.jawOpen > .5);
  assert.equal(getHuntFacePerformance(owner).vocalReceipt, fresh.receipt);
});

test('death also invalidates the still-audible predecessor of an asynchronous pending request', () => {
  const owner = {}, old = voice();
  attachHuntVocalReceipt(owner, old.receipt); sample(owner, 1);
  triggerHuntFaceCue(owner, 'click', 1.1);
  assert.equal(getHuntFacePerformance(owner).pendingPrevious.vocalReceipt, old.receipt);
  sample(owner, 1.2, { alive: false });
  attachHuntVocalReceipt(owner, null); attachHuntVocalReceipt(owner, old.receipt);
  sample(owner, 1.5, { alive: false });
  neutral(sample(owner, 2, { alive: true, reduceMotion: true }));
  assert.equal(getHuntFacePerformance(owner).pendingPrevious, undefined);
  assert.equal(getHuntFacePerformance(owner).vocalReceipt, undefined);
});

test('gestures observed before or during death are consumed, while a new living gesture works', () => {
  const owner = {};
  sample(owner, 1, { reduceMotion: true });
  triggerHuntFaceCue(owner, 'observe', 1); triggerHuntFaceCue(owner, 'blink', 1);
  sample(owner, 1.1, { alive: false }); sample(owner, 1.4, { alive: false });
  triggerHuntFaceCue(owner, 'blink', 1.3); triggerHuntFaceCue(owner, 'observe', 1);
  neutral(sample(owner, 2, { alive: true, reduceMotion: true }));
  triggerHuntFaceCue(owner, 'blink', 2); triggerHuntFaceCue(owner, 'observe', 2);
  const next = sample(owner, 2.1, { alive: true, reduceMotion: true });
  assert.ok(next.leftBlink > .9); assert.ok(next.gazeX > 0);
});

test('death does not advance through pause, and resume completes the release without replay', () => {
  const owner = {}, sound = voice();
  attachHuntVocalReceipt(owner, sound.receipt);
  const before = sample(owner, 1, { reduceMotion: true });
  const paused = sample(owner, 1, { alive: false, paused: true });
  assert.deepEqual(articulation(paused), articulation(before));
  assert.deepEqual(sample(owner, 20, { alive: false, paused: true }), paused);
  assert.deepEqual(sample(owner, 20.1, { alive: false }), paused);
  neutral(sample(owner, 20.35, { alive: false }));
});

test('revival during facial release begins at the displayed articulation and accepts a new voice', () => {
  const owner = {}, old = voice(), fresh = voice('pain', .2);
  attachHuntVocalReceipt(owner, old.receipt); sample(owner, 1, { reduceMotion: true });
  sample(owner, 1.1, { alive: false });
  const before = sample(owner, 1.22, { alive: false });
  attachHuntVocalReceipt(owner, fresh.receipt);
  const start = sample(owner, 1.23, { alive: true, reduceMotion: true });
  assert.deepEqual(articulation(start), articulation(before));
  fresh.clock.age = .31;
  assert.ok(sample(owner, 1.34, { alive: true, reduceMotion: true }).jawOpen > before.jawOpen);
});

test('closed masks contain the settling lower face and a fresh owner has independent life state', () => {
  const owner = {}, sound = voice();
  attachHuntVocalReceipt(owner, sound.receipt); sample(owner, 1);
  const closed = sample(owner, 1.1, { alive: false, maskWorn: true });
  assert.equal(closed.jawOpen, 0); assert.equal(closed.throatCompression, 0);
  assert.ok(Object.values(closed.mandibles).every(amount => amount === 0));
  const other = {};
  triggerHuntFaceCue(other, 'blink', 1.1);
  assert.ok(sample(other, 1.2, { reduceMotion: true }).leftBlink > .9);
  clearHuntFacePerformance(owner);
  triggerHuntFaceCue(owner, 'blink', .1);
  assert.ok(sample(owner, .2, { reduceMotion: true }).leftBlink > .9);
});

test('all native morphologies preserve positive face-mesh winding throughout death relaxation', () => {
  for (const morph of YAUTJA_FACE_FAMILIES_V267) {
    const owner = {}, sound = voice();
    attachHuntVocalReceipt(owner, sound.receipt); sample(owner, 1, { morph });
    setHuntFaceIntent(owner, { gaze: { x: 1, y: -1 }, exertion: 1 });
    triggerHuntFaceCue(owner, 'blink', 1.1); sample(owner, 1.2, { morph });
    for (const at of [1.2, 1.26, 1.32, 1.38, 1.45]) {
      const face = sample(owner, at, { morph, alive: false });
      for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
        const a = deformYautjaFacePointV267(x / 20, y / 20, face), b = deformYautjaFacePointV267((x + 1) / 20, y / 20, face);
        const c = deformYautjaFacePointV267(x / 20, (y + 1) / 20, face), d = deformYautjaFacePointV267((x + 1) / 20, (y + 1) / 20, face);
        for (const [p, q, r] of [[a, b, d], [a, d, c]]) assert.ok((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > .0001, `${morph}: folded triangle`);
      }
    }
  }
});
