import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/systems/clanWarRtsIcePresentationV243';",
  "export * from './app/game/systems/clanWarRtsIceMissionsV243';",
  "export * from './app/game/systems/clanWarRtsWorkPresentationV241';",
  "export * from './app/game/systems/clanWarBibleV6';",
].join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const frame = state => ({ missionId: state.mission.id, time: state.time, jobs: api.iceWorkJobsV243(state) });

test('a source guide walks to the plate before probing; pause freezes and cancellation stops the gesture', () => {
  let state = api.createWarRts25dV243('W3-RTS17', api.DEFAULT_WAR_RULES_V6);
  const guide = state.units.find(unit => unit.side === 'ally' && unit.unitId === 'W3-U24');
  for (const suffix of ['choose-cargo', 'south-plate-probe']) {
    const result = api.commandWarRts25dV243(state, { kind: 'mission-action', actionId: 'W243-W3-RTS17-' + suffix, unitIds: [guide.id] });
    assert(result.accepted, result.message); state = result.state;
  }
  let memory = api.updateRtsWorkPresentationV241(undefined, frame(state));
  assert.equal(memory.workers.size, 0);
  for (let step = 0; step < 900 && !memory.workers.has(guide.id); step++) {
    state = api.stepWarRts25dV243(state, .1);
    memory = api.updateRtsWorkPresentationV241(memory, frame(state));
  }
  assert.equal(memory.workers.get(guide.id)?.semantic, 'ice-probe');
  assert.equal(state.units.find(unit => unit.id === guide.id).path.length, 0);
  assert(state.missionV243.plates[1].probeProgress > 0);
  const paused = api.commandWarRts25dV243(state, { kind: 'pause', paused: true });
  assert(paused.accepted, paused.message);
  const frozen = api.stepWarRts25dV243(paused.state, .25);
  const paint = api.updateRtsWorkPresentationV241(memory, frame(frozen));
  assert.deepEqual(paint.workers.get(guide.id), memory.workers.get(guide.id));
  const cancelled = api.commandWarRts25dV243(frozen, { kind: 'hold', unitIds: [guide.id] });
  assert(cancelled.accepted, cancelled.message);
  assert.equal(api.updateRtsWorkPresentationV241(paint, frame(cancelled.state)).workers.size, 0);
});

test('traction animation follows distance moved, stops when stuck and never recruits a guard into hauling', () => {
  // Deliberate presentation fixture, not a source mission completion.
  const state = { units: [
    { id: 'porter', unitId: 'W3-U19', side: 'ally', status: 'active', hp: 20, path: [{ x: 90, y: 80 }] },
    { id: 'guard', unitId: 'W3-U24', side: 'ally', status: 'active', hp: 20, path: [] },
  ], missionV243: { orders: [{ actionId: 'g', operation: 'guard', phase: 'working', progress: 10, unitIds: ['guard'] }],
    sled: { id: 'sled', phase: 'hauling', moving: true, x: 100, y: 80, distanceTravelled: 44, operatorIds: ['porter', 'guard'] } } };
  const job = api.iceWorkJobsV243(state)[0];
  assert.equal(job.progress, 2);
  assert.deepEqual(job.workers, [{ id: 'porter', semantic: 'cargo-haul' }]);
  assert.deepEqual(job.target, { x: 100, y: 80 });
  state.missionV243.sled.moving = false;
  assert.equal(api.iceWorkJobsV243(state)[0].working, false);
  state.units[0].hp = 0;
  assert.deepEqual(api.iceWorkJobsV243(state)[0].workers, []);
});

test('rope endpoints bind independently cropped hands and hitch at one common world displacement', () => {
  const prop = { width: 400, height: 240, pivot: [200, 220], referenceHeight: 200, hitchAnchor: [30, 180] };
  for (const frame of [{ pivot: [100, 500], ropeAnchor: [240, 300] }, { pivot: [350, 490], ropeAnchor: [110, 320] }]) {
    const line = api.rtsIceTowLineV243(frame, 500, prop, { x: 50, y: -15 });
    assert.deepEqual(line.from, { x: (frame.ropeAnchor[0] - frame.pivot[0]) * .136, y: (frame.ropeAnchor[1] - frame.pivot[1]) * .136 });
    assert.deepEqual(line.to, { x: 50 - 170 * .16, y: -15 - 40 * .16 });
  }
  assert.equal(api.rtsIceTowLineV243({ pivot: [0, 0] }, 500, prop, { x: 10, y: 20 }), null);
});

test('a separately cropped patient meets the supporting shoulders without normalizing its curled silhouette', () => {
  const patient = { frame: { rect: [0, 0, 800, 400] }, referenceBodyHeight: 500, supportAnchor: [420, 160] };
  for (const carrier of [{ pivot: [220, 520], passengerAnchor: [210, 170] }, { pivot: [290, 530], passengerAnchor: [300, 180] }]) {
    const placement = api.rtsIcePatientPlacementV243(carrier, 500, patient);
    const x = placement.x + patient.supportAnchor[0] * .136;
    const y = placement.y + patient.supportAnchor[1] * .136;
    assert(Math.abs(x - (carrier.passengerAnchor[0] - carrier.pivot[0]) * .136) < 1e-10);
    assert(Math.abs(y - (carrier.passengerAnchor[1] - carrier.pivot[1]) * .136) < 1e-10);
    assert.equal(placement.height, 400 * .136);
  }
  assert.equal(api.rtsIcePatientPlacementV243({ pivot: [0, 0] }, 500, patient), null);
});

test('the patient is either on the ground or carried once; stationary and reduced-motion carry hold one pose', () => {
  const patient = { phase: 'carried', facing: Math.PI / 2, moving: true, motionSeconds: 2.7 };
  assert.deepEqual(api.rtsIcePatientPoseV243(patient, false), { visibleGroundBody: false, facing: 'left', seconds: 2.7 });
  assert.equal(api.rtsIcePatientPoseV243(patient, true).seconds, 0);
  assert.equal(api.rtsIcePatientPoseV243({ ...patient, moving: false }, false).seconds, 0);
  for (const phase of ['stranded', 'waiting']) assert.equal(api.rtsIcePatientPoseV243({ ...patient, phase }, false).visibleGroundBody, true);
  for (const phase of ['safe', 'lost']) assert.equal(api.rtsIcePatientPoseV243({ ...patient, phase }, false).visibleGroundBody, false);
});
