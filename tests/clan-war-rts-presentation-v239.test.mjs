import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/clanWarRts25dRendererV234';",
  "export * from './app/game/systems/clanWarRtsTraversalPresentationV239';",
  "export * from './app/game/systems/clanWarRtsTraversalMissionsV239';",
  "export * from './app/game/systems/clanWarBibleV6';",
].join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const create = (id = 'W3-RTS09') => api.createWarRts25dV239(id, api.DEFAULT_WAR_RULES_V6);
const viewport = { width: 1365, height: 900 };
const project = (point, state, camera) => api.rtsWorldToScreenV234(point, state, camera, viewport);

test('all three canopy planes round-trip screen orders at several zooms and smooth terrain positions', () => {
  const state = create();
  for (const level of [0, 1, 2]) for (const zoom of [.6, 1, 1.65]) for (const at of [{ x: 595, y: 560 }, { x: 900, y: 1130 }, { x: 1895, y: 740 }]) {
    const camera = { x: 1200, y: 1050, zoom, level }, point = { ...at, level };
    const back = api.rtsScreenToWorldV234(project(point, state, camera), state, camera, viewport);
    assert.equal(back.level, level);
    assert.ok(Math.hypot(back.x - point.x, back.y - point.y) < .02, JSON.stringify({ level, zoom, point, back }));
  }
});

test('drawn height uses the mission layer and never confuses an obstacle size with ground elevation', () => {
  const state = create(), point = { x: 595, y: 560 }, camera = { x: 595, y: 560, level: 0, zoom: 1.2 };
  const low = project({ ...point, level: 0 }, state, camera), high = project({ ...point, level: 2 }, state, camera);
  assert.ok(Math.abs((low.y - high.y) - state.missionV239.levels[2].elevation * camera.zoom) < 1e-8);
  assert.deepEqual(project({ ...point, elevation: 999 }, state, camera), low);
  const raisedCamera = { ...camera, level: 2 };
  assert.deepEqual(project({ ...point, level: 2 }, state, raisedCamera), { x: viewport.width / 2, y: viewport.height / 2 });
});

test('selection follows a physical plane and does not pick someone on a different height', () => {
  const state = create(), unit = state.units.find(unit => unit.side === 'ally' && unit.unitId === 'W3-U12');
  state.units = [unit]; state.missionV239.unitLevels[unit.id] = 1;
  const camera = { x: unit.x, y: unit.y, zoom: 1, level: 1 }, at = project(unit, state, camera), click = { x: at.x, y: at.y - 24 };
  assert.equal(api.rtsHitUnitV234(click, state, camera, viewport, 'ally')?.id, unit.id);
  const groundCamera = { ...camera, level: 0 }, groundAt = project(unit, state, groundCamera);
  assert.equal(api.rtsHitUnitV234({ x: groundAt.x, y: groundAt.y - 24 }, state, groundCamera, viewport, 'ally'), null);
});

test('real boat passengers are excluded from ground hit-testing while the awaiting group is selectable', () => {
  const state = create('W3-RTS13'), boat = state.missionV239.boarding, passenger = state.units.find(unit => unit.id === boat.passengerIds[0]);
  const camera = { x: boat.x, y: boat.y, zoom: 1, level: 0 }, p = project(passenger, state, camera);
  assert.equal(api.rtsHitUnitV234({ x: p.x, y: p.y - 24 }, state, camera, viewport, 'ally'), null);
  const awaiting = state.units.find(unit => unit.id === boat.plannedUnitIds[0]), q = project(awaiting, state, camera);
  assert.equal(api.rtsHitUnitV234({ x: q.x, y: q.y - 24 }, state, camera, viewport, 'ally')?.id, awaiting.id);
});

test('an in-progress connection draws an intermediate height rather than snapping to either floor', () => {
  const state = create(), unit = state.units.find(unit => unit.side === 'ally' && unit.unitId === 'W3-U12');
  const connection = state.missionV239.connections.find(item => item.kind === 'anchor');
  state.missionV239.unitLevels[unit.id] = 1;
  state.missionV239.transits = [{ unitId: unit.id, connectionId: connection.id, kind: 'connection', from: connection.from, to: connection.to, progress: 1.5, required: 3 }];
  const camera = { x: unit.x, y: unit.y, zoom: 1, level: 1 }, same = project({ x: unit.x, y: unit.y, level: 1 }, state, camera), actual = project(unit, state, camera);
  assert.ok(Math.abs(same.y - actual.y - (225 - 110) / 2) < 1e-8);
});

test('tree fading requires both actual body overlap and the prop being in front', () => {
  const prop = { x: 100, y: 100, width: 180, height: 240 }, actor = { x: 150, y: 200, width: 38, height: 65, depth: 100 };
  assert.equal(api.rtsOccludingPropOpacityV239(prop, 120, [actor]), .26);
  assert.equal(api.rtsOccludingPropOpacityV239(prop, 90, [actor]), 1);
  assert.equal(api.rtsOccludingPropOpacityV239(prop, 120, [{ ...actor, x: 290 }]), 1);
  assert.equal(api.rtsOccludingPropOpacityV239(prop, 120, []), 1);
  assert.equal(api.rtsPlaneOpacityV239(2, 0), .18);
  assert.equal(api.rtsPlaneOpacityV239(0, 0), 1);
});

test('prop visibility bounds preserve the pivot and shared intact/broken reference scale', () => {
  const art = { width: 300, height: 240, pivot: [150, 220], referenceHeight: 200, visibleBounds: [20, 30, 280, 220] };
  assert.deepEqual(api.rtsSpriteBoundsV239(art, 500, 300, 100), { x: 435, y: 205, width: 130, height: 95 });
});
