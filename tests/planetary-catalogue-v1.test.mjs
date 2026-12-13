import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
export * from './app/game/galaxyRegistry';
export * from './app/game/systems/planetaryDestinationsV1';
export * from './app/game/systems/planetaryOrbitCatalogueV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const systems = m.GALAXY_SYSTEM_REGISTRY, sectors = m.GALAXY_SECTOR_REGISTRY;
const bodies = systems.flatMap(system => system.bodies.map(body => ({ systemId: system.id, body })));
const byId = new Map(bodies.map(entry => [entry.body.id, entry]));

// Captured from the pre-extension 44-body registry. This fixture protects saved IDs,
// chart ordering, display names, biomes and the eight existing campaign bridges.
const historical = [
  ["planet-oseris-iv", "system-oseris", "Oseris-IV", "planet", "jungle", "Oseris-IV"],
  ["planet-oseris-ii", "system-oseris", "Oseris-II", "planet", "jungle", null],
  ["moon-khepri", "system-oseris", "Lune Khepri", "moon", "ruins", null],
  ["belt-saal", "system-oseris", "Ceinture Saal", "asteroid-belt", "desert", null],
  ["planet-nivalis-k", "system-nivalis", "Nivalis-K", "planet", "ice", "Nivalis-K"],
  ["planet-nivalis-c", "system-nivalis", "Nivalis-C", "planet", "ice", null],
  ["giant-boreal", "system-nivalis", "Géante Boréal", "gas-giant", "ocean", null],
  ["moon-kite", "system-nivalis", "Lune Kite", "moon", "ice", null],
  ["planet-cinder-12", "system-cinder", "Cinder-12", "planet", "volcano", "Cinder-12"],
  ["planet-ferrum-6", "system-cinder", "Ferrum-6", "planet", "volcano", null],
  ["moon-pyre", "system-cinder", "Lune Pyre", "moon", "volcano", null],
  ["belt-forge-ring", "system-cinder", "Anneau Forge", "asteroid-belt", "ruins", null],
  ["planet-naraka-delta", "system-naraka", "Naraka-Delta", "planet", "swamp", "Naraka-Delta"],
  ["planet-naraka-theta", "system-naraka", "Naraka-Theta", "planet", "swamp", null],
  ["moon-blackwater", "system-naraka", "Lune Blackwater", "moon", "swamp", null],
  ["belt-ghar-wreck-reef", "system-naraka", "Récif d’épaves Ghar", "asteroid-belt", "ruins", null],
  ["planet-serekh-9", "system-serekh", "Serekh-9", "planet", "desert", "Serekh-9"],
  ["planet-serekh-prime", "system-serekh", "Serekh-Prime", "planet", "desert", null],
  ["moon-ossuary", "system-serekh", "Lune Ossuaire", "moon", "ruins", null],
  ["station-pilgrim-relay", "system-serekh", "Relais du Pèlerin", "station", "ruins", null],
  ["planet-pelagos-m", "system-pelagos", "Pelagos-M", "planet", "ocean", "Pelagos-M"],
  ["planet-thalassa-8", "system-pelagos", "Thalassa-8", "planet", "ocean", null],
  ["giant-tempest", "system-pelagos", "Géante Tempest", "gas-giant", "ocean", null],
  ["station-watcher-platform", "system-pelagos", "Plateforme Watcher", "station", "ruins", null],
  ["planet-mycora-v", "system-mycora", "Mycora-V", "planet", "fungal", "Mycora-V"],
  ["planet-mycora-nox", "system-mycora", "Mycora-Nox", "planet", "fungal", null],
  ["moon-quarantine", "system-mycora", "Lune Quarantaine", "moon", "fungal", null],
  ["anomaly-spore-drift", "system-mycora", "Dérive des Spores", "anomaly", "fungal", null],
  ["planet-acheron-sigma", "system-acheron", "Acheron-Sigma", "planet", "ruins", "Acheron-Sigma"],
  ["planet-acheron-tau", "system-acheron", "Acheron-Tau", "planet", "ruins", null],
  ["station-acheron-orbital-city", "system-acheron", "Cité orbitale Acheron", "station", "ruins", null],
  ["moon-obsidian", "system-acheron", "Lune Obsidienne", "moon", "volcano", null],
  ["planet-kaail-prime", "system-kaail", "Kaail-Prime", "planet", "jungle", null],
  ["planet-kaail-rook", "system-kaail", "Kaail-Rook", "planet", "ruins", null],
  ["station-herd-sanctuary", "system-kaail", "Sanctuaire de Harde", "station", "ruins", null],
  ["planet-vardos-iii", "system-vardos", "Vardos-III", "planet", "ruins", null],
  ["planet-carcer-7", "system-vardos", "Carcer-7", "planet", "desert", null],
  ["station-vardos-shipyard", "system-vardos", "Chantier Vardos", "station", "ruins", null],
  ["planet-umbra-terminus", "system-umbra", "Umbra-Terminus", "planet", "fungal", null],
  ["planet-noctis-4", "system-umbra", "Noctis-4", "planet", "ice", null],
  ["station-pulsar-beacon", "system-umbra", "Balise du Pulsar", "station", "ruins", null],
  ["planet-aeris", "system-tempest", "Aeris", "planet", "ocean", null],
  ["planet-fulmen", "system-tempest", "Fulmen", "planet", "volcano", null],
  ["giant-core", "system-tempest", "Cœur de Géante", "gas-giant", "ocean", null],
 ];

test('assembled catalogue contains the complete 92 bodies, 18 systems and seven sectors', () => {
  assert.deepEqual(m.validatePlanetaryDestinationsV1(systems, sectors), []);
  assert.deepEqual(m.PLANETARY_DESTINATION_COUNTS_V1, {
    bodies: 92, systems: 18, sectors: 7, planets: 48, moons: 20, stations: 13,
    asteroidBelts: 5, gasGiants: 4, anomalies: 2, historicHunts: 8,
    surveyExpeditions: 40, orbitalOnly: 44, terrainFamilies: 12,
  });
  const actualTypes = Object.fromEntries(['planet', 'moon', 'station', 'asteroid-belt', 'gas-giant', 'anomaly']
    .map(type => [type, bodies.filter(entry => entry.body.type === type).length]));
  assert.deepEqual(actualTypes, { planet: 48, moon: 20, station: 13, 'asteroid-belt': 5, 'gas-giant': 4, anomaly: 2 });
  assert.equal(new Set(bodies.map(entry => entry.body.id)).size, 92);
  assert.equal(new Set(systems.map(entry => entry.id)).size, 18);
  assert.equal(new Set(sectors.map(entry => entry.id)).size, 7);
});

test('all 44 historical identities and their ordering survive the additive extension', () => {
  assert.equal(historical.length, 44);
  for (const [id, systemId, name, type, biome, missionPlanetName] of historical) {
    const actual = byId.get(id);
    assert.ok(actual, `missing historical ${id}`);
    assert.equal(actual.systemId, systemId);
    assert.deepEqual([actual.body.name, actual.body.type, actual.body.biome, actual.body.missionPlanetName],
      [name, type, biome, missionPlanetName], id);
  }
  for (const systemId of new Set(historical.map(row => row[1]))) {
    const ids = historical.filter(row => row[1] === systemId).map(row => row[0]);
    assert.deepEqual(systems.find(system => system.id === systemId).bodies.slice(0, ids.length).map(body => body.id), ids);
  }
});

test('only the eight historical worlds expose campaign mission bridges', () => {
  const expected = {
    'planet-oseris-iv': 'jungle-vey', 'planet-nivalis-k': 'ice-cryostalker',
    'planet-cinder-12': 'volcano-bad-blood', 'planet-naraka-delta': 'swamp-hydra',
    'planet-serekh-9': 'desert-sandmaw', 'planet-pelagos-m': 'ocean-leviathan',
    'planet-mycora-v': 'fungal-hivemind', 'planet-acheron-sigma': 'ruins-ancient-guardian',
  };
  assert.deepEqual(Object.fromEntries(m.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'campaign-hunt')
    .map(item => [item.bodyId, item.missionId])), expected);
  for (const destination of m.PLANETARY_DESTINATIONS_V1) {
    if (expected[destination.bodyId]) continue;
    assert.equal(destination.missionId, null, destination.bodyId);
    assert.equal(byId.get(destination.bodyId).body.missionPlanetName, null);
  }
});

test('every destination has one physical body and every system has exactly one authored sector', () => {
  const members = sectors.flatMap(sector => sector.systems.map(placement => placement.systemId));
  assert.deepEqual([...members].sort(), systems.map(system => system.id).sort());
  assert.equal(members.length, new Set(members).size);
  for (const destination of m.PLANETARY_DESTINATIONS_V1) {
    const entry = byId.get(destination.bodyId);
    assert.ok(entry);
    assert.deepEqual([entry.systemId, entry.body.name, entry.body.type, entry.body.biome],
      [destination.systemId, destination.name, destination.bodyType, destination.biome]);
    assert.equal(destination.origin, 'project-original');
    assert.equal(Object.isFrozen(destination), true);
    if (destination.access === 'survey-expedition') {
      assert.equal(destination.bodyType, 'planet');
      assert.equal(Object.isFrozen(destination.surface), true);
      assert.notEqual(destination.surface.lowRoute, destination.surface.highRoute);
      assert.ok(Object.values(destination.surface).every(value => typeof value === 'string' && value.trim()));
    } else assert.equal(destination.surface, null);
  }
  for (const { body } of bodies) {
    assert.ok(Number.isFinite(body.position.x) && Number.isFinite(body.position.y));
    assert.deepEqual(body.position, m.projectGalaxyOrbit(body.orbit));
  }
});

test('all twenty moons orbit a real planet or giant in their own system', () => {
  const moons = bodies.filter(entry => entry.body.type === 'moon');
  assert.equal(moons.length, 20);
  assert.equal(Object.keys(m.PLANETARY_SATELLITE_PARENTS_V1).length, 20);
  for (const { systemId, body } of moons) {
    const parent = byId.get(body.orbitalMotion.parentBodyId);
    assert.ok(parent, body.id);
    assert.equal(parent.systemId, systemId, body.id);
    assert.ok(['planet', 'gas-giant'].includes(parent.body.type));
    assert.ok(body.orbitalMotion.satelliteRadius > 0);
  }
  assert.equal(byId.get('moon-aruun-vel').body.orbitalMotion.parentBodyId, 'giant-aruun-nacre');
  assert.equal(byId.get('moon-umbra-occulter').body.orbitalMotion.direction, -1);
  for (const { body } of bodies.filter(entry => entry.body.type !== 'moon')) assert.equal(body.orbitalMotion.parentBodyId, undefined);
});

test('extension is idempotent and does not mutate supplied registry or sector collections', () => {
  assert.deepEqual(m.extendPlanetarySystemsV1(systems), systems);
  assert.deepEqual(m.extendPlanetarySectorsV1(sectors), sectors);
  const source = structuredClone(systems), before = structuredClone(source);
  m.extendPlanetarySystemsV1(source);
  assert.deepEqual(source, before);
  assert.ok(Object.isFrozen(m.PLANETARY_BODY_ADDITIONS_V1));
});

test('validation catches identity drift, duplicate IDs, foreign parents and missing sector membership', () => {
  function refusal(change, changeSectors = () => {}) {
    const altered = structuredClone(systems), alteredSectors = structuredClone(sectors);
    change(altered); changeSectors(alteredSectors);
    assert.ok(m.validatePlanetaryDestinationsV1(altered, alteredSectors).length > 0);
  }
  refusal(value => { value[0].bodies[0].name = 'Renamed historical hunt'; });
  refusal(value => { value[0].bodies[0].missionPlanetName = null; });
  refusal(value => { value[0].bodies[1].missionPlanetName = 'Oseris-IV'; });
  refusal(value => { value[0].bodies.push(value[0].bodies[0]); });
  refusal(value => { value[0].bodies.find(item => item.type === 'moon').orbitalMotion.parentBodyId = 'planet-nivalis-k'; });
  refusal(value => { delete value[0].bodies.find(item => item.type === 'moon').orbitalMotion; });
  refusal(() => {}, value => { value[0].systems.pop(); });
  refusal(() => {}, value => { value[0].systems.push(value[0].systems[0]); });
  refusal(() => {}, value => { value[0].systems[0].systemId = 'unknown-system'; });
});

test('unknown and non-string identifiers cannot resolve or manufacture a destination', () => {
  for (const id of [null, undefined, {}, [], 0, '__proto__', 'toString', ' planet-oseris-iv', 'planet-unknown'])
    assert.equal(m.planetaryDestinationV1(id), null);
});
