// Lot AC · grille de level design des Isles (docs/campagne/ISLES_LOT_AC_LEVEL_DESIGN_20261219.md).
// Liste de contrôle de la bible Yautja_Base (COVERAGE.md, ligne 325) : sous-lieux, traversées, perchoirs, alarmes,
// objectifs, extraction, variantes jour/nuit. Tout vient des données : aucune valeur n’est recopiée ici.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesBibleSuiteInteriorsV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesLevelDesignV1');
/** The inputs of the grid, read from the data files of the game. */
const inputs = () => ({source: json('islesArchipelagoV1'), bible: json('islesBibleWorldV1'), travel: json('islesHunterTravelV1'),
  living: json('islesLivingWorldV1'), nature: json('islesTerrainNatureV1'), verticalite: json('islesVerticaliteV1'), traversee: json('islesTraverseeV1'),
  missions: [json('islesMissionsV1'), json('islesMissionsIlesV1')],
  underground: ['islesUndergroundInteriorsV1', 'islesUndergroundCavesV1', 'islesUndergroundMetroV1'].map(json)});
const INPUTS = inputs(), GRID = F.islesLevelDesignGridV1(RULES, INPUTS), HEADINGS = F.ISLES_LEVEL_DESIGN_HEADINGS_V1;
const ISLANDS = F.islesLevelDesignIslandsV1(INPUTS.source).map(island => island.id);
const zonesOf = id => F.islesLevelDesignZonesV1(INPUTS, id);
const placeIds = new Set(Object.values(INPUTS.bible.zones).flatMap(zone => zone.places.map(place => place.id)));
const MISSIONS = INPUTS.missions.flatMap(file => file.list);

test('la grille couvre les quinze îles et reprend les sept rubriques de la bible', () => {
  assert.equal(ISLANDS.length, INPUTS.source.islands.length + 1, 'les îles et le chapelet');
  assert.deepEqual(Object.keys(RULES.iles).sort(), [...ISLANDS].sort());
  assert.deepEqual(Object.keys(RULES.minimum), [...HEADINGS]);
  for (const heading of HEADINGS) assert.ok(Number.isInteger(RULES.minimum[heading]) && RULES.minimum[heading] >= 1, heading);
  assert.match(RULES.source, /sous-lieux, traversées, perchoirs, alarmes, objectifs, extraction, variantes jour\/nuit/);
  assert.equal(RULES.perchoir.minMetres, INPUTS.verticalite.perche.minAuDessusMetres, 'le seuil d’un perchoir est celui de la verticalité');
});

test('les données de la grille sont valides : zones, lieux, couloirs, types et missions existent', () => {
  assert.deepEqual(F.islesLevelDesignValidateV1(RULES, INPUTS), []);
});

test('chaque île atteint le minimum de chaque rubrique, et sa variante de nuit est écrite', () => {
  for (const id of ISLANDS) {
    const island = GRID[id], counts = F.islesLevelDesignCountsV1(island);
    for (const heading of HEADINGS) assert.ok(counts[heading] >= RULES.minimum[heading], `${id} : ${heading} ${counts[heading]} sur ${RULES.minimum[heading]}`);
    assert.deepEqual(F.islesLevelDesignMissingV1(RULES, island), [], id);
    assert.equal(island.nuit[0].origine, 'grille', id + ' : la variante de nuit écrite vient en premier');
    assert.ok(island.nuit.length >= 2, id + ' : la nuit change aussi quelque chose dans les données');
  }
});

test('tout ce que la grille nomme existe : zones de l’île, lieux, repaires, missions', () => {
  const lairs = new Set(INPUTS.travel.lairs.map(lair => lair.id)), missions = new Set(MISSIONS.map(mission => mission.id));
  const seen = new Set();
  for (const id of ISLANDS) {
    const zones = new Set(zonesOf(id).map(zone => zone.id)), island = GRID[id];
    for (const heading of HEADINGS) for (const entry of island[heading]) {
      const key = id + ' ' + heading + ' ' + entry.id;
      assert.ok(!seen.has(key), key + ' : en double');
      seen.add(key);
      assert.ok(entry.label.length >= 3, key);
      if (entry.zone !== undefined) assert.ok(zones.has(entry.zone), `${id} ${key} : zone ${entry.zone}`);
      if (entry.origine === 'monde') assert.ok(placeIds.has(entry.id), key + ' : lieu du monde');
      if (entry.origine === 'repaires') assert.ok(lairs.has(entry.id), key);
      if (entry.origine === 'missions' && heading === 'objectifs') assert.ok(missions.has(entry.id), key);
    }
    for (const item of RULES.iles[id].traversees ?? []) for (const zone of item.zones) assert.ok(zones.has(zone), item.id + ' : zone ' + zone);
    for (const list of [RULES.iles[id].perchoirs, RULES.iles[id].alarmes]) for (const item of list ?? [])
      if (item.place) assert.ok(placeIds.has(item.place), item.id + ' : lieu ' + item.place);
  }
  for (const key of Object.values(RULES.iles).map(island => island.terrain).filter(Boolean)) assert.ok(RULES.terrains[key], key);
  for (const key of Object.keys(RULES.terrains)) assert.ok(Object.values(RULES.iles).some(island => island.terrain === key), key + ' : un terrain de référence sans île');
});

test('un perchoir est haut, dit ce qu’il domine, et ne se tient jamais dans un lieu d’enfants, de culte ou de patrimoine', () => {
  const forbidden = new Set([...INPUTS.verticalite.interdits.stamps, ...INPUTS.verticalite.interdits.enfants]);
  for (const id of ISLANDS) {
    const stamps = new Map(zonesOf(id).map(zone => [zone.id, zone.stamp]));
    for (const perch of GRID[id].perchoirs) {
      assert.ok(perch.hauteurMetres >= RULES.perchoir.minMetres, `${id} ${perch.id} : ${perch.hauteurMetres} m`);
      assert.ok(perch.detail && perch.detail.length >= 3, `${id} ${perch.id} : ce qu’il domine`);
      if (perch.origine !== 'verticalite') assert.ok(!forbidden.has(stamps.get(perch.zone)), `${id} ${perch.id} : lieu interdit ${stamps.get(perch.zone)}`);
    }
    for (const perch of RULES.iles[id].perchoirs ?? []) {
      // A written perch tied to a place that builds a height never claims more than that place.
      const place = perch.place && Object.values(INPUTS.bible.zones).flatMap(zone => zone.places).find(item => item.id === perch.place);
      if (place && place.h !== undefined && !place.existing) assert.ok(perch.hauteurMetres <= place.h, `${perch.id} : ${perch.hauteurMetres} m sur un lieu de ${place.h} m`);
    }
  }
  // The check does bite: a perch written in the zoo of Eastbank, or too low, is reported.
  const broken = structuredClone(RULES);
  broken.iles.eastbank.perchoirs.push({id: 'essai-zoo', zone: '6.2', label: 'essai', hauteurMetres: RULES.perchoir.minMetres, domine: 'essai'});
  broken.iles.eastbank.perchoirs.push({id: 'essai-bas', zone: '6.6', label: 'essai', hauteurMetres: RULES.perchoir.minMetres - 1, domine: 'essai'});
  const problems = F.islesLevelDesignValidateV1(broken, INPUTS);
  assert.ok(problems.some(text => text.includes('essai-zoo') && text.includes('interdit')), problems.join(' | '));
  assert.ok(problems.some(text => text.includes('essai-bas') && text.includes('trop bas')), problems.join(' | '));
  assert.ok(!F.islesLevelDesignIslandV1(broken, INPUTS, 'eastbank').perchoirs.some(perch => perch.id === 'essai-zoo'), 'jamais résolu');
});

test('Halcyon Cay a un repaire, hors de portée du vaisseau, avec son intérieur et son point dans le monde', () => {
  const lairs = INPUTS.travel.lairs.filter(lair => lair.island === 'halcyon-cay');
  assert.equal(lairs.length, 1);
  const lair = lairs[0];
  assert.ok(zonesOf('halcyon-cay').some(zone => zone.id === lair.zone));
  assert.equal(lair.ship, false, 'l’île se quitte en bateau ou à la nage');
  assert.ok(INPUTS.living.people.lairs.zones[lair.zone], 'le repaire efface les marques');
  assert.ok(INPUTS.bible.zones[lair.zone].places.some(place => place.point === 'lair'), 'un point de repaire dans la zone');
  const interior = F.ISLES_SUITE_INTERIORS_V1.find(item => item.lair === lair.id);
  assert.ok(interior && interior.rooms.some(room => room.id === 'repaire'));
  assert.deepEqual(F.islesSuiteReachableRoomsV1(interior).sort(), interior.rooms.map(room => room.id).sort(), 'toutes les salles se rejoignent');
  assert.ok(GRID['halcyon-cay'].extraction.some(entry => entry.id === lair.id));
  // Every island of the grid has a lair to go back to.
  for (const id of ISLANDS) assert.ok(INPUTS.travel.lairs.some(item => item.island === id), id + ' : un repaire');
});

test('les îles maigres sont étoffées dans le monde : plans de zone, repères de tampon, accès souterrain de Verdant', () => {
  const plans = id => zonesOf(id).filter(zone => INPUTS.bible.zones[zone.id]).length;
  assert.ok(plans('ember') >= 3 && plans('frost-isle') >= 2 && plans('halcyon-cay') === zonesOf('halcyon-cay').length);
  assert.ok(zonesOf('solana').every(zone => INPUTS.bible.zones[zone.id]?.places.length >= 5), 'Solana : aucune zone vide');
  const tall = INPUTS.nature.landmarks.byStamp;
  for (const [island, zone] of [['solana', '11.4'], ['tallgrass', '14.2'], ['saltmarsh', '12.2']])
    assert.ok(tall[zonesOf(island).find(item => item.id === zone).stamp], island + ' : repère de tampon');
  assert.ok(INPUTS.nature.landmarks.natural['halcyon-cay'].length >= 2, 'Halcyon Cay : un second repère');
  const caves = INPUTS.underground.flatMap(file => file.places).find(place => place.id === 'verdant-caves');
  const lair = INPUTS.travel.lairs.find(item => item.id === 'verdant-chutes');
  assert.ok(caves.entrances.some(entrance => entrance.zone === lair.zone), 'Verdant : un accès souterrain dans la zone du repaire');
});

test('missions : le lieu tient à une zone de la mission, et chaque mission d’île a trois étapes ou plus', () => {
  const iles = json('islesMissionsIlesV1').list;
  for (const mission of iles) {
    assert.ok(F.islesLevelDesignMissionLieuV1(RULES, INPUTS, mission), mission.id + ' : lieu ' + mission.lieu);
    assert.ok(mission.steps.length >= 3, mission.id + ' : ' + mission.steps.length + ' étapes');
  }
  for (const [id, exception] of Object.entries(RULES.lieuxMissions)) {
    const mission = iles.find(item => item.id === id);
    assert.ok(mission && mission.lieu === exception.lieu && exception.why.length > 30, id);
    assert.ok([mission.discover.zone, ...mission.steps.map(step => step.zone)].includes(exception.zone), id);
  }
  // A place that belongs to no zone of the mission is refused.
  const wrong = {...iles.find(item => item.id === 'I-IL-SW-02'), lieu: 'airfield'};
  assert.equal(F.islesLevelDesignMissionLieuV1(RULES, INPUTS, wrong), false);
});

test('la grille est pure : mêmes données, même grille ; une île inconnue ne casse rien', () => {
  assert.deepEqual(F.islesLevelDesignGridV1(RULES, inputs()), GRID);
  const nowhere = F.islesLevelDesignIslandV1(RULES, INPUTS, 'nulle-part');
  for (const heading of HEADINGS) assert.deepEqual(nowhere[heading], []);
  // An islet without archipelago zone is read from the Bible world alone.
  const islet = F.islesLevelDesignIslandV1(RULES, INPUTS, 'little-ember');
  assert.ok(islet.sousLieux.length >= 1 && islet.extraction.some(entry => entry.origine === 'repaires'));
});
