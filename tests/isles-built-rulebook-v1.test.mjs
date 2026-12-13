import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBuiltRulebookV1";
export * from "./app/game/isles/islesBuiltVolumesV1";
export {ISLES_PROP_KINDS_V1} from "./app/game/isles/islesPropsV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesBuiltRulebookV1.json', 'utf8'));
const volumes = JSON.parse(await readFile('app/game/data/islesBuiltVolumesV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));

/** An oblique lit road, 250 m long (3-4-5), and a street that crosses it at its 100th metre. */
const ROAD = {id: 'oblique', points: [[0, 0], [200, 150]], width: 7, lit: true};
const CROSS = {id: 'traverse', points: [[80 + 60, 60 - 80], [80 - 60, 60 + 80]], width: 6};
const LAMP = rules.objects.lamp, STOP_AT = 111, KERB = 1.15;
const validate = (placements, ctx = {roads: [ROAD]}) => F.islesBuiltValidateV1(rules, placements, ctx);
const rulesOf = issues => issues.map(issue => issue.rule);
const lamps = () => F.islesBuiltLineV1(rules, 'lamp', ROAD);
/** An object beside the oblique road: `along` metres from its start, `edge` metres from the kerb, turned as its rule says. */
function beside(kind, along, edge, side = 1, turn = 0) {
  const offset = ROAD.width / 2 + edge, p = F.islesBuiltRoadPointV1(ROAD, along, side, offset), spot = F.islesBuiltRoadSpotV1(ROAD, p.x, p.z);
  const facing = rules.objects[kind].facing;
  return {kind, x: p.x, z: p.z, yaw: (facing ? F.islesBuiltFacingYawV1(facing, spot, p.x, p.z) : 0) + turn, support: edge < 0 ? 'carriageway' : 'walk'};
}

test('un cahier de règles par objet : tous les objets du monde y sont, avec des règles lisibles', () => {
  for (const kind of F.ISLES_PROP_KINDS_V1) assert.ok(rules.objects[kind], 'cahier de ' + kind);
  for (const kind of ['lamp', 'bus-stop', 'traffic-light', 'bench', 'bin', 'fence', 'sign', 'hydrant']) assert.ok(rules.objects[kind].why.length > 30, kind);
  for (const [kind, rule] of Object.entries(rules.objects)) {
    assert.ok(rule.label && rule.why && rule.radius > 0 && rule.clearance >= 0 && rule.support.length, kind);
    for (const support of rule.support) assert.ok(rules.supports.includes(support), kind + ' : sol inconnu ' + support);
    for (const other of [...Object.keys(rule.away ?? {}), ...(rule.near ?? []), ...(rule.needs ?? []).map(need => need.kind)]) assert.ok(rules.objects[other], kind + ' → ' + other);
    if (rule.kerb) assert.ok(rule.kerb[0] <= rule.kerb[1], kind);
    const text = F.islesBuiltRuleTextV1(rules, kind);
    assert.ok(text.length >= 3 && text.every(line => line.endsWith('.')), kind + ' : ' + text.join(' '));
  }
  for (const limits of Object.values(rules.places)) for (const kind of Object.keys(limits)) assert.ok(rules.objects[kind], kind);
  assert.equal(LAMP.rhythm.step, living.props.lampEvery * 2, 'le pas des lampadaires est celui du monde (tuiles de 2 m)');
  for (const kind of living.props.facing.toRoad) if (rules.objects[kind].facing) assert.equal(rules.objects[kind].facing, 'toRoad', kind + ' regarde la chaussée, comme dans islesPropsV1');
  assert.ok(F.islesBuiltRuleTextV1(rules, 'bus-stop').some(line => /face à la chaussée/.test(line)));
  assert.deepEqual(F.islesBuiltRuleTextV1(rules, 'inconnu'), []);
});

test('géométrie des routes : point le plus proche, côté, carrefours', () => {
  assert.equal(F.islesBuiltRoadLengthV1(ROAD), 250);
  const p = F.islesBuiltRoadPointV1(ROAD, 100, 1, 5), spot = F.islesBuiltRoadSpotV1(ROAD, p.x, p.z);
  assert.ok(Math.abs(spot.along - 100) < 1e-6 && Math.abs(spot.axis - 5) < 1e-6 && Math.abs(spot.edge - 1.5) < 1e-6 && spot.side === 1);
  assert.equal(F.islesBuiltRoadSpotV1(ROAD, ...Object.values(F.islesBuiltRoadPointV1(ROAD, 100, -1, 5)).slice(0, 2)).side, -1);
  const junctions = F.islesBuiltJunctionsV1([ROAD, CROSS], rules.defaults.junctionMergeMeters);
  assert.equal(junctions.length, 1);
  assert.ok(Math.hypot(junctions[0].x - 80, junctions[0].z - 60) < 1e-6);
  // A road that ends on another makes a junction too.
  assert.equal(F.islesBuiltJunctionsV1([ROAD, {id: 'impasse', points: [[40, 30], [40, -50]], width: 5}], 3).length, 1);
});

test('défaut connu : un lampadaire sur deux manquant sur une route oblique', () => {
  const line = lamps();
  assert.equal(line.length, 9, 'un lampadaire tous les 28 m sur 250 m');
  assert.deepEqual(validate(line), [], 'la ligne posée suit le cahier');
  for (const lamp of line) {
    const spot = F.islesBuiltRoadSpotV1(ROAD, lamp.x, lamp.z);
    assert.ok(Math.abs(spot.edge - KERB) < 1e-6, 'à ' + KERB + ' m de la bordure');
    assert.ok(Math.abs(Math.sin(lamp.yaw) * (spot.x - lamp.x) + Math.cos(lamp.yaw) * (spot.z - lamp.z) - spot.axis) < 1e-6, 'la crosse vers la chaussée');
  }
  const holes = validate(line.filter((_, index) => index % 2 === 0));
  assert.deepEqual(rulesOf(holes), ['rhythm', 'rhythm', 'rhythm', 'rhythm']);
  assert.match(holes[0].message, /route « oblique » : il manque 1 lampadaire entre/);
  assert.deepEqual(rulesOf(validate([])), ['rhythm'], 'une route éclairée sans lampadaire');
  assert.deepEqual(validate([], {roads: [{...ROAD, lit: false}]}), [], 'une route non éclairée n\'en exige pas');
  // In staggered rows on both sides the step still holds.
  assert.deepEqual(validate(F.islesBuiltLineV1(rules, 'lamp', ROAD, {alternate: true})), []);
  // A bent road keeps its step round the bend.
  const bent = {id: 'coude', points: [[0, 0], [120, 0], [120, 160]], width: 7, lit: true};
  assert.deepEqual(F.islesBuiltValidateV1(rules, F.islesBuiltLineV1(rules, 'lamp', bent), {roads: [bent]}), []);
  assert.throws(() => F.islesBuiltLineV1(rules, 'bench', ROAD), /pas régulier/);
});

test('défaut connu : un lampadaire qui touche l\'objet voisin', () => {
  const line = lamps(), at = 3.5 * 250 / 9;
  const touching = validate([...line, beside('bench', at + 1.15, KERB)]).filter(issue => issue.rule === 'clearance');
  assert.equal(touching.length, 1);
  assert.match(touching[0].message, /lampadaire touche banc/);
  assert.match(validate([...line, beside('bench', at + 1.5, KERB)]).find(issue => issue.rule === 'clearance').message, /trop près de banc \(0,4 m de vide pour 1 m\)/);
  assert.match(validate([...line, beside('hydrant', at, KERB)]).find(issue => issue.rule === 'clearance').message, /chevauche/);
  assert.deepEqual(validate([...line, beside('bench', at + 2.2, KERB)]), [], 'un mètre de vide suffit');
  assert.ok(Math.abs(F.islesBuiltGapV1(rules, beside('bench', 50, 1), beside('bench', 53, 1)) - 1.2) < 1e-6, 'deux bancs bout à bout : 3 m − 1,8 m');
  // Settling keeps the lamp post, which holds its step, and drops the bench.
  const settled = F.islesBuiltSettleV1(rules, [beside('bench', at + 1.15, KERB), ...line], {roads: [ROAD]});
  assert.deepEqual(settled.dropped.map(item => [item.placement.kind, item.rule]), [['bench', 'clearance']]);
  assert.deepEqual(validate(settled.kept), []);
});

test('un arrêt de bus comme dans la vie : abri ouvert sur la chaussée, banc face à la route, poteau', () => {
  const stop = F.islesBuiltBusStopV1(rules, ROAD, STOP_AT);
  assert.deepEqual(stop.map(item => item.kind), ['bus-stop', 'bench', 'sign']);
  assert.deepEqual(validate([...lamps(), ...stop]), []);
  assert.deepEqual(validate([...lamps(), ...F.islesBuiltBusStopV1(rules, ROAD, STOP_AT, -1)]), [], 'de l\'autre côté aussi');
  const backwards = stop.map(item => item.kind === 'bench' ? {...item, yaw: item.yaw + Math.PI} : item);
  const issues = validate([...lamps(), ...backwards]);
  assert.deepEqual(rulesOf(issues), ['facing']);
  assert.match(issues[0].message, /banc mal tourné : doit faire face à la chaussée/);
  assert.deepEqual(rulesOf(validate([...lamps(), ...stop.filter(item => item.kind !== 'bench')])), ['needs']);
  assert.deepEqual(rulesOf(validate([...lamps(), ...stop.map(item => item.kind === 'bus-stop' ? {...item, yaw: item.yaw + Math.PI / 2} : item)])), ['facing']);
  // Too close to a junction: the street that crosses at the 100th metre is 12 m away.
  assert.ok(validate(stop, {roads: [ROAD, CROSS]}).some(issue => issue.rule === 'junction' && /arrêt de bus à 12,3 m d'un carrefour, 15 m au moins/.test(issue.message)));
  // A bench in a park, far from any road, faces what it likes.
  assert.deepEqual(validate([{kind: 'bench', x: 300, z: -200, yaw: 1, support: 'grass'}]).filter(issue => issue.rule !== 'rhythm'), []);
});

test('défaut connu : trois aires de jeux trop proches dans un parc', () => {
  const park = {id: 'parc-central', kind: 'park', x: 400, z: 400, radius: 80};
  const three = [0, 1, 2].map(k => ({kind: 'playground', x: 380 + k * 20, z: 400, yaw: 0, support: 'grass'}));
  const issues = F.islesBuiltValidateV1(rules, three, {places: [park]});
  assert.deepEqual(rulesOf(issues).sort(), ['place', 'spacing', 'spacing', 'spacing']);
  assert.match(issues.find(issue => issue.rule === 'place').message, /lieu « parc-central » : 3 aire de jeux pour 1 au plus/);
  assert.match(issues.find(issue => issue.rule === 'spacing').message, /deux aire de jeux à 20 m l'un de l'autre, 120 m au moins/);
  const settled = F.islesBuiltSettleV1(rules, three, {places: [park]});
  assert.equal(settled.kept.length, 1);
  assert.deepEqual(F.islesBuiltValidateV1(rules, settled.kept, {places: [park]}), []);
  // A large park may hold two, far apart; a school yard has its own, closer, limit.
  const large = {...park, radius: 130}, two = [{...three[0], x: 320}, {...three[0], x: 480}];
  assert.equal(F.islesBuiltPlaceMostV1(rules, large, 'playground'), 2);
  assert.deepEqual(F.islesBuiltValidateV1(rules, two, {places: [large]}), []);
  assert.equal(F.islesBuiltPlaceMostV1(rules, park, 'bench'), Infinity);
});

test('défaut connu : un motel avec trop peu de portes', () => {
  const motel = F.islesBuiltBuildingV1(volumes, 'motel', {x: -300, z: 0, yaw: 0.4, seed: 11});
  assert.deepEqual(F.islesBuiltValidateV1(rules, [], {buildings: [motel], volumes}), []);
  const issues = F.islesBuiltValidateV1(rules, [], {buildings: [{...motel, doors: motel.doors.slice(0, 2)}], volumes});
  assert.deepEqual(rulesOf(issues), ['doors']);
  assert.match(issues[0].message, /motel : 2 porte\(s\) sur rue pour \d+ attendue\(s\)/);
});

test('sol, bâtiments et portes : rien sur la chaussée, dans un mur ou devant une porte', () => {
  const shop = F.islesBuiltBuildingV1(volumes, 'shop', {x: -300, z: 0, yaw: 0.4, seed: 3}), door = shop.doors.find(item => item.side === 'front');
  const out = {x: door.x + Math.sin(door.yaw) * 0.6, z: door.z + Math.cos(door.yaw) * 0.6};
  const ctx = {buildings: [shop]};
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [{kind: 'lamp', ...out, yaw: 0, support: 'walk'}], ctx)), ['door']);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [{kind: 'lamp', x: shop.x, z: shop.z, yaw: 0, support: 'walk'}], ctx)), ['building']);
  assert.deepEqual(F.islesBuiltValidateV1(rules, [{kind: 'lamp', x: out.x + Math.sin(door.yaw) * 4, z: out.z + Math.cos(door.yaw) * 4, yaw: 0, support: 'walk'}], ctx), []);
  assert.deepEqual(F.islesBuiltSettleV1(rules, [{kind: 'bin', ...out, yaw: 0}], ctx).dropped.map(item => item.rule), ['door']);
  assert.deepEqual(rulesOf(validate([...lamps(), {...beside('lamp', 60, KERB), support: 'carriageway'}]).filter(issue => issue.rule === 'support')), ['support']);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [{kind: 'ovni', x: 0, z: 0, yaw: 0}])), ['unknown']);
  assert.ok(validate([...lamps(), beside('lamp', 60, -1)]).some(issue => issue.rule === 'kerb' && /lampadaire à -1 m du bord de la chaussée/.test(issue.message)));
  assert.ok(validate([...lamps(), {...beside('hydrant', 60, 1), x: 900, z: 900}]).some(issue => issue.rule === 'kerb' && /trop loin de la chaussée/.test(issue.message)));
});

test('alignement, feux, stationnement et clôtures', () => {
  // One lamp post out of the line of the others.
  const line = lamps(), off = line.map((lamp, index) => index === 4 ? {...beside('lamp', 4.5 * 250 / 9, KERB + 0.8)} : lamp);
  assert.deepEqual(rulesOf(validate(off)), ['align']);
  // A traffic light at the corner faces the drivers of the near lane; turned round it is wrong; far from a junction too.
  const roads = [{...ROAD, lit: false}, CROSS], light = beside('traffic-light', 94, 0.6);
  assert.deepEqual(F.islesBuiltValidateV1(rules, [light], {roads}), []);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [{...light, yaw: light.yaw + Math.PI}], {roads})), ['facing']);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [beside('traffic-light', 200, 0.6)], {roads})), ['junction']);
  // The light looks back at the traffic of its side: that traffic has the kerb on its right.
  const spot = F.islesBuiltRoadSpotV1(ROAD, light.x, light.z), front = [Math.sin(light.yaw), Math.cos(light.yaw)];
  assert.ok(Math.abs(Math.abs(front[0] * spot.dir[0] + front[1] * spot.dir[1]) - 1) < 1e-6, 'dans l\'axe de la rue');
  // Parked cars: parallel to the kerb, on the carriageway, away from the hydrant and from the junction.
  const quiet = {roads: [{...ROAD, lit: false}]}, car = beside('car', 150, -1.2);
  assert.deepEqual(F.islesBuiltValidateV1(rules, [car, beside('car', 156, -1.2), beside('car', 150, -1.2, -1)], quiet), []);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [{...car, yaw: car.yaw + Math.PI / 2}], quiet)), ['facing']);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [car, beside('hydrant', 151, 0.6)], quiet)), ['away']);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [beside('car', 152, -1.2), car], quiet)), ['clearance']);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [beside('car', 97, -1.2)], {roads})), ['junction']);
  // A fence runs along the road, end to end.
  const fence = [0, 1, 2].map(k => beside('fence', 40 + k * 2, 2.5));
  assert.deepEqual(F.islesBuiltValidateV1(rules, fence, quiet), []);
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, fence.map((item, k) => k === 1 ? {...item, yaw: item.yaw + Math.PI / 2} : item), quiet)), ['facing']);
  // Graves all look the same way.
  assert.deepEqual(rulesOf(F.islesBuiltValidateV1(rules, [{kind: 'grave', x: 0, z: 0, yaw: 0}, {kind: 'grave', x: 2, z: 0, yaw: 1.2}])), ['facing']);
});

test('le validateur est déterministe, lit les objets des tuiles et tient une grande rue', () => {
  const prop = F.islesBuiltTilePlacementV1('lamp', 10, -3, 0.5, 2, 'walk');
  assert.deepEqual(prop, {kind: 'lamp', x: 21, z: -5, yaw: 0.5, support: 'walk'});
  const long = {id: 'avenue', points: [[0, 0], [3000, 1200]], width: 12, lit: true};
  const set = [...F.islesBuiltLineV1(rules, 'lamp', long, {alternate: true}), ...F.islesBuiltLineV1(rules, 'street-tree', long, {side: 1})];
  const settled = F.islesBuiltSettleV1(rules, set, {roads: [long]});
  assert.ok(settled.kept.filter(item => item.kind === 'lamp').length === set.filter(item => item.kind === 'lamp').length, 'aucun lampadaire retiré');
  assert.ok(settled.dropped.every(item => item.placement.kind === 'street-tree'));
  const issues = F.islesBuiltValidateV1(rules, settled.kept, {roads: [long]});
  assert.deepEqual(issues.filter(issue => issue.kind === 'lamp'), []);
  assert.deepEqual(F.islesBuiltValidateV1(rules, settled.kept, {roads: [long]}), issues);
  assert.ok(issues.every(issue => typeof issue.message === 'string' && Number.isFinite(issue.x) && Number.isFinite(issue.z)));
});
