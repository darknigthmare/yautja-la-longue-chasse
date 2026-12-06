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

test('entering a closed island is possible and sets the alert to 4 with the army; an open one, the same island or the sea do nothing', () => {
  assert.deepEqual(C.islesCordonEnterV1(R, 1, 'verdant', 'calder'), {alert: 4, service: 'armee', text: R.text.enter});
  assert.deepEqual(C.islesCordonEnterV1(R, 1, null, 'ironhook'), {alert: 4, service: 'armee', text: R.text.enter});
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

// ——— Adjustments of 6 December 2026: the army on a closed island, sabotage points placed by hand with their props,
// the host's stage in a room. ———
const bundledWorld = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesPathV1";`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundledWorld.outputFiles[0].text).toString('base64'));
const RT = await load('app/game/isles/islesRealtimeV1');
const WORLD = W.createArchipelagoWorldV1(A, 900, LIVING), TILE = WORLD.map.tileMeters;
const DRY = new Set(['sand', 'grass', 'mud', 'road', 'rock', 'savanna', 'snow', 'dirt']), WET = new Set(['ford', 'water']);
const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)];

test('entering a closed island forces the army as the service that answers, whatever the island\'s own service', () => {
  assert.equal(R.responder, 'armee');
  assert.ok(LIVING.people.alert.responders[R.responder]);
  assert.equal(C.islesCordonEnterV1(R, 1, 'verdant', 'calder').service, 'armee');
  assert.equal(LIVING.people.islands.calder.responder, 'police');
  const rules = LIVING.people, calder = WORLD.sites.find(s => s.id === '4.3'), highland = WORLD.sites.find(s => WORLD.placeAt(s.x, s.z)?.islandId === 'highland');
  assert.equal(LIVING.people.islands.highland.responder, 'aucun');
  const answer = (site, service) => {
    const raised = W.islesPeopleTrespassV1(W.createIslesPeopleV1(A.seed), rules, R.closedAlert, site.x, site.z, service);
    const hunter = {x: site.x, y: Math.max(0, WORLD.tileAt(...tileOf(site.x, site.z)).height), z: site.z, cloaked: true, moving: false};
    return {state: raised, events: W.stepIslesPeopleV1(raised, rules, WORLD, hunter, {hour: 12, day: 0}, LIVING.weatherTypes.clair, 0.1).events.filter(e => e.type === 'reinforcements')};
  };
  // Calder (police): with the cordon's service, every level up to 4 is answered by the army, no police officer.
  const army = answer(calder, 'armee');
  assert.equal(army.state.alert.service, 'armee');
  assert.deepEqual(army.events.map(e => [e.service, e.level]), [1, 2, 3, 4].map(level => ['armee', level]));
  // Highland has no service of its own: the army still comes on a closed island.
  assert.ok(answer(highland, 'armee').events.reduce((n, e) => n + e.count, 0) > 0);
  // Without the cordon (a restricted zone, an ordinary alert) the island's own service answers, as before.
  assert.deepEqual(answer(calder, undefined).events.map(e => e.service), ['police', 'police', 'police', 'police']);
  assert.deepEqual(answer(highland, undefined).events, []);
  // The forced service lasts as long as the alert: back to 0 (a lair) or a death, the island's own service answers again.
  assert.equal(W.islesPeopleClearAlertV1(army.state, rules).alert.service, undefined);
  assert.equal(W.islesPeopleAfterDeathV1(army.state, rules).alert.service, undefined);
  // Still on the closed island after the alert fell to 0: a new alert there is the army's again, not the police's.
  const calm = W.islesPeopleClearAlertV1(army.state, rules), forced = W.islesPeopleForceServiceV1(calm, 'armee');
  assert.equal(forced.alert.service, 'armee');
  const again = {...forced, alert: {...forced.alert}};
  const report = W.islesPeopleTrespassV1(again, rules, 1, calder.x, calder.z);
  const hunter = {x: calder.x, y: 0, z: calder.z, cloaked: true, moving: false};
  assert.deepEqual(W.stepIslesPeopleV1(report, rules, WORLD, hunter, {hour: 12, day: 0}, LIVING.weatherTypes.clair, 0.1).events.filter(e => e.type === 'reinforcements').map(e => e.service), ['armee']);
  // Back on an open island with no alert, the forced service is dropped; during an alert it stays.
  assert.equal(W.islesPeopleForceServiceV1(forced, undefined).alert.service, undefined);
  assert.equal(W.islesPeopleForceServiceV1(army.state, undefined).alert.service, 'armee');
});

test('sabotage points are placed by hand: on dry walkable ground of their island, reachable on foot from a zone of it', () => {
  for (const [id, s] of Object.entries(R.sabotages)) {
    assert.ok(Array.isArray(s.point) && s.point.length === 2 && s.offset === undefined, id + ' : coordonnées explicites');
    assert.deepEqual(C.islesCordonSabotagePointV1(R, id), {x: s.point[0], z: s.point[1]});
    const [tx, tz] = tileOf(...s.point), tile = WORLD.tileAt(tx, tz);
    assert.ok(DRY.has(tile.kind) && W.isWalkableV1(WORLD.map, tx, tz), id + ' : sol sec praticable (' + tile.kind + ')');
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) assert.ok(DRY.has(WORLD.tileAt(tx + dx, tz + dz).kind), id + ' : pas un îlot d’une tuile');
    assert.equal(WORLD.placeAt(...s.point)?.islandId, s.island, id);
    // Reachable on foot (4-neighbour walk over walkable tiles) from the zone the data names.
    const site = WORLD.sites.find(item => item.id === s.zone), start = W.nearestWalkableV1(WORLD.map, ...tileOf(site.x, site.z), 40);
    assert.ok(start, id + ' : départ');
    const pad = 300, minX = Math.min(start[0], tx) - pad, minZ = Math.min(start[1], tz) - pad, maxX = Math.max(start[0], tx) + pad, maxZ = Math.max(start[1], tz) + pad;
    const width = maxX - minX + 1, seen = new Uint8Array(width * (maxZ - minZ + 1)), queue = [start];
    seen[(start[1] - minZ) * width + start[0] - minX] = 1;
    let reached = false;
    while (queue.length && !reached) {
      const [x, z] = queue.pop();
      if (x === tx && z === tz) reached = true;
      for (const [a, b] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
        if (a < minX || a > maxX || b < minZ || b > maxZ || seen[(b - minZ) * width + a - minX]) continue;
        seen[(b - minZ) * width + a - minX] = 1;
        if (W.isWalkableV1(WORLD.map, a, b)) queue.push([a, b]);
      }
    }
    assert.ok(reached, id + ' : atteignable à pied depuis la zone ' + s.zone);
  }
  assert.equal(C.islesCordonSabotagePointV1(R, 'nope'), null);
});

test('the props of the sabotages: a line of buoys in the water and a relay box on the shore; equipment on a dam', () => {
  const props = C.islesCordonSabotagePropsV1(R, []);
  for (const prop of props) {
    const s = R.sabotages[prop.sabotage], tile = WORLD.tileAt(...tileOf(prop.x, prop.z));
    assert.ok(Math.hypot(prop.x - s.point[0], prop.z - s.point[1]) <= 90, prop.id + ' : près du point');
    assert.ok(prop.size.every(n => n > 0 && n <= 80) && /^#[0-9a-f]{6}$/i.test(prop.color), prop.id);
    if (prop.kind === 'cable') continue; // A cable runs from the shore into the water.
    if (prop.onDam) assert.equal(tile.kind, 'wall', prop.id + ' : sur le mur du barrage');
    else if (prop.wet) assert.ok(WET.has(tile.kind), prop.id + ' : dans l’eau (' + tile.kind + ')');
    else assert.ok(DRY.has(tile.kind), prop.id + ' : sur la terre ferme (' + tile.kind + ')');
  }
  const of = id => props.filter(p => p.sabotage === id);
  const buoys = of('south-buoys').filter(p => p.kind === 'bouee');
  assert.ok(buoys.length >= 5, 'une ligne de bouées');
  // In a line: every buoy within 2 m of the line through the first and the last.
  const [a, b] = [buoys[0], buoys.at(-1)], len = Math.hypot(b.x - a.x, b.z - a.z);
  for (const p of buoys) assert.ok(Math.abs((b.x - a.x) * (a.z - p.z) - (a.x - p.x) * (b.z - a.z)) / len < 2, p.id);
  assert.ok(of('south-buoys').some(p => p.kind === 'relais' && !p.wet));
  assert.ok(of('dam-relay').some(p => p.onDam) && of('dam-relay').some(p => p.kind === 'relais' && !p.wet));
  // Once sabotaged, the lamps go out; the rest stays.
  const after = C.islesCordonSabotagePropsV1(R, ['south-buoys']);
  assert.ok(of('south-buoys').some(p => p.live) && !after.some(p => p.sabotage === 'south-buoys' && p.live));
  assert.equal(after.filter(p => p.sabotage === 'south-buoys').length, of('south-buoys').filter(p => !p.live).length);
  assert.deepEqual(after.filter(p => p.sabotage === 'dam-relay'), of('dam-relay'));
});

test('in a room every hunter follows the host\'s stage (the eldest of the presence, as for the clock); alone, his own', () => {
  const hunters = [{id: 'a', name: 'A', joinedAt: 1}, {id: 'b', name: 'B', joinedAt: 2}];
  const msg = (from, stage) => ({type: 'cordon', from, stage});
  // The guest takes the eldest's stage, even lower than his own; a companion's message is ignored.
  let room = C.islesCordonRoomStageV1(null, [msg('a', 2), msg('b', 5)], {self: 'b', hunters});
  assert.deepEqual(room, {held: {from: 'a', stage: 2}, stage: 2});
  room = C.islesCordonRoomStageV1(room.held, [], {self: 'b', hunters});
  assert.equal(room.stage, 2);
  room = C.islesCordonRoomStageV1(room.held, [msg('a', 4)], {self: 'b', hunters});
  assert.equal(room.stage, 4);
  // The host himself plays his own stage.
  assert.equal(C.islesCordonRoomStageV1({from: 'a', stage: 3}, [msg('a', 3)], {self: 'a', hunters}).stage, null);
  // The host left: the new eldest has not spoken yet, the guest falls back on his own stage until it does.
  const left = C.islesCordonRoomStageV1({from: 'a', stage: 4}, [], {self: 'c', hunters: [{id: 'b', name: 'B', joinedAt: 2}, {id: 'c', name: 'C', joinedAt: 3}]});
  assert.deepEqual(left, {held: null, stage: null});
  assert.equal(C.islesCordonRoomStageV1(null, [], {self: 'b', hunters: []}).stage, null);
  // A stage out of the cordon is bounded.
  assert.equal(C.islesCordonRoomStageV1(null, [msg('a', 99)], {self: 'b', hunters}, C.islesCordonLastStageV1(R)).stage, 6);
  // The room carries it, checked like every message.
  assert.deepEqual(RT.islesRealtimeParseV1('cordon', {from: 'a', stage: 3}), {type: 'cordon', from: 'a', stage: 3});
  for (const stage of [0, 2.5, -1, 33, '3', null]) assert.equal(RT.islesRealtimeParseV1('cordon', {from: 'a', stage}), null, String(stage));
});

test('Hollowpine 2.2 (decision of 6 December 2026): a mountain lake closed by an arch dam, the relay on its dry abutment; 2.7 keeps an ordinary lake', () => {
  const dam = R.sabotages['dam-relay'];
  assert.equal(dam.zone, '2.2');
  const site = WORLD.sites.find(item => item.id === '2.2'), [px, pz] = tileOf(...dam.point);
  // Around the relay (within 120 m): the dam wall, the water of the lake behind it, waded at altitude like every mountain lake.
  let wall = 0, lake = 0, lakeHeight = null;
  for (let dz = -60; dz <= 60; dz++) for (let dx = -60; dx <= 60; dx++) {
    const tile = WORLD.tileAt(px + dx, pz + dz);
    if (tile.kind === 'wall') wall++;
    if (tile.kind === 'ford') { lake++; lakeHeight = tile.height; }
  }
  assert.ok(wall >= 60, 'mur du barrage : ' + wall);
  assert.ok(lake >= 2000, 'lac : ' + lake + ' tuiles');
  assert.ok(lakeHeight > 100, 'lac de montagne, en altitude : ' + lakeHeight);
  // The dam stands between the lake and the relay: walking west from the pad meets the wall before the water.
  let x = px, first = null;
  while (x > px - 60 && !first) { const k = WORLD.tileAt(--x, pz - 30).kind; if (k === 'wall' || k === 'ford') first = k; }
  assert.equal(first, 'wall');
  assert.equal(WORLD.placeAt(site.x, site.z)?.islandId, 'hollowpine');
  // Deterministic: the same seed gives the same lake.
  const again = W.createArchipelagoWorldV1(A, 900, LIVING);
  for (let k = 0; k < 50; k++) assert.deepEqual(again.tileAt(px - 40 + k, pz - 30), WORLD.tileAt(px - 40 + k, pz - 30));
  // 2.7: no dam prop and no relay there any more.
  const flats = WORLD.sites.find(item => item.id === '2.7');
  assert.ok(C.islesCordonSabotagePropsV1(R, []).every(p => Math.hypot(p.x - flats.x, p.z - flats.z) > 1500));
});

// QA recette 2026-12-06 (BUG-B): every island of a cordon stage has a display name (the sea zone and its rigs included),
// so "Le cordon d'ARGOS recule : …" never shows a raw id such as "sea" or "sable-7".
test('every cordon stage island has a display name in the archipelago data', async () => {
  const cordon = await json('app/game/data/islesCordonV1.json');
  const arch = await json('app/game/data/islesArchipelagoV1.json');
  const names = new Map([...arch.islands, arch.chain, ...arch.islets, arch.seaZone, ...arch.seaZone.rigs].map(land => [land.id, land.name]));
  for (const stage of cordon.stages) for (const id of stage.islands) assert.ok(names.get(id), 'nom manquant : ' + id);
  assert.equal(names.get('sable-7'), 'Plateforme Sable-7');
});

// QA recette 2026-12-06 (BUG-A): the second heat source of Frost Isle stands on the glacier, east of its centre (the west is sea).
test('the helicopter heat source of the glacier is east of the zone centre', async () => {
  const bosses = await json('app/game/data/islesBossesV1.json');
  const engine = bosses.heat.sources.find(source => source.zone === '13.3');
  assert.ok(engine.offset[0] > 0, JSON.stringify(engine));
});
