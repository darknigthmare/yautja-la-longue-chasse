import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/systems/clanWarRtsPassagePresentationV242';",
  "export * from './app/game/systems/clanWarRtsPassageMissionsV242';",
  "export * from './app/game/systems/clanWarRtsWorkPresentationV241';",
  "export * from './app/game/systems/clanWarBibleV6';",
].join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const jobs = state => api.passageWorkJobsV242(state, api.warRtsMissionTargetsV242(state));
const frame = state => ({ missionId: state.mission.id, time: state.time, jobs: jobs(state) });

test('a native trace-reading approach produces work only after contact and stops on a public cancellation', () => {
  let state = api.createWarRts25dV242('W3-RTS11', api.DEFAULT_WAR_RULES_V6);
  const scout = state.units.find(unit => unit.side === 'ally' && unit.unitId === 'W3-U01');
  const action = api.warRtsMissionActionsV242(state, [scout.id]).find(action => action.id.endsWith('human-tracks-identify'));
  const issued = api.commandWarRts25dV242(state, { kind: 'mission-action', actionId: action.id, unitIds: [scout.id] });
  assert(issued.accepted, issued.message); state = issued.state;
  let memory = api.updateRtsWorkPresentationV241(undefined, frame(state));
  assert.equal(memory.workers.size, 0);
  let worked = false;
  for (let step = 0; step < 240 && !worked; step++) {
    state = api.stepWarRts25dV242(state, .1);
    memory = api.updateRtsWorkPresentationV241(memory, frame(state));
    const receipt = memory.workers.get(scout.id);
    if (receipt) {
      worked = true;
      assert.equal(receipt.semantic, 'track-read');
      assert.equal(state.units.find(unit => unit.id === scout.id).path.length, 0);
      assert(state.missionV242.traces[0].progress > 0);
      assert.deepEqual(receipt.target, { x: state.missionV242.traces[0].x, y: state.missionV242.traces[0].y });
    }
  }
  assert(worked, 'the source scout must physically reach and start reading the trace');
  const atPause = api.commandWarRts25dV242(state, { kind: 'pause', paused: true });
  assert(atPause.accepted, atPause.message);
  const frozen = api.stepWarRts25dV242(atPause.state, .25);
  const paint = api.updateRtsWorkPresentationV241(memory, frame(frozen));
  assert.deepEqual(paint.workers.get(scout.id), memory.workers.get(scout.id));
  const cancelled = api.commandWarRts25dV242(frozen, { kind: 'hold', unitIds: [scout.id] });
  assert(cancelled.accepted, cancelled.message);
  assert.equal(api.updateRtsWorkPresentationV241(paint, frame(cancelled.state)).workers.size, 0);
});

test('human walking follows actual travel time; waiting and reduced motion use a still', () => {
  const walking = { phase: 'walking', facing: 0, moving: true, motionSeconds: 2.75 };
  assert.deepEqual(api.rtsTravelerPoseV242(walking, false), { visibleBody: true, facing: 'right', seconds: 2.75, bodyHeight: 54 });
  assert.equal(api.rtsTravelerPoseV242({ ...walking, facing: Math.PI }, false).facing, 'left');
  assert.equal(api.rtsTravelerPoseV242({ ...walking, phase: 'waiting', moving: false }, false).seconds, 0);
  assert.equal(api.rtsTravelerPoseV242(walking, true).seconds, 0);
  assert.equal(api.rtsTravelerPoseV242({ ...walking, phase: 'arrived', moving: false }, false).visibleBody, false);
  assert.deepEqual(walking, { phase: 'walking', facing: 0, moving: true, motionSeconds: 2.75 }, 'presentation leaves the person unchanged');
});

test('the work adapter does not invent a gesture for pickup, watching, guarding or a dead worker', () => {
  // Deliberate presentation fixtures; these are not claimed as mission routes.
  const state = { units: [
    { id: 'trap-worker', unitId: 'W3-U16', side: 'ally', status: 'active', hp: 20, path: [] },
    { id: 'observer', unitId: 'W3-U01', side: 'ally', status: 'active', hp: 20, path: [] },
  ], missionV242: { orders: [] } };
  const target = { id: 'trap-anchor', x: 900, y: 650 };
  const order = operation => ({ actionId: 'action-' + operation, targetId: target.id, operation, progress: 1, phase: 'working', unitIds: ['trap-worker', 'observer'] });
  state.missionV242.orders = ['pickup', 'watch', 'defend'].map(order);
  assert.deepEqual(api.passageWorkJobsV242(state, [target]), []);
  state.missionV242.orders = [order('arm')];
  assert.deepEqual(api.passageWorkJobsV242(state, [target])[0].workers, [{ id: 'trap-worker', semantic: 'trap-work' }]);
  state.units[0].hp = 0;
  assert.deepEqual(api.passageWorkJobsV242(state, [target])[0].workers, []);
  state.units[0].hp = 20; state.units[0].path = [{ x: 850, y: 650 }];
  assert.deepEqual(api.passageWorkJobsV242(state, [target])[0].workers, []);
});

test('a finite carried prop follows the palms of the frame actually displayed in either direction', () => {
  // Deliberate pixel-coordinate fixtures. The two sides have different crop
  // origins; a shared screen offset would fail the second placement.
  const prop = { width: 220, height: 140, visibleBounds: [10, 20, 210, 120], referenceHeight: 100 };
  const cases = [
    { pivot: [100, 500], cargoAnchor: [200, 300], expected: [13.6, -27.2] },
    { pivot: [280, 510], cargoAnchor: [170, 315], expected: [-14.96, -26.52] },
  ];
  for (const frame of cases) {
    const placed = api.rtsCarriedPropPlacementV242(frame, 500, prop);
    const scale = placed.width / prop.width;
    const center = [placed.x + 110 * scale, placed.y + 70 * scale];
    assert(Math.abs(center[0] - frame.expected[0]) < 1e-10);
    assert(Math.abs(center[1] - frame.expected[1]) < 1e-10);
    assert(Math.abs((120 - 20) * scale - 10) < 1e-10);
    assert(Math.abs(placed.height - 14) < 1e-10);
  }
  assert.equal(api.rtsCarriedPropPlacementV242({ pivot: [100, 500] }, 500, prop), null, 'historical frames without an anchor retain their existing placement');
});
