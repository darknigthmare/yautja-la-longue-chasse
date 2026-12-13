import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBuiltPlacesV1";
export * from "./app/game/isles/islesBuiltSewersV1";
export * from "./app/game/isles/islesBuiltRulebookV1";
export * from "./app/game/isles/islesBuiltVolumesV1";
export * from "./app/game/isles/islesBuiltInteriorsV1";
export {islesUndergroundMetroTileV1} from "./app/game/isles/islesUndergroundMetroV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const places = await json('islesBuiltPlacesV1'), volumes = await json('islesBuiltVolumesV1'), rulebook = await json('islesBuiltRulebookV1');
const sewers = await json('islesBuiltSewersV1'), inside = await json('islesBuiltInteriorsV1'), living = await json('islesLivingWorldV1');

const KINDS = Object.keys(places.places), SEEDS = [2, 31, 977], SITE = {x: 500, z: -250, yaw: 0.9};
const PEOPLE = new Set(Object.keys(living.people.types));
for (const stamp of Object.values(living.people.stamps)) for (const half of ['day', 'night']) for (const id of Object.keys(stamp[half] ?? {})) PEOPLE.add(id);
const WALK = new Set(['road', 'mud', 'ford']), STEP = 0.6;

test('usage complet : chaque type de lieu du monde a ses bâtiments, abords, mobilier, gens et véhicules', () => {
  for (const stamp of Object.keys(living.props.stamps)) assert.ok(places.places[stamp], 'lieu du monde sans programme : ' + stamp);
  for (const wanted of ['school', 'hospital', 'port', 'farm', 'factory', 'market']) assert.ok(places.places[wanted], wanted);
  for (const [kind, place] of Object.entries(places.places)) {
    assert.ok(place.label && place.frontage > 0, kind);
    assert.ok(place.grounds.length >= 2, kind + ' a ses abords');
    assert.ok(place.props.must.length >= 2 && place.people.day.length >= 1 && place.vehicles.length >= 1, kind + ' a mobilier, gens et véhicules');
    for (const item of place.buildings) assert.ok(volumes.types[item.type] && item.count[0] <= item.count[1] && item.role, kind + ' · ' + item.type);
    for (const prop of [...place.props.must, ...place.props.may, ...place.vehicles]) assert.ok(rulebook.objects[prop], kind + ' : objet sans cahier ' + prop);
    for (const id of [...place.people.day, ...place.people.night]) assert.ok(PEOPLE.has(id), kind + ' : gens inconnus ' + id);
    if (!place.isNew) assert.ok(living.props.stamps[kind], kind + ' est un lieu du monde');
  }
  const used = new Set(Object.values(places.places).flatMap(place => place.buildings.map(item => item.type)));
  assert.deepEqual(Object.keys(volumes.types).filter(type => !used.has(type)), [], 'chaque type de bâtiment sert à un lieu');
  assert.match(places.places.school.children, /jamais ciblables/);
});

test('le programme tiré respecte les bornes et la graine', () => {
  for (const kind of KINDS) for (const seed of SEEDS) {
    const program = F.islesBuiltPlaceProgramV1(places, kind, seed);
    assert.deepEqual(F.islesBuiltPlaceProgramV1(places, kind, seed), program);
    for (const item of places.places[kind].buildings) {
      const count = program.buildings.filter(built => built.type === item.type && built.role === item.role).length;
      assert.ok(count >= item.count[0] && count <= item.count[1], kind + ' · ' + item.type + ' : ' + count);
    }
  }
  assert.ok(F.islesBuiltPlaceProgramV1(places, 'school', 1).buildings.some(item => item.type === 'school'));
  assert.ok(F.islesBuiltPlaceProgramV1(places, 'hospital', 1).buildings.some(item => item.type === 'hospital'));
  assert.ok(new Set(Array.from({length: 20}, (_, seed) => F.islesBuiltPlaceProgramV1(places, 'city', seed).buildings.length)).size > 2);
  assert.throws(() => F.islesBuiltPlaceProgramV1(places, 'inconnu', 1), /inconnu/);
});

test('le lieu bâti : volumes orientés comme le lieu, derrière la rue, sans se toucher, tous visitables', () => {
  for (const kind of KINDS) for (const seed of SEEDS) {
    const layout = F.islesBuiltPlaceLayoutV1(places, volumes, kind, {...SITE, seed}), where = kind + ' #' + seed;
    assert.deepEqual(F.islesBuiltPlaceLayoutV1(places, volumes, kind, {...SITE, seed}), layout, where);
    assert.equal(layout.buildings.length, F.islesBuiltPlaceProgramV1(places, kind, seed).buildings.length, where);
    const prints = layout.buildings.map(building => F.islesBuiltFootprintsV1(building));
    for (let i = 0; i < prints.length; i++) {
      const building = layout.buildings[i];
      assert.equal(building.yaw, SITE.yaw, where + ' : tourné comme le lieu');
      assert.ok(F.islesBuiltToLocalV1(SITE.x, SITE.z, SITE.yaw, building.x, building.z).lz < 0, where + ' : derrière la rue');
      assert.deepEqual(F.islesBuiltDoorIssuesV1(volumes, building), [], where);
      for (let j = i + 1; j < prints.length; j++) for (const a of prints[i]) for (const b of prints[j]) {
        assert.ok(!F.islesBuiltRectsOverlapV1(a, b, 1), where + ' : ' + building.label + ' touche ' + layout.buildings[j].label);
      }
    }
    assert.ok(layout.width >= places.places[kind].frontage && layout.depth > 0, where);
    if (seed === SEEDS[0]) for (const building of layout.buildings) assert.deepEqual(F.islesBuiltInteriorIssuesV1(inside, F.islesBuiltInteriorV1(inside, building)), [], where + ' · ' + building.label);
  }
});

test('écart entre le mobilier attendu et les listes du monde', () => {
  const gaps = F.islesBuiltPlaceGapsV1(places, living.props.stamps, ['lamp', 'traffic-light', ...living.props.walk.props]);
  assert.ok(gaps.hospital.includes('generator'), 'un lieu nouveau attend tout son mobilier');
  for (const [kind, missing] of Object.entries(gaps)) assert.ok(missing.length && missing.every(prop => rulebook.objects[prop]), kind);
  const full = {school: {zone: [...places.places.school.props.must, ...places.places.school.vehicles]}};
  assert.equal(F.islesBuiltPlaceGapsV1({...places, places: {school: places.places.school}}, full).school, undefined);
});

/** A town grid of 200 m: three streets each way, 100 m apart, the middle ones wide. */
const GRID = [0, 100, 200].flatMap(k => [
  {id: 'rue-ouest-est-' + k, points: [[0, k], [200, k]], width: k === 100 ? 10 : 6},
  {id: 'rue-nord-sud-' + k, points: [[k, 0], [k, 200]], width: k === 100 ? 10 : 6}]);
const OBLIQUE = {id: 'diagonale', points: [[200, 200], [320, 290], [330, 380]], width: 7};

test('les égouts suivent les rues : regards réguliers, carrefours, exutoire, branchements des sous-sols', () => {
  const cellar = F.islesBuiltBuildingV1(volumes, 'apartment', {x: 50, z: 30, yaw: 0, seed: 1}), far = F.islesBuiltBuildingV1(volumes, 'apartment', {x: 900, z: 900, yaw: 0, seed: 1});
  assert.ok(cellar.basement && far.basement, 'un immeuble a toujours un sous-sol');
  const none = F.islesBuiltBuildingV1(volumes, 'cabin', {x: 150, z: 30, yaw: 0, seed: 1});
  const network = F.islesBuiltSewerNetworkV1(sewers, [...GRID, OBLIQUE], {buildings: [cellar, none], outfall: {x: 400, z: 400}});
  assert.deepEqual(F.islesBuiltSewerNetworkV1(sewers, [...GRID, OBLIQUE], {buildings: [cellar, none], outfall: {x: 400, z: 400}}), network);
  assert.deepEqual(F.islesBuiltSewerIssuesV1(sewers, network), []);
  assert.equal(network.nodes.filter(node => node.junction).length, 9, 'un regard commun à chaque carrefour');
  assert.equal(network.nodes.filter(node => node.kind === 'basement').length, 1);
  const outfall = network.nodes.find(node => node.kind === 'outfall');
  assert.deepEqual([outfall.x, outfall.z], [330, 380], 'l\'exutoire est au bout, vers le point donné');
  assert.ok(network.pipes.every(pipe => pipe.length <= sewers.manholeEvery + 1e-6), 'un regard tous les ' + sewers.manholeEvery + ' m au plus');
  assert.ok(network.pipes.some(pipe => pipe.cls === 'collector') && network.pipes.some(pipe => pipe.cls === 'branch'));
  // Every gallery lies under its road, oblique ones included.
  for (const pipe of network.pipes.filter(item => item.road)) {
    const road = [...GRID, OBLIQUE].find(item => item.id === pipe.road);
    for (const id of [pipe.from, pipe.to]) assert.ok(F.islesBuiltRoadSpotV1(road, network.nodes[id].x, network.nodes[id].z).axis <= sewers.mergeMeters, pipe.road);
  }
  // The manholes follow their rulebook: on the carriageway, in its axis.
  const grid = F.islesBuiltSewerNetworkV1(sewers, GRID), plates = F.islesBuiltSewerManholesV1(grid);
  assert.equal(plates.length, 21);
  assert.deepEqual(F.islesBuiltValidateV1(rulebook, plates, {roads: GRID}), []);
  // Faults: a basement out of reach, a street cut off from the outfall.
  assert.match(F.islesBuiltSewerIssuesV1(sewers, F.islesBuiltSewerNetworkV1(sewers, GRID, {buildings: [far]})).join(' | '), /1 sous-sol\(s\) sans branchement/);
  const island = {id: 'isolée', points: [[600, 600], [700, 600]], width: 6};
  assert.match(F.islesBuiltSewerIssuesV1(sewers, F.islesBuiltSewerNetworkV1(sewers, [...GRID, island])).join(' | '), /3 point\(s\) du réseau ne rejoignent pas l'exutoire/);
  assert.deepEqual(F.islesBuiltSewerIssuesV1(sewers, {nodes: [], pipes: [], unlinkedBasements: 0}), []);
});

test('le lieu des égouts se parcourt à pied de regard en regard jusqu\'aux caves', () => {
  const cellar = F.islesBuiltBuildingV1(volumes, 'apartment', {x: 50, z: 30, yaw: 0, seed: 1});
  const network = F.islesBuiltSewerNetworkV1(sewers, [...GRID, OBLIQUE], {buildings: [cellar]});
  const place = F.islesBuiltSewerPlaceV1(sewers, network, {id: 'calder-egouts', label: 'Égouts de Calder', island: 'calder', zone: '4.1', zoneCentre: {x: 100, z: 100}});
  const [w, h] = place.size;
  assert.ok(w <= 400 && h <= 400 && place.kind === 'interior' && place.layout.type === 'sewer');
  assert.equal(place.entrances.length, sewers.place.entrances);
  assert.deepEqual(place.entrances[0], {zone: '4.1', offset: [-100, -100], label: 'Plaque d\'égout'});
  const tile = (u, v) => F.islesBuiltSewersTileV1(place, u, v, 0);
  assert.equal(tile(-1, 0), null);
  assert.equal(tile(place.spawn[0], place.spawn[1]).kind, 'mud', 'on arrive sur le palier sec d\'un regard');
  const seen = new Uint8Array(w * h), queue = [place.spawn[1] * w + place.spawn[0]], kinds = new Set();
  seen[queue[0]] = 1;
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i] % w, v = Math.floor(queue[i] / w), here = tile(u, v);
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = tile(u + du, v + dv), key = (v + dv) * w + u + du;
      if (!next) continue;
      kinds.add(next.kind);
      if (seen[key] || !WALK.has(next.kind) || Math.abs(next.height - here.height) > STEP) continue;
      seen[key] = 1;
      queue.push(key);
    }
  }
  for (const [u, v] of [...place.layout.shafts, ...place.layout.cellars]) assert.equal(seen[v * w + u], 1, 'regard ou cave atteint en ' + u + ',' + v);
  assert.deepEqual([...kinds].sort(), ['ford', 'mud', 'road', 'wall'], 'banquettes, cunette, paliers et murs');
  assert.equal(tile(place.spawn[0], place.spawn[1]).height, -sewers.depthMeters.collector);
  // A network wider than its slot is shrunk to fit.
  const wide = F.islesBuiltSewerPlaceV1(sewers, F.islesBuiltSewerNetworkV1(sewers, [{id: 'longue', points: [[0, 0], [3000, 400]], width: 10}]), {id: 'x', label: 'x', island: 'calder', zone: '4.1', zoneCentre: {x: 0, z: 0}});
  assert.ok(wide.size[0] <= 400 && wide.size[1] <= 400, 'tient dans son emplacement : ' + wide.size);
});

test('les stations d\'une ligne de métro sont des lieux lus par le générateur de métro existant', () => {
  const stops = [{id: 'grayhaven-metro-port', label: 'Vieux Port', island: 'grayhaven', zone: '7.1', offset: [10, 0]}, {id: 'grayhaven-metro-halles', label: 'Les Halles', island: 'grayhaven', zone: '7.2', offset: [-8, 4], platform: 100, hall: 48}];
  const stations = F.islesBuiltMetroStationsV1(sewers, 'M3', stops);
  assert.deepEqual(stations.map(place => [place.kind, place.label, place.size]), [['metro', 'Station Vieux Port', [200, 48]], ['metro', 'Station Les Halles', [220, 48]]]);
  assert.deepEqual(stations[0].layout, {type: 'station', lines: ['M3'], platform: 80, hall: 40});
  for (const place of stations) {
    const spawn = F.islesUndergroundMetroTileV1(place, place.spawn[0], place.spawn[1], 7);
    assert.deepEqual([spawn.kind, spawn.height], ['road', 0], 'on entre dans le hall des billets');
    const kinds = new Set();
    for (let v = 0; v < place.size[1]; v++) for (let u = 0; u < place.size[0]; u += 3) kinds.add(F.islesUndergroundMetroTileV1(place, u, v, 7)?.kind);
    assert.ok(kinds.has('rail') && kinds.has('wall'), 'des voies et des murs');
  }
});
