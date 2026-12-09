import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/clanWarRts25dRendererV234';",
  "export * from './app/game/systems/clanWarRtsBeaconMissionsV241';",
  "export * from './app/game/systems/clanWarBibleV6';",
].join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const create = () => api.createWarRts25dV241('W3-RTS15', api.DEFAULT_WAR_RULES_V6);
const viewport = { width: 1363, height: 936 };

test('orders projected onto either island level return to the same ground point at every supported zoom', () => {
  const state = create();
  for (const level of [0, 1]) for (const zoom of [.6, 1.05, 1.65]) for (const at of [{ x: 700, y: 1040 }, { x: 1135, y: 930 }, { x: 1395, y: 950 }]) {
    const camera = { x: 1100, y: 1100, zoom, level }, point = { ...at, level };
    const screen = api.rtsWorldToScreenV234(point, state, camera, viewport);
    const back = api.rtsScreenToWorldV234(screen, state, camera, viewport);
    assert.equal(back.level, level);
    assert(Math.hypot(back.x - point.x, back.y - point.y) < .02, JSON.stringify({ point, back }));
  }
});

test('native stair crossing draws a progressive elevation and selects the same body only on its arrival level', () => {
  let state = create();
  const scoutId = state.units.find(unit => unit.side === 'ally' && unit.unitId === 'W3-U02').id;
  const stairs = state.missionV241.connections[0];
  const command = api.commandWarRts25dV241(state, { kind: 'mission-action', actionId: `${stairs.id}-up`, unitIds: [scoutId] });
  assert(command.accepted, command.message); state = command.state;
  let sawTransit = false;
  for (let step = 0; step < 1000 && api.warRtsUnitLevelV241(state, scoutId) === 0; step++) {
    state = api.stepWarRts25dV241(state, .1);
    const transit = state.missionV241.transits.find(item => item.unitId === scoutId);
    if (!transit || transit.progress <= 0 || transit.progress >= transit.required) continue;
    sawTransit = true;
    const unit = state.units.find(candidate => candidate.id === scoutId), camera = { ...unit, level: 0, zoom: 1 };
    const base = api.rtsWorldToScreenV234({ x: unit.x, y: unit.y, level: 0 }, state, camera, viewport);
    const body = api.rtsWorldToScreenV234(unit, state, camera, viewport);
    const height = state.missionV241.levels[1].elevation * transit.progress / transit.required;
    assert(Math.abs(base.y - body.y - height) < 1e-7);
    assert.equal(api.rtsHitUnitV234({ x: body.x, y: body.y - 24 }, state, camera, viewport, 'ally'), null, 'a body in transit is not a new order target');
  }
  assert(sawTransit); assert.equal(api.warRtsUnitLevelV241(state, scoutId), 1);
  const unit = state.units.find(candidate => candidate.id === scoutId);
  for (const level of [0, 1]) {
    const camera = { x: unit.x, y: unit.y, level, zoom: 1 }, at = api.rtsWorldToScreenV234(unit, state, camera, viewport);
    const hit = api.rtsHitUnitV234({ x: at.x, y: at.y - 24 }, state, camera, viewport, 'ally');
    assert.equal(hit?.id ?? null, level === 1 ? scoutId : null);
  }
});

test('each stair action is attached to one known canonical target and both endpoint heights remain discoverable', () => {
  const state = create(), targets = api.warRtsMissionTargetsV241(state), people = state.units.filter(unit => unit.side === 'ally').map(unit => unit.id);
  const actions = api.warRtsMissionActionsV241(state, people);
  for (const connection of state.missionV241.connections) {
    const target = targets.filter(target => target.id === connection.id);
    assert.equal(target.length, 1); assert.equal(target[0].known, true);
    const options = actions.filter(action => action.targetId === connection.id);
    assert.equal(options.length, 2);
    assert(options.some(action => action.id.endsWith('-up') && action.enabled));
    assert(options.some(action => action.id.endsWith('-down') && !action.enabled));
    assert.notEqual(connection.from.level, connection.to.level);
  }
});
