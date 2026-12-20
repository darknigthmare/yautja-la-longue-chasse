import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesArchipelagoFeaturesV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile(`app/game/data/${name}.json`, 'utf8'));
const source = await json('islesArchipelagoV1'), living = await json('islesLivingWorldV1');
const bible = await json('islesBibleWorldV1'), nihon = await json('islesBibleWorldNihonV1');
const caves = await json('islesUndergroundCavesV1'), metro = await json('islesUndergroundMetroV1'), interiors = await json('islesUndergroundInteriorsV1');

const M = source.scale * 1000, TILE = source.tileMeters, SEED = source.seed;
/** Stamps the generator draws from a template shared by many zones. */
const GENERIC = new Set(['none', 'camp', 'village', 'town', 'industrial', 'city', 'ruins']);
/** The six sub-zones the Bible left empty (owner's answer 42). */
const EMPTY = ['7.3', '2.6', '1S.2', '1S.6', '9.2', '10.3'];
const BLOCKING = new Set(['building', 'wall', 'ruin', 'pillar', 'crate', 'rock', 'water', 'tree', 'pine', 'palm']);
const allZones = [...source.islands.flatMap(island => island.zones.map(zone => ({zone, island: island.id}))),
  ...source.chain.zones.map(zone => ({zone, island: source.chain.id})),
  ...source.islets.flatMap(islet => (islet.zones ?? []).map(zone => ({zone, island: islet.id})))];
const mergedSource = F.islesBibleSourceWithNihonV1(source, nihon), mergedWorld = F.islesBibleWorldWithNihonV1(bible, nihon);

test('every generic zone, the six empty sub-zones and every islet without a zone have their own content', () => {
  for (const {zone, island} of allZones) {
    if (!GENERIC.has(zone.stamp)) continue;
    const own = bible.zones[zone.id];
    assert.ok(own, `${zone.id} ${zone.name} : contenu propre`);
    assert.equal(own.island, island);
    assert.ok(own.places.length >= 3, `${zone.id} : au moins trois lieux (${own.places.length})`);
    assert.ok(own.summary.length > 30 && own.props.length >= 2, zone.id);
  }
  for (const id of EMPTY) {
    const own = bible.zones[id];
    assert.equal(own.role, 'empty', id);
    assert.ok(own.people && Object.keys({...own.people.day, ...own.people.night}).length >= 1, id + ' : peuplée');
    assert.ok(own.places.filter(place => !place.existing).length >= 3, id + ' : des lieux nouveaux');
    assert.ok(own.places.some(place => place.point), id + ' : une interaction');
  }
  for (const islet of source.islets) if (!islet.zones) {
    const entry = Object.entries(bible.zones).find(([, zone]) => zone.island === islet.id);
    assert.ok(entry, islet.name + ' : un plan');
    assert.deepEqual(entry[1].at, islet.center);
    assert.ok(bible.plans[islet.id], islet.name + ' : une fiche');
  }
  for (const id of ['solana', 'highland']) {
    const zones = source.islands.find(island => island.id === id).zones;
    for (const zone of zones) assert.equal(bible.zones[zone.id]?.role === 'plan' || bible.zones[zone.id]?.role === 'empty', true, zone.id + ' : plan détaillé');
    assert.ok(bible.plans[id].paths.length >= 8 && bible.plans[id].mission.steps.length >= 3);
  }
});

test('the plans hold inside the lands of islesArchipelagoV1.json and no two places overlap', () => {
  assert.deepEqual(F.islesBibleWorldValidateV1(source, bible), []);
  assert.deepEqual(F.islesBibleWorldValidateV1(mergedSource, mergedWorld), []);
  // The check does bite: a place pushed out to sea, and one dropped on another, are both reported.
  const broken = structuredClone(bible);
  broken.zones['7.4'].places[1].at = [4000, 0];
  broken.zones['2.6'].places[1].at = broken.zones['2.6'].places[0].at;
  const problems = F.islesBibleWorldValidateV1(source, broken);
  assert.ok(problems.some(text => text.includes('7.4-maison') && text.includes('hors de l’emprise')), problems.join(' | '));
  assert.ok(problems.some(text => text.includes('se chevauchent')), problems.join(' | '));
});

test('places keep clear of the named places the generator already builds, and of the entrances below', () => {
  const R = F.ISLES_FEATURE_RADIUS_V1;
  for (const [id, zone] of Object.entries(mergedWorld.zones)) {
    const anchor = F.islesBibleAnchorV1(mergedSource, mergedWorld, id);
    for (const place of zone.places) {
      if (place.existing || place.shape === 'marker') continue;
      const x = anchor.x + place.at[0], z = anchor.z + place.at[1], reach = Math.hypot(place.size[0], place.size[1]) / 2;
      for (const {zone: other, island} of [...allZones, ...nihon.island.zones.map(zone => ({zone, island: 'nihon'}))]) {
        if (!(other.stamp in R) || island !== zone.island) continue;
        const d = Math.hypot(x - other.at[0] * M, z - other.at[1] * M), radius = R[other.stamp] * TILE;
        if (other.id === id) assert.ok(Math.hypot(place.at[0], place.at[1]) - (place.sea ? reach : 0) >= radius || place.sea, `${place.id} : hors du lieu nommé de sa zone (${Math.round(d)} m < ${radius} m)`);
        else assert.ok(d >= radius, `${place.id} : dans le lieu nommé de ${other.id} (${Math.round(d)} m < ${radius} m)`);
      }
    }
  }
  for (const place of [...caves.places, ...metro.places, ...interiors.places]) for (const entrance of place.entrances) {
    if (!bible.zones[entrance.zone]) continue;
    const tile = F.islesBibleWorldZoneTileV1(bible, entrance.zone, Math.floor(entrance.offset[0] / TILE), Math.floor(entrance.offset[1] / TILE), SEED, true);
    assert.ok(!tile || !BLOCKING.has(tile.kind), `${place.id} : entrée libre en ${entrance.zone} (${JSON.stringify(tile)})`);
  }
});

test('people of the zones are known types; lights and shapes are declared', () => {
  const types = new Set(Object.keys(living.people.types));
  const tables = F.islesBiblePeopleTablesV1(mergedWorld);
  for (const [island, zones] of Object.entries(tables)) for (const [id, table] of Object.entries(zones))
    for (const type of Object.keys({...table.day, ...table.night})) assert.ok(types.has(type), `${island} ${id} : type ${type}`);
  assert.ok(tables.highland['7.3'].night.contrebandier >= 1 && tables.nihon['15.4'].day.pretre >= 1);
  for (const zone of Object.values(mergedWorld.zones)) for (const place of zone.places) {
    assert.ok(bible.shapes[place.shape], place.id + ' : forme ' + place.shape);
    assert.ok(place.name.length >= 3 && place.id.length >= 4, place.id);
  }
});

test('tiles: each shape draws what it says, deterministically, heights relative to the terrace', () => {
  const at = (zone, [x, z], onLand = true) => F.islesBibleWorldZoneTileV1(mergedWorld, zone, Math.floor(x / TILE), Math.floor(z / TILE), SEED, onLand);
  assert.deepEqual(at('4.1', [60, 0]), {kind: 'building', height: 310, base: 310, ground: 'building'});
  // La Grande est à [160, 150] depuis le lot AJ : à [40, 150] la voie ferrée du quartier passait sur son fût, qui n’était pas bâti.
  assert.equal(at('5.3', [160, 150]).kind, 'pillar');
  assert.equal(at('5.3', [160, 150]).height, 120);
  assert.equal(at('5.3', [168, 150]).kind, 'building');
  assert.equal(at('2.6', [-70, 20]).kind, 'water');
  assert.equal(at('14.4', [0, 0]).kind, 'ford');
  assert.equal(at('7.1', [320, -120]).kind, 'bush');
  assert.equal(at('13.3', [-120, -80]).kind, 'snow');
  assert.equal(at('1N.4', [0, 3000]), null);
  assert.equal(at('zone-inconnue', [0, 0]), null);
  // Over the sea only the places marked `sea` build.
  assert.equal(at('9.7', [0, -90], false).kind, 'road');
  assert.equal(at('9.7', [-20, -30], false), null);
  // A court is closed by walls with a gate in the middle of its south side; a grove has trees and gaps.
  const kinds = (zone, place) => { const set = {}, [w, d] = place.size; for (let z = -d / 2 + 1; z < d / 2; z += TILE) for (let x = -w / 2 + 1; x < w / 2; x += TILE) {
    const tile = at(zone, [place.at[0] + x, place.at[1] + z]); if (tile) set[tile.kind] = (set[tile.kind] ?? 0) + 1; } return set; };
  const court = kinds('2.4', bible.zones['2.4'].places.find(place => place.id === '2.4-prison-comte'));
  assert.ok(court.wall > 80 && court.road > 500 && court.mud >= 2, JSON.stringify(court));
  const grove = kinds('10.2', bible.zones['10.2'].places[0]);
  assert.ok(grove.tree > 500 && grove.ford > 2000, JSON.stringify(grove));
  const terrace = kinds('15.2', nihon.zones['15.2'].places[0]);
  assert.ok(terrace.ford > 3000 && terrace.wall > 500, JSON.stringify(terrace));
  for (const zone of ['1S.3', '11.1', '15.5']) for (let v = -80; v < 80; v += 7) for (let u = -80; u < 80; u += 7)
    assert.deepEqual(F.islesBibleWorldZoneTileV1(mergedWorld, zone, u, v, SEED, true), F.islesBibleWorldZoneTileV1(mergedWorld, zone, u, v, SEED, true));
  assert.ok(F.islesBibleZoneReachV1(bible.zones['2.4']) > 250 && F.islesBibleZoneReachV1(bible.zones['6.9']) < 80);
  const under = F.islesBiblePlaceAtV1(source, bible, 8.801 * M + 60, 5.489 * M);
  assert.deepEqual([under.zone, under.place.id], ['4.1', '4.1-hale']);
  assert.equal(F.islesBiblePlaceAtV1(source, bible, 100, 100), null);
});

test('Nihon: an island of the same scale, clear of the others, that the generator builds as it is', () => {
  const island = nihon.island, lands = F.islesBibleLandsV1(source);
  const xs = island.outline.map(p => p[0]), zs = island.outline.map(p => p[1]);
  assert.ok(Math.min(...xs) > 0.2 && Math.max(...xs) < source.sizeKm[0] - 0.2 && Math.min(...zs) > 0.2 && Math.max(...zs) < source.sizeKm[1] - 0.2, 'dans la carte');
  const widthKm = (Math.max(...xs) - Math.min(...xs)) * source.scale, heightKm = (Math.max(...zs) - Math.min(...zs)) * source.scale;
  assert.ok(widthKm > 2.5 && widthKm < 5 && heightKm > 10 && heightKm < 16, `${widthKm} × ${heightKm} km`);
  // No other land within 1 km of its outline (sampled along the edges), no platform either.
  const ids = [...new Set(lands.map(land => land.island))];
  for (let i = 0; i < island.outline.length; i++) for (let t = 0; t < 1; t += 0.1) {
    const a = island.outline[i], b = island.outline[(i + 1) % island.outline.length], x = (a[0] + (b[0] - a[0]) * t) * M, z = (a[1] + (b[1] - a[1]) * t) * M;
    for (const id of ids) assert.ok(F.islesBibleLandDistanceV1(lands, id, x, z) < -1000, `à plus de 1 km de ${id}`);
    for (const rig of source.seaZone.rigs) assert.ok(Math.hypot(x - rig.center[0] * M, z - rig.center[1] * M) > 3000);
  }
  for (const zone of island.zones) {
    assert.ok(F.islesBiblePolygonDistanceV1(zone.at[0], zone.at[1], island.outline) > 0.05, zone.id + ' : ancre dans l’île');
    assert.ok(nihon.zones[zone.id]?.places.length >= 4, zone.id + ' : des lieux');
  }
  assert.ok(!mergedSource.bonus.some(item => item.id === 'nihon') && mergedSource.islands.length === source.islands.length + 1);
  assert.equal(source.islands.length, 14, 'les données d’origine ne sont pas touchées');
  for (const type of nihon.living.island.roads) assert.ok(living.roadTypes[type], type);
  // The real generator takes the merged data: Nihon is land at each anchor, named, with its relief.
  const mergedLiving = F.islesBibleLivingWithNihonV1(living, nihon), world = F.createArchipelagoWorldV1(mergedSource, 64, mergedLiving);
  for (const zone of island.zones) {
    const x = zone.at[0] * M, z = zone.at[1] * M, place = world.placeAt(x, z), tile = world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
    assert.equal(place?.islandId, 'nihon', zone.id);
    assert.ok(tile.kind !== 'water', zone.id + ' : ' + tile.kind);
  }
  assert.equal(world.placeAt(8.801 * M, 5.489 * M).islandId, 'calder');
});

test('in the generated world: the land places of the existing islands fall on land', t => {
  const world = F.createArchipelagoWorldV1(source, 64, living), wet = [];
  let total = 0;
  for (const [id, zone] of Object.entries(bible.zones)) {
    const anchor = F.islesBibleAnchorV1(source, bible, id);
    for (const place of zone.places) {
      if (place.sea || place.existing || place.shape === 'marker') continue;
      total++;
      const tile = world.tileAt(Math.floor((anchor.x + place.at[0]) / TILE), Math.floor((anchor.z + place.at[1]) / TILE));
      if (tile.kind === 'water') wet.push(place.id);
    }
  }
  assert.ok(total > 250, 'lieux : ' + total);
  // Without the Bible handed to the generator (islesBibleGeneratorV1, done in the game at step B), a few shore places are wet.
  t.diagnostic('lieux de terre en mer sans la Bible dans le générateur : ' + (wet.join(', ') || 'aucun'));
  assert.ok(wet.length <= total * 0.08, 'lieux de terre tombés en mer : ' + wet.join(', '));
});

test('step B: with the Bible handed to the generator, every land place of the existing islands and of Nihon is on land and built', () => {
  const world = F.createArchipelagoWorldV1(mergedSource, 64, F.islesBibleLivingWithNihonV1(living, nihon), undefined, F.islesBibleGeneratorV1(mergedWorld, SEED, TILE)), wet = [];
  let total = 0, built = 0;
  for (const [id, zone] of Object.entries(mergedWorld.zones)) {
    const anchor = F.islesBibleAnchorV1(mergedSource, mergedWorld, id);
    for (const place of zone.places) {
      if (place.sea || place.existing || place.shape === 'marker') continue;
      total++;
      const tile = world.tileAt(Math.floor((anchor.x + place.at[0]) / TILE), Math.floor((anchor.z + place.at[1]) / TILE));
      if (tile.kind === 'water' && place.shape !== 'deep' && place.shape !== 'pond') wet.push(place.id);
      if (tile.kind !== 'water') built++;
    }
  }
  assert.deepEqual(wet, []);
  assert.ok(built > total * 0.8, `${built}/${total}`);
  // The park of Maple Hollow now stands on land: its anchor was moved 700 m north.
  const park = F.islesBibleAnchorV1(mergedSource, mergedWorld, '2.6');
  assert.equal(world.placeAt(park.x, park.z)?.islandId, 'hollowpine');
});

test('step B: the quays and piers at sea are built, out to their full length; the ferry quay of Minato reaches the shore', () => {
  const world = F.createArchipelagoWorldV1(mergedSource, 64, F.islesBibleLivingWithNihonV1(living, nihon), undefined, F.islesBibleGeneratorV1(mergedWorld, SEED, TILE));
  const kind = (x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE)).kind, unbuilt = [];
  for (const [id, zone] of Object.entries(mergedWorld.zones)) {
    const anchor = F.islesBibleAnchorV1(mergedSource, mergedWorld, id);
    for (const place of zone.places) if (place.sea && place.shape === 'deck' && kind(anchor.x + place.at[0], anchor.z + place.at[1]) === 'water') unbuilt.push(place.id);
  }
  assert.deepEqual(unbuilt, []);
  const minato = F.islesBibleAnchorV1(mergedSource, mergedWorld, '15.1'), quay = mergedWorld.zones['15.1'].places.find(place => place.id === '15.1-quai');
  const along = [];
  for (let u = -quay.size[0] / 2 + 1; u <= quay.size[0] / 2 + 20; u += 2) along.push(kind(minato.x + quay.at[0] + u, minato.z + quay.at[1]));
  assert.equal(along.indexOf('water'), -1, 'du bout du quai à la terre, pas d’eau : ' + along.join(' '));
  assert.equal(kind(minato.x + quay.at[0] - quay.size[0] / 2 - 4, minato.z + quay.at[1]), 'water', 'le quai avance en mer');
  assert.ok(along.slice(-12).some(item => item !== 'road'), 'il touche la terre');
});
