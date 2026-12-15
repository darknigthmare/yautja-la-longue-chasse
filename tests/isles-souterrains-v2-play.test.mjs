import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

// Lot M (LD6): the wiring of the underground networks V2 into the game (islesSouterrainsPlayV2), and the ways in on the ground.
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSouterrainsV2";
export * from "./app/game/isles/islesSouterrainsPlayV2";
export * from "./app/game/isles/islesUndergroundV1";
export * from "./app/game/isles/islesUndergroundCavesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesSouterrainsV2.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const caves = JSON.parse(await readFile('app/game/data/islesUndergroundCavesV1.json', 'utf8'));

const play = F.islesSouterrainPlayRulesV2(rules);
const networks = F.islesSouterrainsBuildV2(rules, source, source.seed);
const places = {list: caves.places, slotTiles: 400, perRow: 12, generators: {cave: F.islesUndergroundCavesTileV1, lava: F.islesUndergroundCavesTileV1}};
const world = F.createArchipelagoWorldV1(source, 64, living, places), TILE = world.map.tileMeters;
/** Zone centres as the game has them (the sites of the world). */
const zoneAt = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
const accesses = F.islesSouterrainAccessesV2(networks, zoneAt);
const STEP = 1;
const STRUCTURES = new Set(['crate', 'wall', 'roof', 'pillar', 'ruin', 'building']);
const TREES = new Set(['tree', 'pine', 'palm', 'cactus', 'deadtree']);
const surfaceWalkable = tile => !STRUCTURES.has(tile.kind) && !TREES.has(tile.kind) && !['water', 'ford', 'lava'].includes(tile.kind);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const network = id => networks.find(item => item.id === id);

test('ways in: every one placed, on walkable flat ground of the surface, on the island of its network', () => {
  const all = networks.reduce((sum, item) => sum + item.nodes.filter(node => node.role === 'acces').length, 0);
  assert.equal(accesses.length, all, 'chaque zone d’accès existe dans le monde');
  for (const access of accesses) {
    const tx = Math.floor(access.x / TILE), tz = Math.floor(access.z / TILE), tile = world.tileAt(tx, tz);
    assert.ok(tz < world.surfaceDepth, access.id + ' : en surface');
    assert.ok(surfaceWalkable(tile), access.id + ' : ' + JSON.stringify(tile));
    for (const [dx, dz] of N4) assert.ok(Math.abs(world.tileAt(tx + dx, tz + dz).height - tile.height) <= STEP, access.id + ' : sol plat autour');
    const here = world.placeAt(access.x, access.z);
    assert.equal(here?.underground ?? null, null, access.id);
    assert.equal(here?.islandId, network(access.network).island, access.id + ' : sur son île');
  }
  // Two ways in never share the reach of G, nor stand in that of an entrance of a place V1 (G must be unambiguous).
  const entrances = F.islesUndergroundEntrancesV1(world.underground, zoneAt);
  for (const a of accesses) {
    for (const b of accesses) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2 * play.reachMeters, a.id + ' / ' + b.id);
    for (const e of entrances) assert.ok(Math.hypot(a.x - e.x, a.z - e.z) > 2 * play.reachMeters, a.id + ' / ' + e.label);
  }
  for (const id of Object.keys(rules.accessOffsets)) assert.ok(accesses.some(access => access.id === id), 'décalage sans accès : ' + id);
});

test('marks: only with the Bio-mask worn (LD10), only near the hunter; G finds the nearest way in within reach', () => {
  const a = accesses[0];
  assert.deepEqual(F.islesSouterrainMarkersV2(play, accesses, a.x, a.z, false), []);
  const marks = F.islesSouterrainMarkersV2(play, accesses, a.x, a.z, true);
  assert.ok(marks.some(item => item.id === a.id));
  assert.ok(marks.every(item => Math.hypot(item.x - a.x, item.z - a.z) <= play.markerMeters));
  assert.equal(F.islesSouterrainNearAccessV2(accesses, a.x + 1, a.z, play.reachMeters)?.id, a.id);
  assert.equal(F.islesSouterrainNearAccessV2(accesses, a.x + play.markerMeters * 10, a.z + play.markerMeters * 10, play.reachMeters), null);
});

test('G at a way in: a linked network leads into its place, another one runs a shortcut to a farther way in', () => {
  const ember = network('ember-laves-1');
  const lava = F.islesSouterrainPassageV2(rules, play, ember, ember.nodes.find(node => node.role === 'acces').id, {zoneAt});
  assert.equal(lava.kind, 'lieu');
  assert.equal(lava.place, 'ember-lava-tubes');
  // Without the place in the game, the same way in is a shortcut.
  const unlinked = networks.find(item => !item.linkedPlaces.length && item.zones.length >= 2);
  assert.ok(unlinked, 'un réseau sans lieu V1 à plusieurs zones');
  const from = unlinked.nodes.find(node => node.role === 'acces');
  const shortcut = F.islesSouterrainPassageV2(rules, play, unlinked, from.id, {zoneAt});
  assert.equal(shortcut.kind, 'raccourci');
  assert.notEqual(shortcut.to, from.id);
  assert.notEqual(unlinked.nodes.find(node => node.id === shortcut.to).zone, from.zone, 'vers une autre zone');
  assert.equal(shortcut.nodes[0], from.id);
  assert.equal(shortcut.nodes.at(-1), shortcut.to);
  assert.ok(shortcut.fadeSeconds >= play.fadeSeconds[0] && shortcut.fadeSeconds <= play.fadeSeconds[1]);
  assert.equal(shortcut.swim, false);
  assert.equal(F.islesSouterrainPassageV2(rules, play, ember, 'nope', {zoneAt}), null);
  const without = F.islesSouterrainPassageV2(rules, play, ember, ember.nodes.find(node => node.role === 'acces').id, {zoneAt, hasPlace: () => false});
  assert.equal(without.kind, 'raccourci');
});

test('weather: rain slows a shortcut through water, a storm closes flooded ways in; bunkers stay dry', () => {
  const unlinked = networks.filter(item => !item.linkedPlaces.length && rules.kinds[item.kind].floodable > 0);
  let slowed = false, closed = false;
  for (const item of unlinked) for (const access of item.nodes.filter(node => node.role === 'acces')) {
    const dry = F.islesSouterrainPassageV2(rules, play, item, access.id, {zoneAt, flood: F.islesSouterrainFloodV2(rules, item, 'clair')});
    const rain = F.islesSouterrainPassageV2(rules, play, item, access.id, {zoneAt, flood: F.islesSouterrainFloodV2(rules, item, 'orage')});
    const storm = F.islesSouterrainFloodV2(rules, item, 'tempete');
    const stormy = F.islesSouterrainPassageV2(rules, play, item, access.id, {zoneAt, flood: storm});
    assert.equal(dry.kind, 'raccourci');
    if (rain.kind === 'raccourci' && rain.swim) { slowed = true; const [min, max] = play.fadeSeconds, slow = Math.min(max, Math.max(min, min + rain.meters * play.fadePerMeter * play.swimSlowdown));
      assert.ok(Math.abs(rain.fadeSeconds - slow) < 0.01, 'la nage allonge le fondu'); }
    if (stormy.kind === 'bloque') closed = true;
    if (stormy.kind === 'raccourci') assert.ok(stormy.nodes.slice(1).every(id => !storm.blocked.includes(id)), 'pas de galerie noyée sur le chemin');
  }
  assert.ok(slowed, 'l’orage fait nager dans au moins un raccourci');
  assert.ok(closed, 'la tempête ferme au moins un accès');
  for (const bunker of networks.filter(item => item.kind === 'bunker')) for (const access of bunker.nodes.filter(node => node.role === 'acces'))
    assert.notEqual(F.islesSouterrainPassageV2(rules, play, bunker, access.id, {zoneAt, flood: F.islesSouterrainFloodV2(rules, bunker, 'tempete')}).kind, 'bloque');
});

test('below ground: advised sight, water slows the pace, escape route from alert 2; nothing in an unlinked place', () => {
  const entrance = accesses.find(access => access.network === 'ember-laves-1');
  const base = {placeId: 'ember-lava-tubes', entrance, zoneAt, weather: 'clair', maskWorn: true};
  const lava = F.islesSouterrainHereV2(rules, play, networks, base);
  assert.equal(lava.network, 'ember-laves-1');
  assert.equal(lava.vision.recommended, 'electro');
  assert.equal(lava.moveFactor, 1);
  assert.equal(lava.escape, null);
  assert.equal(F.islesSouterrainHereV2(rules, play, networks, {...base, maskWorn: false}).vision.recommended, 'native-red');
  assert.equal(F.islesSouterrainHereV2(rules, play, networks, {...base, placeId: 'grayhaven-hopital'}), null, 'un intérieur ne change rien');
  // The sewers of Calder downtown: sight by heat, water in the storm, escape far from the alert.
  const downtown = network(networks.find(item => item.linkedPlaces.includes('egouts-downtown')).id);
  const way = accesses.find(access => access.network === downtown.id);
  const sewer = {...base, placeId: 'egouts-downtown', entrance: way};
  assert.equal(F.islesSouterrainHereV2(rules, play, networks, sewer).vision.recommended, 'thermal');
  assert.equal(F.islesSouterrainHereV2(rules, play, networks, {...sewer, alert: {level: 1, x: way.x, z: way.z}}).escape, null);
  const run = F.islesSouterrainHereV2(rules, play, networks, {...sewer, alert: {level: 2, x: way.x, z: way.z, searchRadius: 100}});
  assert.ok(run.escape, 'une fuite à l’alerte 2');
  assert.equal(run.escape.nodes[0], run.node);
  assert.ok(Number.isFinite(run.escape.x) && Number.isFinite(run.escape.z));
  if (run.escape.kind === 'sortie') assert.ok(Math.hypot(run.escape.x - way.x, run.escape.z - way.z) >= rules.alert.avoidMeters);
  assert.match(F.islesSouterrainHudLineV2(run), /fuite/);
  // Weather: somewhere in the linked networks, the storm puts water at the hunter and slows him.
  const slowed = networks.filter(item => item.linkedPlaces.length).flatMap(item => item.linkedPlaces.map(placeId => {
    const at = accesses.find(access => access.network === item.id);
    return F.islesSouterrainHereV2(rules, play, networks, {...base, placeId, entrance: at, weather: 'tempete'});
  })).filter(here => here && here.moveFactor < 1);
  assert.ok(slowed.length >= 1, 'la crue ralentit sous terre');
  for (const here of slowed) assert.ok([play.wadeMoveFactor, play.swimMoveFactor].includes(here.moveFactor));
  assert.match(F.islesSouterrainHudLineV2(slowed[0]), /eau/);
});
