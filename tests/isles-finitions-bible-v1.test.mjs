// ISLES-FINITIONS-MONDE, volet Bible : les légendaires de saison se distinguent d'un animal ordinaire, la crue de
// l'ouragan monte l'eau sur Saltmarsh et coupe ses routes basses (barrières), le dernier repaire visité est gardé dans
// le profil des Îles en ajout compatible.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleSuite2V1";
export * from "./app/game/isles/islesSeasonsV1";
export * from "./app/game/isles/islesSaveV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesLieuxMondeV1";
export * from "./app/game/isles/islesVerticaliteV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesBibleWorldLifeV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', external: ['three', 'three/*']});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const R = A.ISLES_SUITE2_RULES_V1, events = json('islesSeasonEventsV1'), seasons = json('islesSeasonsV1'), looks = json('islesLivingLookV1');
const SEED = 1234;
const mode = readFileSync('app/game/IslesModeV1.tsx', 'utf8'), scene = readFileSync('app/game/isles/islesSceneV1.ts', 'utf8');

test('légendaires de saison : plus grands, teinte et balafres propres, même modèle que l’espèce', () => {
  const hurricane = seasons.list.find(season => season.id === 'ouragan');
  const legends = A.islesSuite2SeasonLegendsV1(R, hurricane);
  assert.deepEqual(legends.map(legend => legend.id), ['mere-bayou-enragee', 'rodeur-des-crues']);
  const animalLooks = JSON.stringify(looks);
  for (const legend of legends) {
    const look = A.islesSuite2LegendLookV1(R, 'leg:' + legend.id);
    assert.ok(look, legend.id + ' a son allure');
    assert.ok(look.scale >= 1.4, legend.id + ' : échelle ' + look.scale);
    assert.match(look.tint, /^#[0-9a-f]{6}$/i);
    assert.ok(!animalLooks.includes(look.tint), legend.id + ' : teinte propre, pas celle d’une espèce');
    assert.ok(look.scars.count >= 3 && look.scars.width > 0 && look.scars.width <= 1 && look.scars.depth > 0, legend.id + ' : balafres');
    assert.ok(look.why);
  }
  // Un animal ordinaire, ou le légendaire d'une île sans allure dans les données, garde la sienne.
  assert.equal(A.islesSuite2LegendLookV1(R, 'alligator-12'), null);
  assert.equal(A.islesSuite2LegendLookV1(R, 'leg:inconnu'), null);
  // Le jeu applique l'allure sur le modèle de l'espèce (pas de modèle remplacé), et la scène pose les balafres sur le modèle chargé.
  assert.match(mode, /islesSuite2LegendLookV1\(ISLES_SUITE2_RULES_V1, animal\.id\)/);
  assert.match(mode, /model: shape \|\| body \? undefined : models\.models\[animal\.species/);
  assert.match(mode, /scale: \(body \? coat\.vary : coat\.scale\) \* \(member\?\.scale \?\? 1\) \* \(legendLook\?\.scale \?\? 1\)/);
  assert.match(scene, /if \(entity\.scars && scarSize\)/);
});

// The world as the game generates it, for the roads and heights of Saltmarsh.
const nihon = json('islesBibleWorldNihonV1'), nature = json('islesTerrainNatureV1');
const source = A.islesBibleSourceWithNihonV1(json('islesArchipelagoV1'), nihon);
const living = A.islesLieuxMondeLivingV1(A.islesVerticaliteLivingV1(A.islesLieuxLivingV1(A.islesBibleLivingWithLifeV1(A.islesBibleLivingWithNihonV1(json('islesLivingWorldV1'), nihon),
  json('islesBibleWorldLifeV1')), json('islesLieuxMobilierV1')), json('islesVerticaliteV1')), json('islesLieuxMondeV1'));
const world = A.createArchipelagoWorldV1(source, 900, {...living, floraBelts: nature.flora, farmland: nature.farmland}, A.islesUndergroundPlacesV1(),
  A.islesBibleGeneratorV1(A.islesBibleWorldWithNihonV1(json('islesBibleWorldV1'), nihon), source.seed, source.tileMeters));
const T = source.tileMeters;
const floodOf = (hours, forced) => {
  const got = A.islesSuite2SeasonEventsV1(R, events, 'ouragan', hours, SEED, forced);
  const zones = A.islesSuite2FloodZonesV1(R, got.flood, world.sites, id => world.siteAltitude(id));
  return {got, zones, ...A.islesSuite2FloodCutsV1(R, zones, world.roads(), T, (tx, tz) => world.tileAt(tx, tz).height)};
};

test('crue : l’eau monte sur les zones de Saltmarsh et plus haut au mur de l’ouragan', () => {
  const standing = floodOf(10, {}), rule = events.list.find(item => item.id === 'ouragan'), wall = rule.surge.phases.find(phase => phase.id === 'mur');
  const surge = floodOf(100 + wall.from * rule.surge.hours + 0.01, {ouragan: 100});
  assert.deepEqual(standing.got.flood, rule.standing.flood);
  assert.deepEqual(Object.keys(surge.got.flood).sort(), Object.keys(wall.effects.flood).sort());
  for (const zone of standing.zones) {
    assert.equal(world.placeAt(zone.x, zone.z).islandId, 'saltmarsh', zone.zone);
    assert.equal(zone.level, zone.ground + rule.standing.flood[zone.zone]);
    const higher = surge.zones.find(item => item.zone === zone.zone);
    assert.ok(higher.level > zone.level, zone.zone + ' : l’eau monte au mur');
  }
  // Hors de l'ouragan, pas d'eau ; la crue se coupe dans les données.
  assert.deepEqual(A.islesSuite2SeasonEventsV1(R, events, 'eruption', 10, SEED).flood, {});
  assert.deepEqual(A.islesSuite2SeasonEventsV1({...R, flood: {...R.flood, enabled: false}}, events, 'ouragan', 10, SEED).flood, {});
  // Profondeur sous un point, et marche ralentie au-delà du seuil.
  const z0 = standing.zones[0];
  assert.equal(A.islesSuite2FloodDepthV1(standing.zones, z0.x, z0.z, z0.ground), z0.depth);
  assert.equal(A.islesSuite2FloodDepthV1(standing.zones, z0.x + z0.half + 5, z0.z, z0.ground), 0);
  assert.equal(A.islesSuite2FloodWadeV1(R, z0.depth), R.flood.wadeFactor);
  assert.equal(A.islesSuite2FloodWadeV1(R, R.flood.wadeDepthMeters - 0.01), 1);
});

test('crue : les routes basses de Saltmarsh sont coupées et barrées sur la route sèche, face à l’eau', () => {
  const {zones, barriers, cutRoads} = floodOf(10, {});
  console.log('# crue', JSON.stringify({zones: zones.map(z => [z.zone, z.depth]), cutRoads, barriers: barriers.map(b => [b.id, Math.round(b.x), Math.round(b.z), b.zone])}));
  assert.ok(cutRoads >= 2 && barriers.length >= 2, cutRoads + ' routes, ' + barriers.length + ' barrières');
  for (const barrier of barriers) {
    const tile = world.tileAt(Math.floor(barrier.x / T), Math.floor(barrier.z / T));
    // La barrière se tient hors de l'eau, sur la route, à quelques mètres de la crue ; un pas vers l'avant entre dans l'eau.
    assert.equal(A.islesSuite2FloodAtV1(zones, barrier.x, barrier.z), null, barrier.id + ' hors de l’eau');
    assert.ok(['mud', 'road', 'ford', 'sand'].includes(tile.kind), barrier.id + ' sur ' + tile.kind);
    const ahead = {x: barrier.x + Math.sin(barrier.facing) * (R.flood.barrierBackMeters + 6), z: barrier.z + Math.cos(barrier.facing) * (R.flood.barrierBackMeters + 6)};
    assert.ok(A.islesSuite2FloodAtV1(zones, ahead.x, ahead.z), barrier.id + ' face à l’eau');
  }
  // Dessin : un volume d'eau par zone proche, les pièces de chaque barrière proche, rien loin de tout.
  const b0 = barriers[0], decor = A.islesSuite2FloodDecorV1(R, zones, barriers, b0, () => 0);
  assert.ok(decor.some(item => item.id.startsWith('crue:eau:')), 'eau dessinée');
  assert.equal(decor.filter(item => item.id.startsWith(b0.id + ':')).length, R.flood.barrier.length);
  const water = decor.find(item => item.id === 'crue:eau:' + b0.zone), zone = zones.find(item => item.zone === b0.zone);
  assert.ok(Math.abs(water.y + water.size[2] - zone.level) < 1e-9, 'le dessus de l’eau est au niveau de la crue');
  assert.deepEqual(A.islesSuite2FloodDecorV1(R, zones, barriers, {x: 0, z: 0}, () => 0), []);
  // La ligne du journal, une fois par barrière.
  const told = new Set(), first = A.islesSuite2FloodNoteV1(R, barriers, b0, told);
  assert.ok(first && first.text.includes(String(b0.depth).replace('.', ',')), first?.text);
  told.add(first.id);
  assert.notEqual(A.islesSuite2FloodNoteV1(R, barriers, b0, told)?.id, first.id);
  // Le jeu ralentit le chasseur dans l'eau et dessine la crue.
  // codex (lots Y à AB) multiplie déjà la météo par le sol (groundPace = w.moveFactor × sol) et l’eau des réseaux souterrains.
  assert.match(mode, /const groundPace = w\.moveFactor \* /);
  assert.match(mode, /walkSpeed: stepMovement\.walkSpeed \* groundPace \* souterrainMove \* wade/);
  assert.match(mode, /islesSuite2FloodDecorV1\(ISLES_SUITE2_RULES_V1, suite2Flood\.zones, suite2Flood\.barriers/);
});

const memory = () => { const map = new Map(); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), map}; };

test('dernier repaire : gardé dans le profil islesV1, une sauvegarde ancienne sans le champ se charge', () => {
  const lairs = [{x: 100, z: 200, text: 'Repaire du bayou (12.2)'}, {x: 900, z: 40, text: 'Repaire du phare'}];
  let state = A.createIslesSuite2RespawnV1();
  assert.equal(A.islesSuite2RespawnSaveV1(R, state), null);
  state = A.stepIslesSuite2RespawnV1(R, state, lairs, {x: 102, z: 198}, 20);
  const kept = A.islesSuite2RespawnSaveV1(R, state);
  assert.deepEqual(kept, {lair: lairs[0].text, x: 100, z: 200});
  // Aller-retour par le stockage du profil.
  const storage = memory(), profile = {...A.defaultIslesProfileV1(), suite2RespawnV1: kept};
  assert.equal(A.saveIslesProfileV1(storage, profile), true);
  const loaded = A.loadIslesProfileV1(storage);
  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.profile.suite2RespawnV1, kept);
  const restored = A.islesSuite2RespawnRestoreV1(R, loaded.profile.suite2RespawnV1, lairs);
  assert.equal(restored.lastLair, lairs[0]);
  assert.equal(restored.grace, false);
  // Après une mort dans la nouvelle session, le chasseur se relève à ce repaire.
  assert.deepEqual(A.islesSuite2RespawnV1(R, restored, {x: 0, z: 0}).at, {x: 100, z: 200});
  // Une sauvegarde ancienne, écrite avant ce champ : elle se charge, sans repaire, et se relève au point d'arrivée.
  const old = memory();
  old.setItem(A.ISLES_PROFILE_KEY_V1, JSON.stringify({version: 1, honor: 120, faults: 0, worldSeconds: 50, trophies: [], lairs: ['12.2'], fragments: [], codex: [],
    bountiesClaimed: [], legendariesTaken: ['mere-bayou-enragee'], trialMedals: [], missions: {}, contracts: {day: 2, accepted: [], done: [], progress: {}}}));
  const legacy = A.loadIslesProfileV1(old);
  assert.equal(legacy.warning, null);
  assert.equal(legacy.profile.honor, 120);
  assert.deepEqual(legacy.profile.legendariesTaken, ['mere-bayou-enragee']);
  assert.equal('suite2RespawnV1' in legacy.profile, false);
  assert.deepEqual(A.islesSuite2RespawnRestoreV1(R, legacy.profile.suite2RespawnV1, lairs), A.createIslesSuite2RespawnV1());
  // Un champ abîmé est écarté sans perdre le reste ; un repaire que le monde n'a plus n'est pas repris.
  for (const bad of [{lair: 3, x: 1, z: 2}, {lair: 'x', x: 'a', z: 2}, ['x'], {lair: 'y'.repeat(200), x: 1, z: 1}]) {
    const s = memory(); s.setItem(A.ISLES_PROFILE_KEY_V1, JSON.stringify({...A.defaultIslesProfileV1(), honor: 7, suite2RespawnV1: bad}));
    const got = A.loadIslesProfileV1(s).profile;
    assert.equal(got.honor, 7); assert.equal(got.suite2RespawnV1, undefined, JSON.stringify(bad));
  }
  assert.equal(A.islesSuite2RespawnRestoreV1(R, {lair: 'Repaire disparu', x: 1, z: 1}, lairs).lastLair, null);
  // Coupé dans les données : rien n'est gardé ni repris.
  const off = {...R, respawn: {...R.respawn, save: false}};
  assert.equal(A.islesSuite2RespawnSaveV1(off, state), null);
  assert.equal(A.islesSuite2RespawnRestoreV1(off, kept, lairs).lastLair, null);
  // Le jeu reprend le repaire au chargement et l'écrit quand il change.
  assert.match(mode, /suite2Respawn = islesSuite2RespawnRestoreV1\(ISLES_SUITE2_RULES_V1, worldProfile\.suite2RespawnV1, suite2Lairs\)/);
  assert.match(mode, /worldProfile\.suite2RespawnV1 = kept; worldDirty = true;/);
});
