import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarSupportPresentationV238';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const { updateWarRtsCarePresentationV238: update } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const job = progress => ({ id: 'treatment-1', unitId: 'medic', patientId: 'patient', postId: 'depot', kind: 'heal', phase: 'working', progress, required: 6 });
const frame = (time, jobs = []) => ({ mission: { id: 'W3-RTS08' }, time, jobs });

test('only actual treatment progress starts a medic gesture; pauses freeze its receipt', () => {
  let state = update(undefined, frame(0));
  state = update(state, frame(.1, [job(0)]));
  assert.equal(state.active.size, 0, 'an order without work does not animate a treatment');
  state = update(state, frame(.2, [job(.1)]));
  assert.deepEqual(state.active.get('medic'), { jobId: 'treatment-1', unitId: 'medic', patientId: 'patient', at: .2, progress: .1 });
  const receipt = state.active.get('medic');
  state = update(state, frame(.2, [job(.1)]));
  assert.equal(state.active.get('medic'), receipt);
  state = update(state, frame(.4, [job(.1)]));
  assert.equal(state.active.size, 0, 'an interrupted or contested treatment stops the gesture');
});

test('completed and cancelled treatments stop immediately and cannot animate another activity', () => {
  let state = update(undefined, frame(0));
  state = update(state, frame(.1, [job(.1)]));
  assert.equal(state.active.size, 1);
  state = update(state, frame(.12));
  assert.equal(state.active.size, 0);
  state = update(state, frame(.2, [{ ...job(.2), kind: 'build-medical' }]));
  assert.equal(state.active.size, 0, 'construction does not show medical care');
});

test('reloading or switching missions never replays past treatment progress', () => {
  let state = update(undefined, frame(10, [job(4)]));
  assert.equal(state.active.size, 0);
  state = update(state, frame(10.1, [job(4.1)]));
  assert.equal(state.active.get('medic').progress, 4.1);
  state = update(state, frame(1, [job(.5)]));
  assert.equal(state.active.size, 0);
  state = update(state, { ...frame(1.1, [job(.7)]), mission: { id: 'W3-RTS16' } });
  assert.equal(state.active.size, 0);
});
