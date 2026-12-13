import assert from 'node:assert/strict';
import test from 'node:test';
import {load, json, dryOn, WORLD} from './isles-grayhaven-helpers.mjs';

const C = await load('app/game/isles/islesCordonV1');
const X = await load('app/game/isles/islesGrayhavenCordonV1');
const BASE = await json('app/game/data/islesCordonV1.json');
const E = await json('app/game/data/islesGrayhavenCordonV1.json');
const M = await json('app/game/data/islesMissionsV1.json');
const SIEGE = await json('app/game/data/islesSiegeIronhookV1.json');
const R = X.islesGrayhavenCordonRulesV1(BASE, E);
const HALE = Object.fromEntries(M.list.map(m => [m.id, 'done']));
const stageOf = (sabotages, missions = HALE, reputation = 10, stage = 1) =>
  C.islesCordonStageV1(R, X.islesGrayhavenCordonProgressV1(E, {reputation, missions, lairs: [], cordon: {stage, sabotages, flags: []}})).stage;

test('six sabotages, one for each stage of the cordon, each on an island of its own stage', () => {
  assert.deepEqual(E.list.map(e => e.stage), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(E.list.map(e => e.id), ['south-buoys', 'dam-relay', 'ember-radar', 'polar-relay', 'wall-relay', 'ironhook-radars']);
  assert.deepEqual(BASE.stages.map(s => s.stage), [1, 2, 3, 4, 5, 6]);
  const list = X.islesGrayhavenCordonListV1(R, E, 6, []);
  assert.equal(list.length, 6);
  for (const item of list) assert.equal(C.islesCordonIslandStageV1(R, item.island), item.stage, item.id + ' : sur une île de son étape');
  assert.deepEqual(list.map(i => i.island), ['shallows', 'hollowpine', 'ember', 'frost-isle', 'grayhaven', 'ironhook']);
  assert.equal(list[2].mission, 'I-MP-06');
  assert.equal(list[5].mission, SIEGE.mission.id);
  assert.ok(M.list.some(m => m.id === 'I-MP-06' && m.island === 'ember' && m.steps.some(s => s.kind === 'hold')));
  assert.ok(SIEGE.mission.steps.some(s => s.kind === 'hold' && s.zone === 'I.4'));
  for (const e of E.list) assert.ok(e.id.length <= 40);
});

test('the rules of the cordon gain the new points and their gates; the data of the cordon is not changed, and twice gives the same', async () => {
  assert.deepEqual(Object.keys(R.sabotages), ['south-buoys', 'dam-relay', 'polar-relay', 'wall-relay']);
  assert.deepEqual(R.stages.map(s => s.opens ?? null), [null, {reputation: 3, sabotage: 'south-buoys'}, {reputation: 5, sabotage: 'dam-relay'},
    {reputation: 7, mission: 'I-MP-06'}, {reputation: 9, mission: 'I-MP-08', sabotage: 'polar-relay'}, {reputation: 10, sabotage: 'wall-relay'}]);
  assert.deepEqual(BASE, await json('app/game/data/islesCordonV1.json'));
  assert.deepEqual(X.islesGrayhavenCordonRulesV1(R, E), R);
  assert.equal(R.sabotages['south-buoys'], BASE.sabotages['south-buoys']);
});

test('each sabotage opens the next stage, with the reputation; a stage already open in a profile stays open', () => {
  assert.equal(stageOf([], {}, 10), 1);
  assert.equal(stageOf(['south-buoys'], {}, 10), 2);
  assert.equal(stageOf(['south-buoys', 'dam-relay'], {}, 10), 3);
  assert.equal(stageOf(['south-buoys', 'dam-relay'], {'I-MP-06': 'done'}, 10), 4);
  // The Hale arc done, but the polar relay still stands: Grayhaven stays closed.
  assert.equal(stageOf(['south-buoys', 'dam-relay'], HALE, 10), 4);
  assert.equal(stageOf(['south-buoys', 'dam-relay', 'polar-relay'], HALE, 10), 5);
  assert.equal(stageOf(['south-buoys', 'dam-relay', 'polar-relay'], HALE, 8), 4);
  assert.equal(stageOf(['south-buoys', 'dam-relay', 'polar-relay', 'wall-relay'], HALE, 10), 6);
  assert.equal(stageOf(['south-buoys', 'dam-relay', 'polar-relay', 'wall-relay'], HALE, 9), 5);
  assert.equal(stageOf([], {}, 1, 5), 5);
  // The flag of the end of the Hale arc still opens up to the quarantine.
  assert.equal(C.islesCordonStageV1(R, {reputation: 1, missions: {}, cordon: {stage: 1, sabotages: [], flags: ['cordonDown']}}).stage, 5);
  assert.match(C.islesCordonNextTextV1(R, 4, {reputation: 9, missions: HALE, cordon: null}), /saboter le relais polaire \(frost-isle\)/);
});

test('the new points: placed by hand on dry walkable ground of their island, held with G like the others, their props around them', () => {
  for (const id of ['polar-relay', 'wall-relay']) {
    const s = R.sabotages[id], at = C.islesCordonSabotagePointV1(R, id);
    assert.ok(dryOn(at.x, at.z, s.island), id);
    const site = WORLD.sites.find(item => item.id === s.zone);
    assert.ok(Math.hypot(site.x - at.x, site.z - at.z) < 250, id + ' : près de sa zone');
    assert.ok(s.seconds > 0 && s.radius > 0 && s.prompt.startsWith('Maintenir G'));
  }
  const props = C.islesCordonSabotagePropsV1(R, []);
  for (const prop of props.filter(p => p.sabotage === 'polar-relay' || p.sabotage === 'wall-relay')) {
    const s = R.sabotages[prop.sabotage];
    assert.ok(Math.hypot(prop.x - s.point[0], prop.z - s.point[1]) <= 20 && /^#[0-9a-f]{6}$/i.test(prop.color), prop.id);
  }
  assert.equal(C.islesCordonSabotagePropsV1(R, ['wall-relay']).filter(p => p.sabotage === 'wall-relay' && p.live).length, 0);
  // At stage 5 the relay of the wall is offered; G held for its seconds does it.
  assert.ok(C.islesCordonSabotagesOpenV1(R, 5, ['south-buoys', 'dam-relay', 'polar-relay']).includes('wall-relay'));
  assert.ok(!C.islesCordonSabotagesOpenV1(R, 4, []).includes('wall-relay'));
  const at = C.islesCordonSabotagePointV1(R, 'wall-relay');
  let state = C.createIslesCordonSabotageV1(), done = null;
  for (let i = 0; i < 20 && !done; i++) {
    const out = C.stepIslesCordonSabotageV1(R, state, {stage: 5, done: ['south-buoys', 'dam-relay', 'polar-relay'], hunter: at, held: true, dt: 1, pointOf: id => C.islesCordonSabotagePointV1(R, id)});
    state = out.state; done = out.done;
  }
  assert.equal(done, 'wall-relay');
});

test('the sabotages done by a mission count; with the six, the cordon has fallen for good', () => {
  assert.deepEqual(X.islesGrayhavenCordonDoneV1(E, ['south-buoys'], {'I-MP-06': 'done'}), ['south-buoys', 'ember-radar']);
  assert.deepEqual(X.islesGrayhavenCordonDoneV1(E, ['south-buoys', 'ember-radar'], {'I-MP-06': 'done'}), ['south-buoys', 'ember-radar']);
  const five = ['south-buoys', 'dam-relay', 'ember-radar', 'polar-relay', 'wall-relay'];
  assert.equal(X.islesGrayhavenCordonFallenV1(E, five), false);
  assert.equal(X.islesGrayhavenCordonMissionDoneV1(E, 'I-MP-02', []), null);
  assert.equal(X.islesGrayhavenCordonMissionDoneV1(E, 'I-MP-06', ['south-buoys']).fallen, null);
  assert.equal(X.islesGrayhavenCordonMissionDoneV1(E, 'I-MP-06', five), null);
  const last = X.islesGrayhavenCordonMissionDoneV1(E, 'I-SG-01', five);
  assert.deepEqual([last.id, last.fallen.flag, last.fallen.success], ['ironhook-radars', 'cordonFallen', 'Le cordon tombe']);
  assert.equal(X.islesGrayhavenCordonFallenV1(E, [...five, 'ironhook-radars']), true);
  assert.equal(X.islesGrayhavenCordonTextV1(R, E, 2, ['south-buoys']), 'Cordon : 1 sabotage(s) sur 6 — Prochain point : le relais du barrage (hollowpine)');
  assert.match(X.islesGrayhavenCordonTextV1(R, E, 6, [...five, 'ironhook-radars']), /6 sabotage\(s\) sur 6 — Les six points/);
  assert.deepEqual(X.islesGrayhavenCordonListV1(R, E, 3, ['south-buoys']).map(i => [i.done, i.open]),
    [[true, true], [false, true], [false, true], [false, false], [false, false], [false, false]]);
});
