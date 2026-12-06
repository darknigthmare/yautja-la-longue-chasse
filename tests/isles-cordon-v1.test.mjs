import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const load = async file => {
  const bundled = await build({stdin: {contents: 'export * from "./' + file + '";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
const C = await load('app/game/isles/islesCordonV1');
const S = await load('app/game/isles/islesSaveV1');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const R = await json('app/game/data/islesCordonV1.json');
const A = await json('app/game/data/islesArchipelagoV1.json');
const M = await json('app/game/data/islesMissionsV1.json');
const BOSSES = await json('app/game/data/islesBossesV1.json');
const SIEGE = await json('app/game/data/islesSiegeIronhookV1.json');
const LIVING = await json('app/game/data/islesLivingWorldV1.json');
const missionIslands = Object.fromEntries([...M.list, SIEGE.mission].map(m => [m.id, m.island]));
const progress = (more = {}) => ({reputation: 1, missions: {}, lairs: [], cordon: null, missionIslands, ...more});
const stageOf = more => C.islesCordonStageV1(R, progress(more)).stage;
const ALL_SABOTAGES = {stage: 1, sabotages: ['south-buoys', 'dam-relay'], flags: []};

test('the data: stages 1 to 6 in order, the order A of the Hale arc chosen on 6 December 2026', () => {
  assert.deepEqual(R.stages.map(s => s.stage), [1, 2, 3, 4, 5, 6]);
  const at = id => C.islesCordonIslandStageV1(R, id);
  for (const id of ['verdant', 'shallows', 'tallgrass', 'saltmarsh']) assert.equal(at(id), 1, id);
  for (const id of ['redmesa', 'hollowpine', 'solana']) assert.equal(at(id), 2, id);
  for (const id of ['calder', 'eastbank', 'steelwater', 'ember', 'navigator', 'breakwater', 'gull-rock', 'cinder-rocks', 'little-ember']) assert.equal(at(id), 3, id);
  for (const id of ['halcyon-cay', 'highland', 'frost-isle']) assert.equal(at(id), 4, id);
  for (const id of ['grayhaven', 'blackrock']) assert.equal(at(id), 5, id);
  assert.equal(at('ironhook'), 6);
  // The gates follow the reputations of section 14.1: 3, 5, 7, 9, 10.
  assert.deepEqual(R.stages.slice(1).map(s => s.opens.reputation), [3, 5, 7, 9, 10]);
  assert.deepEqual(R.stages.slice(1).map(s => s.opens.sabotage ?? s.opens.mission ?? null), ['south-buoys', 'dam-relay', 'I-MP-06', 'I-MP-08', null]);
  assert.equal(R.closedAlert, 4);
});

test('every island, islet and the chain of the archipelago is in exactly one stage; the sea and unknown places stay open', () => {
  const ids = [...A.islands.map(i => i.id), A.chain.id, ...A.islets.map(i => i.id)];
  const listed = R.stages.flatMap(s => s.islands);
  for (const id of ids) assert.equal(listed.filter(item => item === id).length, 1, id);
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(C.islesCordonOpenV1(R, 1, ''));
  assert.ok(C.islesCordonOpenV1(R, 1, 'nihon'));
});

test('section 14.1 rule: each sabotage and each mission of a gate lies on an island already open at the stage before', () => {
  for (const stage of R.stages.slice(1)) {
    const gate = stage.opens;
    const island = gate.sabotage ? R.sabotages[gate.sabotage].island : gate.mission ? missionIslands[gate.mission] : null;
    if (!island) continue;
    assert.ok(C.islesCordonIslandStageV1(R, island) < stage.stage, stage.stage + ' ' + island);
  }
  for (const [id, s] of Object.entries(R.sabotages)) {
    const zones = s.island === A.chain.id ? A.chain.zones : A.islands.find(i => i.id === s.island).zones;
    assert.ok(zones.some(z => z.id === s.zone), id);
    assert.ok(s.seconds > 0 && s.radius > 0 && s.prompt && s.done, id);
  }
});

test('a new profile opens stage 1; the gates open in order and need both the reputation and the sabotage or mission', () => {
  assert.equal(stageOf({}), 1);
  assert.deepEqual(C.islesCordonClosedV1(R, 1).slice(0, 3), ['redmesa', 'hollowpine', 'solana']);
  assert.equal(stageOf({reputation: 3}), 1);
  assert.equal(stageOf({reputation: 2, cordon: {stage: 1, sabotages: ['south-buoys'], flags: []}}), 1);
  assert.equal(stageOf({reputation: 3, cordon: {stage: 1, sabotages: ['south-buoys'], flags: []}}), 2);
  // The dam relay alone does not skip the buoys.
  assert.equal(stageOf({reputation: 10, cordon: {stage: 1, sabotages: ['dam-relay'], flags: []}}), 1);
  assert.equal(stageOf({reputation: 5, cordon: ALL_SABOTAGES}), 3);
  assert.equal(stageOf({reputation: 7, cordon: ALL_SABOTAGES, missions: {'I-MP-06': 'done'}}), 4);
  assert.equal(stageOf({reputation: 9, cordon: ALL_SABOTAGES, missions: {'I-MP-06': 'done', 'I-MP-08': 'done'}}), 5);
  assert.equal(stageOf({reputation: 10, cordon: ALL_SABOTAGES, missions: {'I-MP-06': 'done', 'I-MP-08': 'done'}}), 6);
  assert.equal(stageOf({reputation: 10, cordon: ALL_SABOTAGES, missions: {'I-MP-06': 'done'}}), 4);
});

test('a stage once opened stays open when the reputation falls (a grave fault), and the next gates go on from it', () => {
  assert.equal(stageOf({reputation: 1, cordon: {stage: 3, sabotages: ['south-buoys', 'dam-relay'], flags: []}}), 3);
  assert.equal(stageOf({reputation: 7, cordon: {stage: 3, sabotages: [], flags: []}, missions: {'I-MP-06': 'done'}}), 4);
});

test('the end of the Hale arc: leaving Hale to ARGOS drops the cordon for good (cordonDown, ironhookEarly from the data)', () => {
  const flags = BOSSES.bosses.hale.choice.options.argos.flags;
  assert.deepEqual(C.islesCordonStageV1(R, progress({cordon: C.islesCordonSaveV1(null, {flags})})), {stage: 6, by: 'flag'});
  assert.equal(stageOf({cordon: {stage: 1, sabotages: [], flags: ['cordonDown']}}), 5);
  assert.equal(stageOf({cordon: {stage: 1, sabotages: [], flags: ['weaponRecovered', 'tribunal']}}), 1);
  // The other two ends open nothing by themselves.
  for (const option of ['finish', 'cold']) assert.equal(stageOf({cordon: C.islesCordonSaveV1(null, {flags: BOSSES.bosses.hale.choice.options[option].flags})}), 1, option);
});

test('old saves are never locked out: a mission already done opens at least the stage of its island, a lair held its own', () => {
  assert.deepEqual(C.islesCordonStageV1(R, progress({missions: {'I-MP-05': 'done'}})), {stage: 2, by: 'missions'});
  assert.equal(stageOf({missions: {'I-MP-04': 'done'}}), 3);
  assert.equal(stageOf({missions: {'I-MP-07': 'done'}}), 4);
  assert.equal(stageOf({missions: {'I-MP-08': 'done'}, reputation: 9}), 5);
  assert.equal(stageOf({missions: {'I-MP-02': 'done'}}), 1);
  assert.equal(stageOf({lairs: ['verdant-chutes']}), 1);
  assert.equal(C.islesCordonStageV1({...R, lairStages: {'x-lair': 3}}, progress({lairs: ['x-lair']})).stage, 3);
  // Every mission of an old save keeps its own island open.
  for (const mission of M.list) assert.ok(C.islesCordonOpenV1(R, stageOf({missions: {[mission.id]: 'done'}}), mission.island), mission.id);
});

test('entering a closed island is possible and sets the alert to 4; an open one, the same island or the sea do nothing', () => {
  assert.deepEqual(C.islesCordonEnterV1(R, 1, 'verdant', 'calder'), {alert: 4, text: R.text.enter});
  assert.deepEqual(C.islesCordonEnterV1(R, 1, null, 'ironhook'), {alert: 4, text: R.text.enter});
  assert.equal(C.islesCordonEnterV1(R, 1, 'calder', 'calder'), null);
  assert.equal(C.islesCordonEnterV1(R, 3, 'verdant', 'calder'), null);
  assert.equal(C.islesCordonEnterV1(R, 1, 'verdant', ''), null);
  assert.equal(C.islesCordonEnterV1(R, 5, 'calder', 'ironhook').alert, 4);
  assert.equal(C.islesCordonEnterV1(R, 6, 'calder', 'ironhook'), null);
});

test('a sabotage: hold G near its point for its seconds; letting go or walking away starts again; closed or done ones are not offered', () => {
  const points = {'south-buoys': {x: 100, z: 100}, 'dam-relay': {x: 5000, z: 5000}};
  const step = (state, more) => C.stepIslesCordonSabotageV1(R, state, {stage: 1, done: [], hunter: {x: 102, z: 100}, held: true, dt: 1, pointOf: id => points[id], ...more});
  let out = step(C.createIslesCordonSabotageV1(), {});
  assert.equal(out.near.id, 'south-buoys'); assert.equal(out.done, null);
  for (let i = 0; i < 3; i++) out = step(out.state, {});
  assert.ok(Math.abs(out.near.progress - 4 / R.sabotages['south-buoys'].seconds) < 1e-9);
  out = step(out.state, {held: false});
  assert.equal(out.state.seconds, 0);
  let done = null;
  for (let i = 0; i < 10 && !done; i++) { out = step(out.state, {}); done = out.done; }
  assert.equal(done, 'south-buoys');
  assert.equal(step(C.createIslesCordonSabotageV1(), {done: ['south-buoys']}).near, null);
  assert.equal(step(C.createIslesCordonSabotageV1(), {hunter: {x: 140, z: 100}}).near, null);
  // The dam relay is on Hollowpine: not offered while Hollowpine is closed.
  assert.equal(step(C.createIslesCordonSabotageV1(), {hunter: {x: 5000, z: 5000}}).near, null);
  assert.equal(step(C.createIslesCordonSabotageV1(), {stage: 2, hunter: {x: 5000, z: 5000}}).near.id, 'dam-relay');
  assert.deepEqual(C.islesCordonSabotagesOpenV1(R, 2, ['south-buoys']), ['dam-relay']);
});

test('missions of a closed island do not start; the one under way is never cut', () => {
  const at2 = C.islesCordonMissionsV1(R, M, 2, null).list.map(m => m.id);
  assert.ok(at2.includes('I-MP-03') && at2.includes('I-MP-05'));
  assert.ok(!at2.includes('I-MP-04') && !at2.includes('I-MP-06') && !at2.includes('I-MP-07'));
  assert.ok(C.islesCordonMissionsV1(R, M, 2, 'I-MP-04').list.some(m => m.id === 'I-MP-04'));
  const withSiege = {...M, list: [...M.list, SIEGE.mission]};
  assert.ok(!C.islesCordonMissionsV1(R, withSiege, 5, null).list.some(m => m.id === SIEGE.mission.id));
  assert.ok(C.islesCordonMissionsV1(R, withSiege, 6, null).list.some(m => m.id === SIEGE.mission.id));
});

test('the HUD line of the next gate and the line of a stage opened', () => {
  const names = {island: id => ({shallows: 'The Shallows', redmesa: 'Redmesa', hollowpine: 'Hollowpine', solana: 'Solana'})[id] ?? id, mission: id => id};
  const line = C.islesCordonNextTextV1(R, 1, progress({reputation: 4}), names);
  assert.match(line, /Redmesa, Hollowpine, Solana/);
  assert.match(line, /✓ réputation 3/);
  assert.match(line, /saboter les bouées sonar du sud \(The Shallows\)/);
  assert.equal(C.islesCordonNextTextV1(R, 6, progress()), R.text.all);
  assert.match(C.islesCordonOpenedTextV1(R, 1, 2, names.island), /Redmesa, Hollowpine, Solana/);
  assert.equal(C.islesCordonOpenedTextV1(R, 2, 2), null);
});

test('the kept cordon: the stage only grows, a sabotage and a flag are kept once', () => {
  let saved = C.islesCordonSaveV1(null, {sabotage: 'south-buoys', stage: 2});
  assert.deepEqual(saved, {stage: 2, sabotages: ['south-buoys'], flags: []});
  saved = C.islesCordonSaveV1(saved, {sabotage: 'south-buoys', stage: 1, flags: ['cordonDown', 'cordonDown']});
  assert.deepEqual(saved, {stage: 2, sabotages: ['south-buoys'], flags: ['cordonDown']});
});

test('save: `cordon` is optional, survives a JSON round trip, and a damaged one is dropped or bounded', () => {
  const old = S.migrateIslesProfileV1({honor: 10, missions: {'I-MP-05': 'done'}});
  assert.equal('cordon' in old, false);
  const profile = {...S.defaultIslesProfileV1(), cordon: {stage: 3, sabotages: ['south-buoys', 'dam-relay'], flags: ['cordonDown']}};
  assert.deepEqual(S.migrateIslesProfileV1(JSON.parse(JSON.stringify(profile))).cordon, profile.cordon);
  assert.deepEqual(S.migrateIslesProfileV1({cordon: {stage: 99, sabotages: ['x', 3, 'x'], flags: 'no'}}).cordon, {stage: 6, sabotages: ['x'], flags: []});
  assert.equal('cordon' in S.migrateIslesProfileV1({cordon: {stage: 1, sabotages: [], flags: []}}), false);
  assert.equal('cordon' in S.migrateIslesProfileV1({cordon: [1, 2]}), false);
  assert.equal('cordon' in S.migrateIslesProfileV1({cordon: 'stage 6'}), false);
  assert.deepEqual(S.migrateIslesProfileV1({cordon: {stage: 2.5, sabotages: ['a'.repeat(41)], flags: ['ironhookEarly']}}).cordon, {stage: 1, sabotages: [], flags: ['ironhookEarly']});
  const store = new Map();
  const storage = {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v)};
  assert.ok(S.saveIslesProfileV1(storage, profile));
  assert.deepEqual(S.loadIslesProfileV1(storage).profile.cordon, profile.cordon);
});

test('the closed-island alert is a level the people of the archipelago have (the army answers at 4)', () => {
  assert.ok(LIVING.people.alert.max >= R.closedAlert);
  assert.ok(Object.keys(LIVING.people.alert.responders.armee[String(R.closedAlert)]).length > 0);
});
