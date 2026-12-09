import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsWorkPresentationV241';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const workers = [{ id: 'artisan', semantic: 'artisan-work' }, { id: 'carrier', semantic: 'cargo-haul' }];
const job = (progress, overrides = {}) => ({ id: 'winch-lot-one', progress, working: true, target: { x: 700, y: 900 }, workers, ...overrides });
const frame = (time, jobs, missionId = 'W3-RTS14') => ({ time, jobs, missionId });

test('work appears only after simulation progress and freezes on tactical pause', () => {
  let memory = api.updateRtsWorkPresentationV241(undefined, frame(8, [job(2)]));
  assert.equal(memory.workers.size, 0, 'loading saved progress does not replay a gesture');
  memory = api.updateRtsWorkPresentationV241(memory, frame(8.1, [job(2.1)]));
  assert.equal(memory.workers.get('artisan').semantic, 'artisan-work');
  assert.equal(memory.workers.get('carrier').semantic, 'cargo-haul');
  const receipt = { ...memory.workers.get('carrier') };
  for (let paint = 0; paint < 20; paint++) memory = api.updateRtsWorkPresentationV241(memory, frame(8.1, [job(2.1)]));
  assert.deepEqual(memory.workers.get('carrier'), receipt);
});

test('tide or missing guard stops gestures despite the order still being assigned', () => {
  let memory = api.updateRtsWorkPresentationV241(undefined, frame(10, [job(3)]));
  memory = api.updateRtsWorkPresentationV241(memory, frame(10.1, [job(3.1)]));
  assert.equal(memory.workers.size, 2);
  memory = api.updateRtsWorkPresentationV241(memory, frame(10.3, [job(3.1)]));
  assert.equal(memory.workers.size, 0);
  memory = api.updateRtsWorkPresentationV241(memory, frame(10.4, [job(3.2)]));
  assert.equal(memory.workers.size, 2, 'work resumes after an actual new increment');
});

test('cancellation, death, travel and stage rollback cannot keep an old action alive', () => {
  const baseline = () => api.updateRtsWorkPresentationV241(api.updateRtsWorkPresentationV241(undefined, frame(2, [job(0)])), frame(2.1, [job(.1)]));
  assert.equal(api.updateRtsWorkPresentationV241(baseline(), frame(2.11, [])).workers.size, 0);
  assert.equal(api.updateRtsWorkPresentationV241(baseline(), frame(2.11, [job(.1, { working: false })])).workers.size, 0);
  assert.equal(api.updateRtsWorkPresentationV241(baseline(), frame(2.11, [job(.1, { workers: [] })])).workers.size, 0);
  assert.equal(api.updateRtsWorkPresentationV241(baseline(), frame(2.11, [job(0)])).workers.size, 0);
});

test('restart, another mission and a long render gap reset presentation without changing simulation', () => {
  let memory = api.updateRtsWorkPresentationV241(undefined, frame(2, [job(.5)]));
  memory = api.updateRtsWorkPresentationV241(memory, frame(2.1, [job(.6)]));
  for (const input of [frame(0, [job(0)]), frame(2.2, [job(.7)], 'W3-RTS15'), frame(8, [job(5)])]) {
    const saved = structuredClone(input);
    assert.equal(api.updateRtsWorkPresentationV241(memory, input).workers.size, 0);
    assert.deepEqual(input, saved);
  }
});

test('the cargo adapter excludes fetch, guards, moving workers and dead bodies', () => {
  const body = (id, unitId, extra = {}) => ({ id, unitId, status: 'active', hp: 20, path: [], ...extra });
  const state = {
    units: [body('artisan', 'W3-U20'), body('carrier', 'W3-U19'), body('guard', 'W3-U07'), body('walking', 'W3-U19', { path: [{ x: 1, y: 2 }] }), body('dead', 'W3-U20', { hp: 0 })],
    missionV240: { winch: { x: 700, y: 900 }, lots: [{ id: 'lot', x: 500, y: 900 }], orders: [] },
  };
  const order = (operation, workStage = 'site') => ({ actionId: operation, targetId: 'lot', operation, workStage, phase: 'working', progress: 1, unitIds: state.units.map(unit => unit.id) });
  state.missionV240.orders = [order('install', 'fetch'), order('guard'), order('board')];
  assert.deepEqual(api.cargoWorkJobsV241(state), []);
  state.missionV240.orders = [order('align')];
  const [signal] = api.cargoWorkJobsV241(state);
  assert.deepEqual(signal.target, { x: 500, y: 900 });
  assert.deepEqual(signal.workers, workers);
  assert.equal(signal.working, true);
  state.missionV240.orders = [order('install', 'carry')];
  assert.deepEqual(api.cargoWorkJobsV241(state)[0].target, state.missionV240.winch);
});

test('the beacon adapter uses artisan work only for a present U20 intervening on a device', () => {
  const state = {
    units: [{ id: 'artisan', unitId: 'W3-U20', hp: 20, status: 'active', path: [] }, { id: 'scout', unitId: 'W3-U05', hp: 20, status: 'active', path: [] }],
    missionV241: { devices: [{ id: 'console', x: 1200, y: 900 }], orders: [] },
  };
  const order = operation => ({ operation, actionId: operation, targetId: 'console', unitIds: ['artisan', 'scout'], progress: 1, phase: 'working' });
  state.missionV241.orders = ['observe', 'pickup', 'cross', 'block'].map(order);
  assert.deepEqual(api.beaconWorkJobsV241(state), []);
  state.missionV241.orders = [order('disable')];
  assert.deepEqual(api.beaconWorkJobsV241(state)[0].workers, [{ id: 'artisan', semantic: 'artisan-work' }]);
  state.units[0].path = [{ x: 3, y: 4 }];
  assert.deepEqual(api.beaconWorkJobsV241(state)[0].workers, [], 'approach does not start the tool gesture');
});
