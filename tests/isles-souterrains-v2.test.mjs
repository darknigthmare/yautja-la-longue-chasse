import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSouterrainsV2";
export {islesSouterrainsV2NetworksV1} from "./app/game/isles/islesUndergroundRegistryV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesSouterrainsV2.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const caves = JSON.parse(await readFile('app/game/data/islesUndergroundCavesV1.json', 'utf8'));
const metro = JSON.parse(await readFile('app/game/data/islesUndergroundMetroV1.json', 'utf8'));
const interiors = JSON.parse(await readFile('app/game/data/islesUndergroundInteriorsV1.json', 'utf8'));
const sewers = JSON.parse(await readFile('app/game/data/islesBuiltSewersV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));

const networks = F.islesSouterrainsBuildV2(rules, source, source.seed);
const zoneAt = F.islesSouterrainZoneCentresV2(source);
const lands = [...source.islands, source.chain, ...(source.islets ?? [])].filter(Boolean);
const zoneIsland = new Map(lands.flatMap(land => (land.zones ?? []).map(zone => [zone.id, land.id])));
const ofKind = (island, kind) => networks.filter(network => network.island === island && network.kind === kind);
const edgeSet = network => new Set(network.edges.flatMap(edge => [edge.from + '>' + edge.to, edge.to + '>' + edge.from]));
const validPath = (network, nodes) => { const edges = edgeSet(network); return nodes.every((id, i) => i === 0 || edges.has(nodes[i - 1] + '>' + id)); };

test('data: kinds, fauna, weather and links are consistent', () => {
  const kinds = Object.keys(rules.kinds);
  for (const kind of Object.values(rules.stamps)) assert.ok(kinds.includes(kind), kind);
  for (const kind of Object.values(rules.biomeKinds)) assert.ok(kinds.includes(kind), kind);
  for (const kind of Object.values(rules.zoneOverrides)) assert.ok(kind === null || kinds.includes(kind), String(kind));
  for (const zone of Object.keys(rules.zoneOverrides)) assert.ok(zoneIsland.has(zone), 'zone ' + zone);
  for (const [id, kind] of Object.entries(rules.kinds)) {
    assert.ok(kind.accessTypes.length >= 2, id);
    assert.ok(kind.depth[0] > 0 && kind.depth[1] > kind.depth[0], id);
    assert.ok(kind.light >= 0 && kind.light <= 1 && kind.ambientHeat >= 0 && kind.ambientHeat <= 1, id);
    for (const species of kind.fauna) assert.ok(rules.fauna[species], id + ' : ' + species);
  }
  for (const type of Object.keys(rules.flood.weather)) assert.ok(living.weatherTypes[type], 'météo ' + type);
  const places = new Set([...caves.places, ...metro.places, ...interiors.places, ...sewers.sites].map(place => place.id));
  for (const link of rules.links) {
    assert.ok(places.has(link.place), 'lieu V1 ' + link.place);
    assert.equal(zoneIsland.get(link.zone), link.island, link.place);
    assert.ok(networks.some(network => network.linkedPlaces.includes(link.place)), 'rattaché : ' + link.place);
  }
});

test('networks follow the biome: sewers in town, galleries in industry, karst in the wild, bunkers in forbidden zones', () => {
  assert.ok(ofKind('calder', 'egouts').length >= 2, 'Calder a plusieurs réseaux d’égouts');
  assert.ok(ofKind('calder', 'parking').length >= 1 && ofKind('calder', 'service').length >= 1);
  assert.ok(ofKind('steelwater', 'galerie').length >= 1, 'Steelwater : galeries industrielles');
  assert.ok(ofKind('redmesa', 'mine').length === 1 && ofKind('redmesa', 'bunker').length === 1);
  assert.ok(ofKind('verdant', 'karst').length >= 1 && ofKind('solana', 'karst').length >= 1);
  assert.ok(ofKind('ember', 'laves').length === 1);
  assert.deepEqual(ofKind('ember', 'laves')[0].zones, ['3.1', '3.2']);
  const ironhook = ofKind('ironhook', 'bunker');
  assert.equal(ironhook.length, 1);
  assert.ok(ironhook[0].forbidden && ironhook[0].guarded);
  assert.ok(ofKind('grayhaven', 'bunker').every(network => network.forbidden));
  assert.equal(networks.filter(network => network.island === 'saltmarsh' || network.island === 'shallows').length, 0, 'pas de sous-sol sous la nappe affleurante');
  assert.equal(networks.filter(network => network.kind === 'karst' && ['calder', 'steelwater', 'eastbank'].includes(network.island)).length, 0);
});

test('every network is whole: connected, unique ids, at least two ways in from its own island, one lair', () => {
  assert.equal(new Set(networks.map(network => network.id)).size, networks.length);
  for (const network of networks) {
    const ids = network.nodes.map(node => node.id);
    assert.equal(new Set(ids).size, ids.length, network.id);
    for (const edge of network.edges) assert.ok(ids.includes(edge.from) && ids.includes(edge.to) && edge.meters > 0, network.id);
    const reached = F.islesSouterrainReachV2(network, ids[0]);
    assert.equal(reached.size, ids.length, network.id + ' : connexe');
    const accesses = network.nodes.filter(node => node.role === 'acces');
    assert.ok(accesses.length >= 2, network.id + ' : deux accès');
    for (const access of accesses) {
      assert.ok(rules.kinds[network.kind].accessTypes.includes(access.access), network.id + ' : ' + access.access);
      assert.equal(access.depth, 0);
    }
    for (const node of network.nodes) {
      assert.equal(zoneIsland.get(node.zone), network.island, node.id);
      if (node.role !== 'acces') assert.ok(node.depth >= rules.kinds[network.kind].depth[0], node.id);
    }
    assert.equal(network.nodes.filter(node => node.role === 'repaire').length, 1, network.id + ' : un repaire');
    assert.equal(network.nodes.filter(node => node.role === 'cache').length, rules.kinds[network.kind].caches, network.id);
    assert.ok(network.zones.length <= rules.maxZonesPerNetwork);
  }
  const lairs = F.islesSouterrainLairsV2(networks);
  assert.equal(lairs.length, networks.length);
  assert.ok(lairs.every(lair => lair.caches >= 1 && lair.depth > 0));
});

test('shortcuts: underground links between zones, never much longer than the surface', () => {
  const all = networks.flatMap(network => F.islesSouterrainShortcutsV2(rules, network, zoneAt));
  assert.ok(all.length >= 5, 'des raccourcis : ' + all.length);
  assert.ok(all.some(shortcut => shortcut.network.startsWith('calder-egouts')));
  assert.ok(all.some(shortcut => shortcut.network === 'ember-laves-1'));
  for (const shortcut of all) {
    assert.notEqual(shortcut.fromZone, shortcut.toZone);
    assert.ok(shortcut.ratio <= rules.shortcut.maxRatio && shortcut.surfaceMeters >= rules.shortcut.minSurfaceMeters, JSON.stringify(shortcut));
    const network = networks.find(item => item.id === shortcut.network);
    assert.ok(validPath(network, shortcut.nodes));
  }
});

test('escape: nothing below the alert threshold, an exit far from the alert above it, valid path', () => {
  const network = ofKind('calder', 'egouts').find(item => item.zones.length >= 2);
  const from = network.nodes.find(node => node.role === 'carrefour');
  const access = network.nodes.find(node => node.role === 'acces');
  const at = F.islesSouterrainNodePositionV2(access, zoneAt);
  assert.equal(F.islesSouterrainEscapeV2(rules, network, {from: from.id, alert: {level: 1, ...at}, zoneAt}), null);
  const escape = F.islesSouterrainEscapeV2(rules, network, {from: from.id, alert: {level: 3, ...at, searchRadius: 100}, zoneAt});
  assert.ok(escape);
  assert.equal(escape.kind, 'sortie');
  assert.notEqual(escape.target, access.id);
  assert.ok(escape.distanceFromAlert >= rules.alert.avoidMeters);
  assert.equal(escape.nodes[0], from.id);
  assert.equal(escape.nodes.at(-1), escape.target);
  assert.ok(validPath(network, escape.nodes));
});

test('darkness: thermal sight helps in the dark, not in the heat of lava; humans see little', () => {
  const sewer = F.islesSouterrainVisionV2(rules, 'egouts', true);
  assert.equal(sewer.recommended, 'thermal');
  assert.ok(sewer.thermalUseful && sewer.humanSight < 0.3);
  assert.equal(F.islesSouterrainVisionV2(rules, 'laves', true).recommended, 'electro');
  assert.equal(F.islesSouterrainVisionV2(rules, 'laves', true).thermalUseful, false);
  assert.equal(F.islesSouterrainVisionV2(rules, 'parking', true).recommended, 'normal');
  assert.equal(F.islesSouterrainVisionV2(rules, 'karst', false).recommended, 'native-red');
  assert.equal(F.islesSouterrainVisionV2(rules, 'karst', true).humanSight, rules.vision.humanSightAtDark);
});

test('flood: rain fills the low galleries of sewers, storms cut them, bunkers stay dry; escape avoids water', () => {
  const network = ofKind('calder', 'egouts')[0];
  const dry = F.islesSouterrainFloodV2(rules, network, 'clair');
  assert.ok(Object.values(dry.water).every(level => level === 0) && dry.blocked.length === 0);
  const rain = F.islesSouterrainFloodV2(rules, network, 'pluie');
  assert.ok(rain.swim.length >= 1 && rain.blocked.length === 0, JSON.stringify(rain));
  const storm = F.islesSouterrainFloodV2(rules, network, 'orage');
  assert.ok(storm.blocked.length >= 1);
  const deepest = network.nodes.filter(node => node.role !== 'acces').reduce((a, b) => (b.depth > a.depth ? b : a));
  assert.equal(Math.max(...Object.values(storm.water)), storm.water[deepest.id]);
  for (const node of network.nodes.filter(item => item.role === 'acces')) assert.equal(storm.water[node.id], 0);
  for (const bunker of networks.filter(item => item.kind === 'bunker')) assert.equal(F.islesSouterrainFloodV2(rules, bunker, 'tempete').blocked.length, 0);
  const from = network.nodes.find(node => node.role === 'carrefour' && !storm.blocked.includes(node.id));
  if (from) {
    const at = F.islesSouterrainNodePositionV2(network.nodes.find(node => node.role === 'acces'), zoneAt);
    const escape = F.islesSouterrainEscapeV2(rules, network, {from: from.id, alert: {level: 3, ...at}, zoneAt, flood: storm});
    if (escape) assert.ok(escape.nodes.slice(1).every(id => !storm.blocked.includes(id)) && validPath(network, escape.nodes));
  }
});

test('fauna: species of the kind, warm ones show in thermal, counts within the group', () => {
  for (const network of networks) {
    assert.ok(network.fauna.length >= 1, network.id);
    for (const group of network.fauna) {
      assert.ok(rules.kinds[network.kind].fauna.includes(group.species), network.id + ' : ' + group.species);
      const species = rules.fauna[group.species];
      assert.ok(group.count >= species.group[0] && group.count <= species.group[1]);
      assert.equal(group.warm, species.warm);
      assert.ok(network.nodes.some(node => node.id === group.node && node.role === 'nid'));
    }
  }
});

test('deterministic: same seed same networks; another seed keeps the plan and moves the details', () => {
  assert.deepEqual(F.islesSouterrainsBuildV2(rules, source, source.seed), networks);
  const other = F.islesSouterrainsBuildV2(rules, source, source.seed + 1);
  assert.deepEqual(other.map(network => [network.id, network.kind, network.zones]), networks.map(network => [network.id, network.kind, network.zones]));
  assert.notDeepEqual(other, networks);
  assert.deepEqual(F.islesSouterrainsV2NetworksV1(), networks, 'le registre expose les mêmes réseaux');
});
