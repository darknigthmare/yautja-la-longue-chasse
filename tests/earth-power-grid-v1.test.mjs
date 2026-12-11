import assert from 'node:assert/strict';
import test from 'node:test';
import { createEarthPowerStateV1, restoreEarthPowerStateV1, earthPowerStatusesV1, setEarthPowerControlV1,
  interactEarthPowerV1, earthPowerVisibilityV1, earthPowerHazardEnabledV1, earthPowerPrimitiveEnabledV1,
  earthPowerUnpoweredDoorIdsV1, earthPowerCameraContactsV1, validateEarthPowerGridV1, createEarthCityPowerGridV1 } from '../app/game/systems/earthPowerGridV1.ts';

const node = (id, kind, x, extra = {}) => ({ id, kind, label: id, x, y: 524, width: 40, height: 100, ...extra });
function fixture() {
  return { version: 1, id: 'test-city', nodes: [
    node('main', 'generator', 20), node('a', 'relay', 180), node('b', 'relay', 780),
    node('light-a', 'light', 260), node('exit-a', 'light', 360, { fallback: 'emergency' }), node('light-b', 'light', 900),
    node('camera-a', 'camera', 300, { y: 250, height: 30, alarmId: 'alarm-a', hazardIds: ['camera-zone'],
      sensor: { x: 300, y: 300, width: 150, height: 324 } }), node('alarm-a', 'alarm', 460),
    node('door', 'door', 560, { fallback: 'manual', primitiveId: 'service-door' }),
    node('lift', 'lift', 1060, { fallback: 'emergency', primitiveId: 'service-lift' }),
  ], links: [
    ['main', 'a'], ['main', 'b'], ['a', 'light-a'], ['a', 'exit-a'], ['a', 'camera-a'], ['a', 'alarm-a'],
    ['a', 'door'], ['b', 'light-b'], ['b', 'lift'],
  ].map(([from, to]) => ({ from, to })), sectors: [
    { id: 'street-a', label: 'street-a', x: 0, width: 600, lightIds: ['light-a', 'exit-a'] },
    { id: 'street-b', label: 'street-b', x: 600, width: 600, lightIds: ['light-b'] },
  ] };
}
const world = { width: 1200, floorY: 624, height: 720, hazards: [{ id: 'camera-zone' }] };
const body = x => ({ x, y: 524, width: 44, height: 100, grounded: true });

test('a feeder affects its branch; the source affects all branches and restores them immutably', () => {
  const grid = fixture(), fresh = createEarthPowerStateV1(grid);
  assert.deepEqual(validateEarthPowerGridV1(grid, world, ['service-door', 'service-lift']), []);
  const aOff = setEarthPowerControlV1(grid, fresh, 'a', false, 2);
  assert.equal(earthPowerStatusesV1(grid, aOff).get('camera-a').supplied, false);
  assert.equal(earthPowerStatusesV1(grid, aOff).get('light-b').supplied, true);
  assert.equal(earthPowerStatusesV1(grid, fresh).get('camera-a').supplied, true);
  assert.deepEqual(fresh.disabledIds, []);
  assert.equal(setEarthPowerControlV1(grid, aOff, 'a', false, 3), aOff, 'an unchanged command preserves identity/cache');
  const mainOff = setEarthPowerControlV1(grid, aOff, 'main', false, 4);
  assert.equal(earthPowerStatusesV1(grid, mainOff).get('light-b').supplied, false);
  const restored = setEarthPowerControlV1(grid, setEarthPowerControlV1(grid, mainOff, 'main', true, 5), 'a', true, 6);
  assert.ok([...earthPowerStatusesV1(grid, restored).values()].every(status => status.supplied));
});

test('a second live source supplies a branch; relay cycles cannot invent power', () => {
  const grid = fixture();
  grid.nodes.push(node('backup', 'generator', 1140));
  grid.links.push({ from: 'backup', to: 'b' }, { from: 'a', to: 'b' }, { from: 'b', to: 'a' });
  let state = setEarthPowerControlV1(grid, createEarthPowerStateV1(grid), 'main', false, 1);
  assert.equal(earthPowerStatusesV1(grid, state).get('light-a').supplied, true);
  state = setEarthPowerControlV1(grid, state, 'backup', false, 2);
  assert.ok([...earthPowerStatusesV1(grid, state).values()].every(status => !status.supplied));
});

test('the blackout changes optical visibility, preserving an emergency lamp and lift', () => {
  const grid = fixture(), off = setEarthPowerControlV1(grid, createEarthPowerStateV1(grid), 'main', false, 1);
  assert.equal(earthPowerVisibilityV1(grid, off, 300), .7);
  assert.equal(earthPowerVisibilityV1(grid, off, 900), .48);
  assert.equal(earthPowerVisibilityV1(grid, off, 1300), 1);
  assert.equal(earthPowerStatusesV1(grid, off).get('lift').mode, 'emergency');
  assert.equal(earthPowerPrimitiveEnabledV1(grid, off, 'service-lift'), true);
  assert.equal(earthPowerVisibilityV1(undefined, undefined, 300), 1);
});

test('interaction is local and grounded; a powerless manual exit opens from either side and stays open', () => {
  const grid = fixture(), fresh = createEarthPowerStateV1(grid);
  assert.equal(interactEarthPowerV1(grid, fresh, { ...body(20), grounded: false }, 1), null);
  assert.equal(interactEarthPowerV1(grid, fresh, body(1500), 1), null);
  assert.equal(interactEarthPowerV1(grid, fresh, { ...body(20), y: 10 }, 1), null);
  const off = interactEarthPowerV1(grid, fresh, body(20), 1).state;
  assert.ok(off.disabledIds.includes('main'));
  assert.deepEqual(earthPowerUnpoweredDoorIdsV1(grid, off), ['service-door']);
  assert.deepEqual(earthPowerUnpoweredDoorIdsV1(grid, fresh), []);
  assert.equal(earthPowerPrimitiveEnabledV1(grid, off, 'service-door'), true);
  for (const x of [510, 610]) {
    const opening = interactEarthPowerV1(grid, off, body(x), 2);
    assert.equal(opening.node.id, 'door');
    assert.equal(earthPowerPrimitiveEnabledV1(grid, opening.state, 'service-door'), false);
    const restored = setEarthPowerControlV1(grid, opening.state, 'main', true, 3);
    assert.equal(earthPowerPrimitiveEnabledV1(grid, restored, 'service-door'), false);
  }
});

test('hazards without electrical bindings keep their behavior, including legacy levels', () => {
  const grid = fixture(), off = setEarthPowerControlV1(grid, createEarthPowerStateV1(grid), 'a', false, 1);
  assert.equal(earthPowerHazardEnabledV1(grid, off, 'camera-zone'), false);
  assert.equal(earthPowerHazardEnabledV1(grid, off, 'fire'), true);
  assert.equal(earthPowerHazardEnabledV1(undefined, undefined, 'camera-zone'), true);
});

test('cameras require a visible body, active field and live local alarm before reporting a position', () => {
  const grid = fixture(), fresh = createEarthPowerStateV1(grid), target = { x: 320, y: 420, width: 40, height: 90 };
  assert.deepEqual(earthPowerCameraContactsV1(grid, fresh, target), [
    { cameraId: 'camera-a', alarmId: 'alarm-a', position: { x: 340, y: 465 } },
  ]);
  for (const options of [{ cloaked: true }, { hazardActive: () => false }, { occluded: () => true }])
    assert.deepEqual(earthPowerCameraContactsV1(grid, fresh, target, options), []);
  assert.deepEqual(earthPowerCameraContactsV1(grid, fresh, { ...target, x: 900 }), []);
  assert.deepEqual(earthPowerCameraContactsV1(grid, setEarthPowerControlV1(grid, fresh, 'a', false, 1), target), []);
  const noAlarm = structuredClone(grid);
  noAlarm.links = noAlarm.links.filter(link => link.to !== 'alarm-a');
  assert.deepEqual(earthPowerCameraContactsV1(noAlarm, createEarthPowerStateV1(noAlarm), target), []);
});

test('JSON restoration preserves cuts and open exits but rejects malformed or foreign state', () => {
  const grid = fixture();
  const cut = setEarthPowerControlV1(grid, createEarthPowerStateV1(grid), 'main', false, 1);
  const opened = interactEarthPowerV1(grid, cut, body(510), 2).state;
  assert.deepEqual(restoreEarthPowerStateV1(JSON.parse(JSON.stringify(opened)), grid), opened);
  for (const value of [
    { ...opened, gridId: 'another-level' }, { ...opened, disabledIds: ['nonexistent'] },
    { ...opened, disabledIds: ['light-a'] }, { ...opened, disabledIds: ['a', 'a'] },
    { ...opened, changedAt: -1 }, { ...opened, manualDoorIds: ['main'] }, { ...opened, lastNodeId: 'foreign' },
  ]) assert.equal(restoreEarthPowerStateV1(value, grid), null);
  assert.deepEqual(restoreEarthPowerStateV1(undefined, grid), createEarthPowerStateV1(grid));
  assert.notEqual(restoreEarthPowerStateV1(opened, grid).disabledIds, opened.disabledIds);
});

test('untrusted graphs reject missing links, out-of-world sensors, unsafe exits and duplicate IDs', () => {
  const variants = [
    grid => grid.links.push({ from: 'absent', to: 'a' }),
    grid => { grid.nodes[0].x = -1; },
    grid => { grid.nodes.find(node => node.kind === 'camera').sensor.x = 2000; },
    grid => { grid.nodes.find(node => node.kind === 'camera').alarmId = 'light-a'; },
    grid => { delete grid.nodes.find(node => node.kind === 'door').fallback; },
    grid => { delete grid.nodes.find(node => node.kind === 'lift').fallback; },
    grid => grid.nodes.push({ ...grid.nodes[0] }),
    grid => { grid.nodes[0].sprite = '/assets/../../escape.png'; },
  ];
  for (const mutate of variants) { const grid = fixture(); mutate(grid); assert.ok(validateEarthPowerGridV1(grid, world).length); }
});

test('authored city cameras sit over their real detection fields and use valid graph bindings', () => {
  const city = { ...world, width: 4000, spawn: { x: 160 },
    hazards: [{ id: 'roof-camera', kind: 'electrical-surge', x: 1900, y: 120, width: 180, height: 80 }] };
  const grid = createEarthCityPowerGridV1('earth-field-t-ny-skinner', city);
  assert.deepEqual(validateEarthPowerGridV1(grid, city), []);
  const camera = grid.nodes.find(node => node.kind === 'camera');
  assert.deepEqual(camera.sensor, { x: 1900, y: 120, width: 180, height: 80 });
  assert.ok(camera.x >= 1900 && camera.x < 2080);
  assert.equal(grid.nodes.find(node => node.id === camera.alarmId).kind, 'alarm');
});
