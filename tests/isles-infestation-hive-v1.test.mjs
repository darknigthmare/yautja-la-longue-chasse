import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationHiveV1";
export * from "./app/game/isles/islesInfestationResinV1";
export * from "./app/game/isles/islesInfestationCastesV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesUndergroundEntrancesV1} from "./app/game/isles/islesUndergroundV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = JSON.parse(await readFile('app/game/data/islesInfestationHiveV1.json', 'utf8'));
const RULES = F.ISLES_INFESTATION_HIVE_RULES_V1;

/* ---------- a small island, made for the tests ---------- */
const CELL = data.grid.cellMeters, SIDE = 60, SEA = 3, MID = 30, SEED = 20261213;
/** Centre of a cell, in metres. */
const at = (cx, cz) => ({x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL});
/** A tunnel runs west to east through the middle, a street north to south; walls line the street; the rim is the sea. */
function terrainOf(cx, cz) {
  if (cx < SEA || cz < SEA || cx >= SIDE - SEA || cz >= SIDE - SEA) return 'blocked';
  if (cz === MID && cx >= 6 && cx <= 53) return 'tunnel';
  if (cx === MID) return 'street';
  if (cx === MID + 1 && cz % 3 === 0) return 'wall';
  return 'open';
}
const island = () => F.createIslesInfestationGridV1({originX: 0, originZ: 0, cellMeters: CELL, width: SIDE, height: SIDE}, (x, z, cx, cz) => terrainOf(cx, cz));
const SEWER = {id: 'egouts-centre', kind: 'egouts', label: 'Égouts du centre', ...at(20, MID)};
const CAVE = {id: 'grotte-est', kind: 'grotte', label: 'Grotte de l’est', ...at(36, MID)};
const WRECK = {id: 'epave-sud', kind: 'epave', label: 'Épave du sud', ...at(MID, 52)};
const SHELTERS = [SEWER, CAVE, WRECK];
const EXITS = [{id: 'port-sud', kind: 'port', ...at(MID, 55)}, {id: 'piste-nord', kind: 'aeroport', ...at(MID, 5)}];
const FAR_HUNTER = {x: -5000, z: -5000};
const clone = value => JSON.parse(JSON.stringify(value));
/** The rules with some values replaced (a test that needs a rare thing to happen at once). */
const rulesWith = change => { const rules = clone(RULES); change(rules); return rules; };
const types = events => events.map(event => event.type);

/** The hosts of the island: civilians in town, armed men, ARGOS, animals in the wild, a Bad Blood, and children nobody may touch. */
function census() {
  const hosts = [];
  for (let i = 0; i < 8; i++) hosts.push({id: 'civils-' + i, species: 'humain', kind: 'civil', count: 30, size: 'medium', traits: ['humain'], ...at(14 + i * 4, MID + (i % 2 ? 4 : -4))});
  for (let i = 0; i < 6; i++) hosts.push({id: 'faune-' + i, species: i % 2 ? 'cerf' : 'sanglier', kind: 'faune', count: 12, size: i % 2 ? 'large' : 'small', traits: [i % 2 ? 'rapide' : 'fouisseur'], ...at(10 + i * 8, 12 + (i % 3) * 14)});
  hosts.push({id: 'police', species: 'humain', kind: 'arme', count: 10, size: 'medium', traits: ['humain'], ...at(26, 24)});
  hosts.push({id: 'argos', species: 'humain', kind: 'argos', count: 8, size: 'medium', traits: ['humain'], ...at(44, 44)});
  hosts.push({id: 'bad-blood', species: 'yautja', kind: 'bad-blood', count: 1, size: 'large', traits: ['yautja'], ...at(40, 20)});
  hosts.push({id: 'enfants', species: 'humain', kind: 'civil', count: 20, size: 'small', child: true, ...at(21, MID + 1)});
  return hosts;
}

/**
 * A world around the hive simulation, as the game will be: it feeds the adults born elsewhere, hands them to the count
 * (the hunter is far), and applies the events (a host taken leaves the island, an egg carried leaves the ground, the
 * evacuation thins the civilians).
 */
function world(seed = SEED, rules = RULES) {
  const grid = island(), state = F.createIslesInfestationHiveV1(seed, grid);
  const w = {grid, state, rules, hosts: census(), eggs: Array.from({length: 12}, (_, i) => ({id: 'oeuf-' + i, ...at(16 + i, MID + 3)})), events: [], born: 0, evacuated: 0, fires: [], hunter: FAR_HUNTER};
  w.step = (seconds, more = {}) => {
    const out = F.islesInfestationHiveStepV1(rules, state, {seconds, grid, shelters: SHELTERS, hosts: w.hosts, looseEggs: w.eggs, exits: EXITS, hunter: w.hunter, fires: w.fires, ...more});
    for (const event of out.events) {
      w.events.push({...event, at: state.seconds});
      if (event.type === 'abduction') { const host = w.hosts.find(item => item.id === event.hostId); if (host) { host.count -= 1; assert.ok(host.count >= 0, 'jamais plus d’hôtes pris qu’il n’en existe : ' + host.id); } }
      if (event.type === 'egg-carried') w.eggs = w.eggs.filter(egg => egg.id !== event.eggId);
      if (event.type === 'evacuation' || event.type === 'evacuation-complete') w.evacuated = event.share;
    }
    // Those who left are no longer hosts (applied once the step is read: the hive saw the island as it was).
    for (const host of w.hosts) if (host.kind === 'civil' && !host.child) host.count = Math.min(host.count, Math.ceil(30 * (1 - w.evacuated)));
    w.hosts = w.hosts.filter(host => host.count > 0);
    return out;
  };
  /** An adult born of a parasite somewhere on the island: enrolled, then counted (nobody is near to see it). */
  w.adult = (where, hostSpecies = 'humain', traits = []) => {
    const id = 'adulte-' + (++w.born);
    const out = w.step(0, {adults: [{id, hostSpecies, traits, ...where}]});
    F.islesInfestationHiveDematerialiseV1(state, id);
    return out;
  };
  /** Runs `minutes` in steps of five seconds. */
  w.run = (minutes, each) => { for (let i = 0; i < minutes * 12; i++) { w.step(5); each?.(); } };
  w.first = type => w.events.find(event => event.type === type);
  w.alive = () => state.hives.filter(hive => hive.alive);
  return w;
}

/** A hive of `size` creatures at the sewer, with a queen if asked, all in the count. */
function settled(size, queen = false, rules = RULES) {
  const w = world(SEED, rules);
  for (let i = 0; i < size; i++) w.adult(at(22, MID + 2));
  if (queen) Object.assign(w.state.hives[0].queen, {state: 'laying', health: rules.queen.health});
  return w;
}

/* ---------- 1. the site ---------- */
test('la ruche mère naît dans le lieu abrité le plus proche de la naissance', () => {
  const w = world(), out = w.adult(at(23, MID + 2));
  assert.deepEqual(types(out.events), ['hive-founded', 'enrolled']);
  const hive = w.state.hives[0];
  assert.equal(hive.kind, 'mother');
  assert.equal(hive.site.id, SEWER.id);
  assert.equal(hive.site.kind, 'egouts');
  assert.match(out.events[0].text, /Égouts du centre/);
  assert.equal(w.state.resin.owner[F.islesInfestationGridCellV1(w.grid, SEWER.x, SEWER.z)], 0, 'la résine part du cœur');
  // A second adult joins it, it does not found another.
  w.adult(at(40, 40));
  assert.equal(w.state.hives.length, 1);
  assert.equal(F.islesInfestationHiveSizeV1(hive), 2);
});

test('le lieu abrité compte selon sa nature, et sans abri à portée le nid est à ciel ouvert', () => {
  // Born halfway between the cave and the sewer, a little nearer to the cave: the sewer is preferred (1.3 against 1.1).
  const w = world();
  w.adult(at(28.4, MID));
  assert.equal(w.state.hives[0].site.id, SEWER.id);
  const grid = island(), state = F.createIslesInfestationHiveV1(SEED, grid), where = at(10, 10);
  const far = [{...SEWER, x: where.x + RULES.site.maxDistanceMeters + 50, z: where.z}];
  F.islesInfestationHiveStepV1(RULES, state, {seconds: 0, grid, shelters: far, adults: [{id: 'a', hostSpecies: 'cerf', ...where}]});
  assert.equal(state.hives[0].site.kind, data.site.openAir.kind);
  assert.equal(state.hives[0].site.x, where.x);
});

test('les lieux souterrains du jeu donnent des abris : grottes, tunnels de lave, métro, sous-sols', () => {
  const places = F.islesUndergroundPlacesV1();
  const entrances = F.islesUndergroundEntrancesV1({startTz: 0, slotTiles: places.slotTiles, perRow: places.perRow, places: places.list, generators: places.generators}, () => ({x: 100, z: 200}));
  const shelters = F.islesInfestationHiveSheltersV1(RULES, entrances);
  assert.equal(shelters.length, places.list.length, 'un abri par lieu');
  const kinds = new Set(shelters.map(item => item.kind));
  for (const kind of ['grotte', 'tunnel-de-lave', 'metro', 'sous-sol']) assert.ok(kinds.has(kind), kind);
  for (const shelter of shelters) { assert.ok(data.site.kinds[shelter.kind], shelter.kind); assert.ok(shelter.label.length > 0 && Number.isFinite(shelter.x)); }
  for (const kind of ['egouts', 'epave']) assert.ok(data.site.kinds[kind], 'les égouts et les épaves sont des abris connus des données');
});

/* ---------- 2. the resin ---------- */
test('la résine avance lentement, d’abord le long des tunnels, puis des murs et des rues', () => {
  const grid = island(), resin = F.createIslesInfestationResinV1(grid, SEED), R = RULES.resin;
  F.islesInfestationResinAddSourceV1(R, resin, grid, 0, SEWER.x, SEWER.z);
  assert.equal(F.islesInfestationResinStepV1(R, resin, grid, 60, {0: R.growth.cellsPerMinute}), R.growth.cellsPerMinute, 'les cases par minute des données');
  for (let i = 0; i < 30; i++) F.islesInfestationResinStepV1(R, resin, grid, 60, {0: R.growth.cellsPerMinute});
  let tunnel = 0, open = 0, reachTunnel = 0, reachOpen = 0;
  for (let index = 0; index < resin.owner.length; index++) {
    if (resin.owner[index] !== 0) continue;
    const cx = index % SIDE, cz = Math.floor(index / SIDE), gap = Math.hypot(cx - 20, cz - MID);
    if (terrainOf(cx, cz) === 'tunnel') { tunnel++; reachTunnel = Math.max(reachTunnel, gap); } else { open++; reachOpen = Math.max(reachOpen, gap); }
    assert.notEqual(terrainOf(cx, cz), 'blocked', 'jamais sur la mer');
  }
  assert.equal(tunnel + open, resin.covered);
  assert.ok(reachTunnel >= reachOpen * 2, `le tunnel porte la résine plus loin (${reachTunnel} contre ${reachOpen})`);
  assert.ok(Math.abs(F.islesInfestationResinCoverageV1(resin, grid) - resin.covered / grid.land) < 1e-9);
  assert.equal(grid.land, (SIDE - 2 * SEA) ** 2);
  // Walls and streets before open ground, at the same distance from a source.
  const street = F.createIslesInfestationResinV1(grid, SEED);
  F.islesInfestationResinAddSourceV1(R, street, grid, 0, at(MID, 15).x, at(MID, 15).z);
  F.islesInfestationResinGrowV1(R, street, grid, 0, 6);
  const taken = [...street.owner.keys()].filter(index => street.owner[index] === 0).map(index => terrainOf(index % SIDE, Math.floor(index / SIDE)));
  assert.ok(taken.filter(kind => kind !== 'open').length >= 5, 'rues et murs d’abord : ' + taken.join(','));
});

test('chaque hôte ramené accélère la résine, et l’élan retombe', () => {
  const grown = hosts => {
    const w = settled(4);
    for (let i = 0; i < hosts; i++) w.step(0, {delivered: [{creatureId: 'adulte-1', host: {id: 'h' + i, species: 'humain', kind: 'civil', x: SEWER.x, z: SEWER.z}}]});
    assert.equal(w.state.hives[0].cocoons.length, hosts);
    w.hosts = []; w.eggs = [];
    w.run(10);
    return {cells: w.state.resin.covered, boost: w.state.hives[0].boost};
  };
  const calm = grown(0), fed = grown(5);
  const expected = 5 * data.resin.growth.hostBoost * data.resin.growth.hostBoostSeconds / 60 * (1 - Math.exp(-600 / data.resin.growth.hostBoostSeconds));
  assert.ok(Math.abs(fed.cells - calm.cells - expected) <= 2, `cinq hôtes : ${fed.cells - calm.cells} cases de plus, ${expected.toFixed(1)} attendues`);
  assert.ok(fed.boost < data.resin.growth.hostBoost, 'l’élan retombe');
});

test('la résine favorise les créatures, gêne le chasseur et transforme les lieux', () => {
  const w = settled(6), R = RULES.resin, E = data.resin.effects;
  w.hosts = [];
  w.run(40);
  const {resin, grid} = w.state.resin ? {resin: w.state.resin, grid: w.grid} : {};
  const off = F.islesInfestationResinEffectsV1(R, resin, grid, at(8, 8).x, at(8, 8).z);
  assert.deepEqual([off.onResin, off.creatureSpeed, off.hunterSpeed, off.cloakScramble, off.thermalScramble, off.sensed], [false, 1, 1, 0, 0, false]);
  const on = F.islesInfestationResinEffectsV1(R, resin, grid, SEWER.x, SEWER.z);
  assert.equal(on.density, 1, 'le cœur est épais après quarante minutes');
  assert.ok(on.onResin && on.sensed);
  assert.equal(on.creatureSpeed, E.creatureSpeed);
  assert.equal(on.creatureStealth, E.creatureStealth);
  assert.equal(on.hunterSpeed, E.hunterSpeed);
  assert.equal(on.cloakScramble, E.cloakScramble);
  assert.equal(on.thermalScramble, E.thermalScramble);
  assert.equal(F.islesInfestationResinSensesV1(R, resin, grid, SEWER.x + 3, SEWER.z + 3), 0, 'la ruche sent ce qui marche sur sa résine');
  assert.equal(F.islesInfestationResinSensesV1(R, resin, grid, at(8, 8).x, at(8, 8).z), -1);
  const heart = F.islesInfestationResinPlaceV1(R, resin, grid, SEWER.x, SEWER.z, 20), wild = F.islesInfestationResinPlaceV1(R, resin, grid, at(8, 50).x, at(8, 50).z);
  assert.deepEqual(heart, {share: 1, civiliansGone: true, lightsOut: true, doorsSealed: true});
  assert.deepEqual(wild, {share: 0, civiliansGone: false, lightsOut: false, doorsSealed: false});
  // A place half taken: the civilians are gone before the lights, the lights before the doors.
  assert.ok(data.resin.places.noCivilians < data.resin.places.lightsOut && data.resin.places.lightsOut < data.resin.places.doorsSealed);
  const near = F.islesInfestationResinCellsV1(resin, grid, SEWER.x, SEWER.z, 40);
  assert.ok(near.length > 4 && near.every(cell => cell.owner === 0 && cell.density > 0 && Math.hypot(cell.x - SEWER.x, cell.z - SEWER.z) <= 40));
});

test('le feu fait reculer la résine, la terre brûlée la retient, puis elle revient', () => {
  const w = settled(8);
  w.hosts = [];
  w.run(30);
  const {resin} = w.state, before = resin.covered, coverage = F.islesInfestationResinCoverageV1(resin, w.grid);
  const spot = at(23, MID), cell = F.islesInfestationGridCellV1(w.grid, spot.x, spot.z);
  assert.equal(resin.owner[cell], 0, 'la résine tient le tunnel avant le feu');
  // One second of fire thins thick resin without removing it; a long fire removes it.
  const thick = resin.density[cell];
  assert.equal(F.islesInfestationResinBurnV1(RULES.resin, resin, w.grid, spot.x, spot.z, 4, 1), 0);
  assert.ok(Math.abs(resin.density[cell] - (thick - data.resin.fire.densityPerSecond)) < 1e-6);
  w.fires = [{x: spot.x, z: spot.z, radius: 40}];
  const out = w.step(5);
  w.fires = [];
  assert.ok(resin.covered <= before - 8, `le feu a retiré ${before - resin.covered} cases`);
  assert.ok(out.coverage < coverage);
  assert.equal(resin.owner[cell], -1);
  assert.ok(out.resinChanged.includes(cell), 'les cases brûlées sont annoncées');
  assert.equal(F.islesInfestationResinEffectsV1(RULES.resin, resin, w.grid, spot.x, spot.z).onResin, false);
  // Scorched: nothing grows back there while the ground is hot, though the hive keeps growing elsewhere.
  w.run((data.resin.fire.scorchSeconds - 20) / 60);
  for (let index = 0; index < resin.owner.length; index++) {
    const p = F.islesInfestationGridPointV1(w.grid, index);
    if (Math.hypot(p.x - spot.x, p.z - spot.z) <= 40) assert.equal(resin.owner[index], -1, 'terre brûlée');
  }
  w.run(30);
  assert.equal(resin.owner[cell], 0, 'la résine revient quand la terre a refroidi');
  // The heart itself burns, and grows back from where it stood.
  F.islesInfestationResinBurnV1(RULES.resin, resin, w.grid, SEWER.x, SEWER.z, 4, 10);
  assert.equal(resin.owner[w.state.hives[0].site.cell], -1);
  w.run(data.resin.fire.scorchSeconds / 60 + 1);
  assert.equal(resin.owner[w.state.hives[0].site.cell], 0);
});

/* ---------- 3. the castes ---------- */
test('les castes : noms et formes du jeu, parts tenues, garde royale seulement sous une reine', () => {
  const C = RULES.castes, ids = C.list.map(caste => caste.id);
  for (const id of ['ravisseur', 'batisseur', 'garde', 'eclaireur', 'coureur', 'cracheur', 'garde-royale', 'furtif', 'porteur']) assert.ok(ids.includes(id), id);
  assert.equal(new Set(C.list.map(caste => caste.name)).size, C.list.length, 'un nom propre par caste');
  for (const caste of C.list) {
    assert.ok(caste.name.length > 3 && caste.form.length > 40 && caste.role.length > 3, caste.id);
    assert.doesNotMatch(caste.name + caste.form, /xenomorph|xénomorphe|facehugger|chestburster|praetorian|prétorien|alien|drone|warrior/i, 'pas de nom repris d’une licence : ' + caste.id);
    assert.ok(caste.telegraphSeconds > 0, 'une frappe s’annonce : ' + caste.id);
  }
  const fill = (count, queen) => { const counts = {}; for (let i = 0; i < count; i++) { const id = F.islesInfestationCastePickV1(C, counts, queen); counts[id] = (counts[id] ?? 0) + 1; } return counts; };
  const small = fill(3, false);
  assert.deepEqual(Object.keys(small).sort(), ['batisseur', 'garde', 'ravisseur'], 'les trois premiers : un ravisseur, un bâtisseur, un garde');
  const noQueen = fill(200, false), withQueen = fill(200, true);
  assert.equal(noQueen['garde-royale'], undefined);
  const shares = C.list.reduce((sum, caste) => sum + caste.share, 0);
  for (const caste of C.list) assert.ok(Math.abs(withQueen[caste.id] - 200 * caste.share / shares) <= 3, `${caste.id} : ${withQueen[caste.id]}`);
  assert.equal(F.islesInfestationCasteTotalV1(withQueen), 200);
  assert.equal(F.islesInfestationCasteSumV1(C, {garde: 2, ravisseur: 3}, 'strength'), 2 * 2 + 3 * 1);
  // The host shapes the caste: born of a fast animal, a runner or a scout rather than a guard.
  const counts = fill(40, true), fast = F.islesInfestationCastePickV1(C, {...counts}, true, ['rapide']);
  assert.ok(['coureur', 'eclaireur'].includes(fast), fast);
});

test('les ordres : chaque caste a son travail, la frappe s’annonce, un porteur d’hôte rentre', () => {
  const C = RULES.castes, R = data.castes.orders, home = {x: 0, z: 0};
  const order = (caste, more = {}, me = {x: 5, z: 5}) => F.islesInfestationCasteOrderV1(C, {creature: {id: 'c1', caste, ...me}, home, hosts: [], seed: 7, ...more});
  const host = {id: 'h1', x: 30, z: 0}, hunter = {x: 20, z: 0};
  assert.deepEqual(order('ravisseur', {hosts: [host]}), {creatureId: 'c1', caste: 'ravisseur', kind: 'abduct', x: 30, z: 0, targetId: 'h1', telegraphSeconds: 0.9});
  assert.equal(order('ravisseur', {hosts: [{id: 'loin', x: R.hostRangeMeters + 50, z: 0}]}).kind, 'prowl');
  assert.deepEqual(order('ravisseur', {hosts: [host]}, {x: 5, z: 5, carrying: 'h9'}), {creatureId: 'c1', caste: 'ravisseur', kind: 'drag', x: 0, z: 0, targetId: 'h9', telegraphSeconds: 0});
  assert.equal(order('batisseur', {buildAt: {x: 9, z: 9}}).kind, 'build');
  assert.equal(order('batisseur').kind, 'guard');
  assert.equal(order('garde', {hunter}).kind, 'attack');
  assert.equal(order('garde', {hunter: {x: R.guardRadiusMeters + 30, z: 0}}).kind, 'guard', 'le garde ne quitte pas le nid');
  assert.equal(order('garde').kind, 'guard');
  const scout = order('eclaireur');
  assert.equal(scout.kind, 'scout');
  assert.ok(Math.abs(Math.hypot(scout.x, scout.z) - R.scoutRingMeters) < 1e-6, 'l’éclaireur part au loin');
  assert.deepEqual(order('eclaireur'), scout, 'toujours le même secteur pour la même créature');
  assert.equal(order('porteur', {looseEgg: {id: 'o1', x: 40, z: 40}}).kind, 'carry-egg');
  assert.equal(order('coureur', {hunter}).kind, 'hunt');
  assert.equal(order('coureur', {hosts: [host]}).kind, 'herd');
  const ambush = order('furtif', {hunter, ambushAt: {x: 18, z: 2}});
  assert.deepEqual([ambush.kind, ambush.x, ambush.z, ambush.telegraphSeconds > 0], ['ambush', 18, 2, true]);
  assert.equal(order('furtif').kind, 'prowl');
  assert.equal(order('cracheur', {hunter}, {x: 10, z: 0}).kind, 'spit');
  const approach = order('cracheur', {hunter: {x: 60, z: 0}}, {x: 0, z: 0});
  assert.ok(Math.abs(60 - approach.x - R.spitRangeMeters * 0.8) < 1e-6 && approach.telegraphSeconds === 0, 'le cracheur garde sa distance');
  assert.equal(order('cracheur').kind, 'guard');
  assert.equal(order('garde-royale', {queen: {x: 1, z: 1, threatened: false}, hunter}).kind, 'escort');
  assert.equal(order('garde-royale', {queen: {x: 1, z: 1, threatened: true}, hunter}).kind, 'attack');
  assert.equal(order('inconnue').kind, 'guard');
});

test('près du chasseur : des individus sortent du compte, reçoivent des ordres, et y retournent', () => {
  const w = settled(30, true);
  w.run(15);
  const hive = w.state.hives[0], size = F.islesInfestationHiveSizeV1(hive);
  assert.deepEqual(F.islesInfestationHiveMaterialiseV1(RULES, w.state, FAR_HUNTER, 0), [], 'personne loin de la ruche');
  const spawned = F.islesInfestationHiveMaterialiseV1(RULES, w.state, {x: SEWER.x + 20, z: SEWER.z}, 0);
  assert.ok(spawned.length >= 5 && spawned.length <= data.load.maxIndividuals, spawned.length + ' individus');
  assert.equal(F.islesInfestationHiveSizeV1(hive), size, 'aucune créature créée ni perdue');
  assert.equal(Object.keys(w.state.individuals).length, spawned.length);
  for (const one of spawned) assert.ok(Math.hypot(one.x - SEWER.x, one.z - SEWER.z) <= data.load.spawnRingMeters + 1e-6 || hive.nests.some(nest => Math.hypot(one.x - nest.x, one.z - nest.z) <= data.load.spawnRingMeters + 1e-6));
  assert.deepEqual(F.islesInfestationHiveMaterialiseV1(RULES, w.state, {x: SEWER.x, z: SEWER.z}, data.load.maxIndividuals), [], 'le plafond d’individus est tenu');
  // The hunter walks on the resin, cloaked: the hive feels him; off the resin and cloaked, it does not.
  const hosts = [{id: 'civil-proche', species: 'humain', kind: 'civil', x: SEWER.x + 30, z: SEWER.z + 10}, {id: 'enfant', species: 'humain', kind: 'civil', child: true, x: SEWER.x + 12, z: SEWER.z}];
  const onResin = {x: SEWER.x + 8, z: SEWER.z, cloaked: true};
  const orders = F.islesInfestationHiveOrdersV1(RULES, w.state, {grid: w.grid, adults: spawned, hosts, hunter: onResin});
  assert.equal(orders.length, spawned.length, 'un ordre par individu');
  assert.ok(orders.some(order => order.targetId === 'hunter'), 'la résine trahit le chasseur camouflé');
  assert.ok(orders.every(order => order.targetId !== 'enfant'), 'jamais un enfant');
  assert.ok(orders.filter(order => order.kind === 'abduct').every(order => order.targetId === 'civil-proche'));
  for (const order of orders) if (['attack', 'hunt', 'ambush', 'abduct'].includes(order.kind)) assert.ok(order.telegraphSeconds > 0, order.kind + ' s’annonce');
  const away = spawned.map(one => ({...one, x: at(8, 8).x, z: at(8, 8).z}));
  const blind = F.islesInfestationHiveOrdersV1(RULES, w.state, {grid: w.grid, adults: away, hosts: [], hunter: {x: at(8, 9).x, z: at(8, 9).z, cloaked: true}});
  assert.ok(blind.every(order => order.targetId !== 'hunter'), 'hors de la résine, le camouflage tient');
  const seen = F.islesInfestationHiveOrdersV1(RULES, w.state, {grid: w.grid, adults: away, hosts: [], hunter: {x: at(8, 9).x, z: at(8, 9).z, cloaked: false}});
  assert.ok(seen.some(order => order.targetId === 'hunter'), 'vu sans camouflage');
  assert.deepEqual(F.islesInfestationHiveOrdersV1(RULES, w.state, {grid: w.grid, adults: [{id: 'etranger', hostSpecies: 'cerf', x: 0, z: 0}]}), [], 'pas d’ordre à qui n’est pas de la ruche');
  // One dies, the others go back to the count.
  assert.ok(F.islesInfestationHiveKillV1(w.state, spawned[0].id));
  w.step(0, {dead: [spawned[1].id]});
  for (const one of spawned.slice(2)) assert.ok(F.islesInfestationHiveDematerialiseV1(w.state, one.id));
  assert.equal(F.islesInfestationHiveSizeV1(hive), size - 2);
  assert.deepEqual(w.state.individuals, {});
  assert.equal(F.islesInfestationHiveKillV1(w.state, 'inconnu'), false);
});

/* ---------- 4. hosts, cocoons, queen ---------- */
test('hôtes : enlevés hors de vue, collés près d’un œuf, délivrables ou achevables ; jamais un enfant', () => {
  const w = settled(10);
  w.eggs = [];
  w.run(12);
  const hive = w.state.hives[0], taken = w.events.filter(event => event.type === 'abduction');
  assert.ok(taken.length >= 3, taken.length + ' enlèvements en douze minutes');
  assert.ok(taken.every(event => event.hostId !== 'enfants'), 'jamais un enfant');
  assert.equal(w.hosts.find(host => host.id === 'enfants').count, 20);
  assert.ok(taken.every(event => event.hostId !== 'bad-blood'), 'une petite ruche ne prend pas un Bad Blood');
  // No egg: the hosts wait, glued; nothing is born.
  assert.equal(hive.eggs, 0);
  assert.ok(hive.cocoons.length >= 3 && hive.cocoons.every(cocoon => !cocoon.egg));
  assert.equal(w.first('birth'), undefined);
  for (const cocoon of hive.cocoons) assert.ok(Math.abs(Math.hypot(cocoon.x - SEWER.x, cocoon.z - SEWER.z) - data.cocoon.ringMeters) < 1e-6, 'collé près du cœur');
  // Freed before an egg opens: saved. Finished: nothing is born of it.
  const [first, second, third] = hive.cocoons.map(cocoon => cocoon.id), count = hive.cocoons.length;
  const freed = F.islesInfestationHiveFreeCocoonV1(RULES, w.state, first);
  assert.deepEqual([freed.type, freed.implanted, freed.text], ['cocoon-freed', false, data.text['cocoon-freed']]);
  assert.equal(F.islesInfestationHiveFinishCocoonV1(RULES, w.state, second).type, 'cocoon-finished');
  assert.equal(F.islesInfestationHiveFreeCocoonV1(RULES, w.state, first), null);
  assert.equal(hive.cocoons.length, count - 2);
  // An egg arrives: it opens, the parasite takes the host, and a creature is born after the gestation of its size.
  w.hosts = [];
  hive.eggs = 1;
  w.step(data.cocoon.openSeconds + 5);
  const glued = hive.cocoons.find(cocoon => cocoon.id === third);
  assert.ok(glued.egg && glued.seconds <= glued.implantAt);
  assert.equal(glued.implantAt, data.cocoon.gestationSeconds[glued.size] + data.cocoon.growSeconds);
  const size = F.islesInfestationHiveSizeV1(hive), seen = w.events.length;
  w.step(glued.seconds + 1);
  const birth = w.first('birth');
  assert.ok(birth && birth.hostId === glued.hostId && birth.species === glued.species && RULES.castes.list.some(caste => caste.id === birth.caste));
  const shot = w.events.slice(seen).filter(event => event.type === 'losses').length;
  assert.equal(F.islesInfestationHiveSizeV1(hive), size + 1 - shot, 'une créature de plus (moins celles que les hommes armés ont tuées)');
  // Freed too late: out of the hive, but the parasite is in.
  hive.eggs = 1;
  w.step(data.cocoon.openSeconds + 5);
  const late = hive.cocoons.find(cocoon => cocoon.egg);
  assert.equal(F.islesInfestationHiveFreeCocoonV1(RULES, w.state, late.id).implanted, true);
});

test('hors de vue seulement : les hôtes proches du chasseur sont laissés aux individus', () => {
  const w = settled(10);
  w.hunter = {x: at(22, MID).x, z: at(22, MID).z};
  w.run(12);
  for (const event of w.events.filter(item => item.type === 'abduction')) assert.ok(Math.hypot(event.x - w.hunter.x, event.z - w.hunter.z) > data.load.individualRadiusMeters, event.hostId);
});

test('la reine : une créature mue, tuable pendant la mue ; immobile elle pond ; attaquée elle se détache et combat', () => {
  const Q = data.queen, w = settled(Q.moultSize - 1);
  w.hosts = []; w.eggs = [];
  w.run(2);
  assert.equal(w.first('queen-moult-started'), undefined, 'pas de mue sous la taille');
  w.adult(at(22, MID + 2));
  w.step(1);
  const hive = w.state.hives[0];
  assert.equal(hive.queen.state, 'moulting');
  assert.equal(F.islesInfestationHiveSizeV1(hive), Q.moultSize - 1, 'celle qui mue quitte le rang');
  let queen = F.islesInfestationHiveQueenV1(RULES, hive);
  assert.deepEqual([queen.name, queen.state, queen.health, queen.maxHealth, queen.lays, queen.x], [Q.name, 'moulting', Q.moultHealth, Q.moultHealth, false, SEWER.x]);
  // Killed while it moults.
  assert.deepEqual(types(F.islesInfestationHiveHurtQueenV1(RULES, w.state, hive.id, Q.moultHealth / 2)), []);
  assert.deepEqual(types(F.islesInfestationHiveHurtQueenV1(RULES, w.state, hive.id, Q.moultHealth / 2)), ['moult-killed']);
  assert.equal(F.islesInfestationHiveQueenV1(RULES, hive), null);
  w.adult(at(22, MID + 2));
  w.run((Q.moultCooldownSeconds - 30) / 60);
  assert.equal(hive.queen.state, 'none', 'pas de nouvelle mue avant longtemps');
  w.run(1);
  assert.equal(hive.queen.state, 'moulting');
  w.run(Q.moultSeconds / 60 + 0.2);
  assert.equal(hive.queen.state, 'laying');
  assert.ok(w.first('queen-risen'));
  // Still, she lays, up to what the hive can keep.
  const eggs = hive.eggs;
  w.run(Q.layIntervalSeconds * 3 / 60);
  assert.equal(hive.eggs, eggs + 3);
  w.run(30);
  assert.equal(hive.eggs, Q.eggCap + Math.floor(F.islesInfestationHiveSizeV1(hive) * Q.eggCapPerSize));
  // The hunter comes near: she tears herself free, stops laying, and settles again once left alone.
  w.hunter = {x: SEWER.x + Q.detachRadiusMeters - 5, z: SEWER.z};
  hive.eggs = 0;
  w.step(2);
  queen = F.islesInfestationHiveQueenV1(RULES, hive);
  assert.deepEqual([queen.state, queen.fights, queen.lays, queen.maxHealth], ['detached', true, false, Q.health]);
  w.run(3);
  assert.equal(hive.eggs, 0, 'détachée, elle ne pond plus');
  w.hunter = FAR_HUNTER;
  w.run(Q.reattachSeconds / 60 + 0.2);
  assert.equal(hive.queen.state, 'laying');
  assert.ok(w.first('queen-settled'));
  // Hit while she lays: she fights; killed, the hive has no queen.
  assert.deepEqual(types(F.islesInfestationHiveHurtQueenV1(RULES, w.state, hive.id, 100)), ['queen-detached']);
  const dead = F.islesInfestationHiveHurtQueenV1(RULES, w.state, hive.id, Q.health);
  assert.deepEqual([dead[0].type, dead[0].text], ['queen-killed', data.text['queen-killed']]);
  assert.equal(F.islesInfestationHiveCensusV1(w.state, w.grid).queens, 0);
  assert.deepEqual(F.islesInfestationHiveHurtQueenV1(RULES, w.state, 'ruche-9', 10), []);
});

test('une ruche sans créature ni reine s’éteint, et sa résine sèche', () => {
  const w = world();
  w.hosts = []; w.eggs = [];
  w.step(0, {adults: [{id: 'seule', hostSpecies: 'cerf', ...at(22, MID)}]});
  w.run(20);
  assert.ok(w.state.resin.covered > 20);
  w.step(1, {dead: ['seule']});
  assert.equal(w.first('hive-dead').hive, 'ruche-1');
  assert.equal(w.alive().length, 0);
  w.run(4);
  assert.equal(w.state.resin.covered, 0, 'la résine d’une ruche morte tombe');
  assert.equal(F.islesInfestationHiveCensusV1(w.state, w.grid).creatures, 0);
});

/* ---------- 5. humans, fauna, Bad Blood ---------- */
test('humains : l’alerte monte par cinq niveaux, l’île s’évacue par ses ports, et la résine peut les fermer', () => {
  assert.equal(data.humans.levels.length, 5);
  assert.deepEqual(data.humans.levels.map(level => level.level), [1, 2, 3, 4, 5]);
  const w = settled(40, true);
  const levels = [1];
  // Until the first quarter of the island has left and ARGOS holds a specimen.
  for (let i = 0; i < 240 && !(w.first('evacuation') && w.first('argos-capture')); i++) w.run(1, () => { if (w.state.humans.level !== levels[levels.length - 1]) levels.push(w.state.humans.level); });
  assert.deepEqual(levels, [1, 2, 3, 4, 5], 'les niveaux montent un à un, sans redescendre');
  const alerts = w.events.filter(event => event.type === 'alert');
  assert.equal(alerts.length, 4);
  assert.match(alerts[3].text, /^Alerte 5\/5 — Évacuation générale\./);
  // Armed humans and ARGOS shoot the creatures; ARGOS takes some alive.
  assert.ok(w.events.some(event => event.type === 'losses' && event.cause === 'armes'));
  assert.ok(w.first('argos-capture'));
  assert.ok(w.state.humans.specimens.length >= 1 && w.state.humans.specimens.length <= data.humans.argos.maxSpecimens);
  // The evacuation starves the hive of civilians.
  assert.ok(w.first('evacuation'), 'l’évacuation est annoncée');
  assert.ok(w.state.humans.remaining < 1);
  const left = w.state.humans.remaining;
  assert.ok(left > 0 && left <= 0.75, 'reste ' + left);
  assert.ok(w.hosts.filter(host => host.kind === 'civil' && !host.child).every(host => host.count <= Math.ceil(30 * left) + 8), 'moins d’hôtes civils');
  // Both ways out under the resin: nobody leaves any more.
  for (const exit of EXITS) { F.islesInfestationResinAddSourceV1(RULES.resin, w.state.resin, w.grid, 0, exit.x, exit.z); w.state.resin.density[F.islesInfestationGridCellV1(w.grid, exit.x, exit.z)] = 1; }
  w.run(5);
  assert.ok(w.first('exits-lost'));
  assert.ok(Math.abs(w.state.humans.remaining - left) < 0.01);
  // Without a hive, a whole evacuation ends.
  const empty = world(SEED, rulesWith(rules => { rules.humans.levels[0].evacuationPerMinute = 0.5; }));
  empty.run(3);
  assert.ok(empty.first('evacuation-complete'));
  assert.equal(empty.step(1).civilShare, 0);
});

test('trois camps : qui tire sur qui, à quel niveau ; un enfant n’est jamais une cible', () => {
  const stance = (from, to, level) => F.islesInfestationHiveStanceV1(RULES, from, to, level);
  assert.equal(stance('arme', 'creature', 1), 'attaque');
  assert.equal(stance('arme', 'chasseur', 1), 'ignore', 'au début, les hommes armés ne tirent pas sur le chasseur');
  const from = data.humans.levels.find(level => level.hunterShot).level;
  assert.equal(stance('arme', 'chasseur', from), 'attaque');
  assert.equal(stance('argos', 'creature', 1), 'capture');
  assert.equal(stance('argos', 'chasseur', 1), 'attaque');
  assert.equal(stance('civil', 'creature', 3), 'fuit');
  assert.equal(stance('faune', 'creature', 3), 'fuit');
  assert.equal(stance('creature', 'bad-blood', 1), 'enleve');
  assert.equal(stance('creature', 'chasseur', 1), 'attaque');
  for (const camp of ['creature', 'arme', 'argos', 'bad-blood', 'chasseur']) for (let level = 1; level <= 5; level++) assert.equal(stance(camp, 'enfant', level), 'ignore');
});

test('ARGOS : une brèche libère les spécimens et peut relancer l’infestation', () => {
  const rules = rulesWith(r => { r.humans.argos.breachChancePerMinutePerSpecimen = 60; });
  const grid = island(), state = F.createIslesInfestationHiveV1(SEED, grid), lab = at(44, 44);
  state.humans.specimens.push('cerf', 'humain', 'humain');
  const out = F.islesInfestationHiveStepV1(rules, state, {seconds: 2, grid, shelters: SHELTERS, argosSites: [lab]});
  assert.deepEqual(types(out.events).slice(0, 2), ['argos-breach', 'hive-founded']);
  assert.deepEqual([out.events[0].count, out.events[0].x, out.events[0].z], [3, lab.x, lab.z]);
  assert.deepEqual(state.humans.specimens, []);
  const hive = state.hives[0];
  assert.ok(hive.alive && F.islesInfestationHiveSizeV1(hive) === 3, 'trois créatures libres fondent une ruche');
  assert.equal(hive.site.id, CAVE.id, 'dans l’abri le plus proche du laboratoire');
  assert.deepEqual(hive.species, {cerf: 1, humain: 2});
});

test('faune : elle fuit la résine, les gros se défendent, elle se raréfie', () => {
  const w = settled(20, true);
  const before = F.islesInfestationHiveFaunaV1(RULES, w.state, w.grid, {x: SEWER.x + 30, z: SEWER.z + 30, size: 'small'});
  assert.equal(before.density, 1);
  w.run(25);
  const near = F.islesInfestationHiveFaunaV1(RULES, w.state, w.grid, {x: SEWER.x + 30, z: SEWER.z + 30, size: 'small'});
  assert.ok(near.fleeFrom && Math.hypot(near.fleeFrom.x - SEWER.x - 30, near.fleeFrom.z - SEWER.z - 30) <= data.fauna.fleeRadiusMeters);
  assert.equal(near.defends, false);
  const big = F.islesInfestationHiveFaunaV1(RULES, w.state, w.grid, {x: at(54, 5).x, z: at(54, 5).z, size: 'large'});
  assert.deepEqual([big.fleeFrom, big.defends], [null, true]);
  const animals = w.events.filter(event => event.type === 'abduction' && event.kind === 'faune').length;
  assert.ok(animals > 0, 'des bêtes sont prises');
  const coverage = F.islesInfestationResinCoverageV1(w.state.resin, w.grid);
  assert.ok(near.density < 1 && near.density >= data.fauna.minDensity);
  assert.ok(near.density <= Math.max(data.fauna.minDensity, 1 - Math.max(animals * data.fauna.perAbduction, coverage * data.fauna.coverageWeight)) + 1e-9, 'densité ' + near.density);
  assert.equal(w.step(1).faunaShare, near.density);
});

test('Bad Blood : hôte possible d’une ruche forte ; ce qui en naît est unique', () => {
  const rules = rulesWith(r => { r.abduction.weights['bad-blood'] = 2; r.abduction.resist['bad-blood'] = 0; });
  const w = settled(40, true, rules);
  w.hosts = w.hosts.filter(host => host.id === 'bad-blood');
  w.hosts[0].count = 3;
  Object.assign(w.hosts[0], at(22, MID + 3));
  w.state.hives[0].eggs = 6;
  w.run(40);
  const taken = w.events.filter(event => event.type === 'abduction');
  assert.ok(taken.length >= 2 && taken.every(event => event.kind === 'bad-blood'), taken.length + ' Bad Blood pris');
  const born = w.events.filter(event => event.type === 'yautja-born');
  assert.equal(born.length, 1, 'un seul à la fois');
  assert.equal(born[0].text, data.text['yautja-born']);
  assert.equal(F.islesInfestationHiveCensusV1(w.state, w.grid).yautjaBorn, true);
  assert.ok(w.events.some(event => event.type === 'birth' && event.species === 'yautja'), 'les suivants naissent créatures ordinaires');
  F.islesInfestationHiveBossDeadV1(w.state);
  assert.equal(F.islesInfestationHiveCensusV1(w.state, w.grid).yautjaBorn, false);
});

/* ---------- 6. wars ---------- */
test('guerre de ruches : loin, une rivale naît d’elle-même ; proches sans se toucher, elles se pillent', () => {
  const rules = rulesWith(r => { r.rivals.minSeconds = 60; r.war.raid.intervalSeconds = 30; r.resin.growth.cellsPerMinute = 0; r.resin.growth.perBuilder = 0; });
  const w = world(SEED, rules), west = at(22, MID + 2), east = at(56, 44);
  w.hosts = []; w.eggs = [];
  for (let i = 0; i < 10; i++) w.adult(west);
  // Too early for a rival: the far newcomer joins the mother.
  w.adult(east);
  assert.equal(w.state.hives.length, 1);
  w.run(2);
  const out = w.adult(east);
  assert.equal(out.events[0].type, 'rival-formed');
  assert.equal(w.state.hives[1].kind, 'rival');
  assert.equal(w.state.hives[1].site.id, CAVE.id, 'dans l’abri libre le plus proche');
  assert.ok(Math.hypot(east.x - SEWER.x, east.z - SEWER.z) > data.enrol.rangeMeters && Math.hypot(CAVE.x - SEWER.x, CAVE.z - SEWER.z) <= data.war.raid.rangeMeters);
  for (let i = 0; i < 5; i++) w.adult(east);
  const [mother, rival] = w.state.hives;
  mother.eggs = 5; rival.eggs = 5;
  mother.cocoons.push({id: 'c-test', hostId: 'h', species: 'cerf', kind: 'faune', size: 'small', traits: [], x: west.x, z: west.z, nest: mother.site.id, egg: false, seconds: 9999, implantAt: 100});
  w.run(6);
  assert.equal(w.state.wars['0|1'].mode, 'raid');
  assert.equal(w.first('war-raid').text, data.text['war-raid']);
  const raids = w.events.filter(event => event.type === 'raid');
  assert.ok(raids.length >= 8, raids.length + ' raids');
  assert.ok(raids.some(event => event.eggs > 0), 'des œufs sont volés');
  assert.ok(raids.some(event => event.hosts > 0), 'des hôtes sont volés');
  assert.equal(mother.eggs + rival.eggs + mother.cocoons.concat(rival.cocoons).filter(cocoon => cocoon.egg).length, 10, 'aucun œuf créé ni perdu');
  assert.equal(mother.cocoons.length + rival.cocoons.length, 1);
  assert.ok(raids.filter(event => event.hive === mother.id).length > raids.filter(event => event.hive === rival.id).length, 'la plus forte pille plus souvent');
});

test('simulation longue : la ruche naît, grandit, mue une reine, fonde un nid ; une rivale apparaît et le front se résout', () => {
  const w = world();
  w.adult(at(23, MID + 2));
  let peak = 0, coverageAtRival = 0;
  const hours = 4;
  for (let minute = 0; minute < hours * 60; minute++) {
    // The parasites of the island give an adult a minute for the first quarter of an hour; then the hive lives by itself.
    if (minute > 0 && minute < 15) w.adult(at(18 + minute, MID + 2), minute % 3 ? 'humain' : 'sanglier', minute % 3 ? ['humain'] : ['fouisseur']);
    w.run(1);
    peak = Math.max(peak, F.islesInfestationHiveCensusV1(w.state, w.grid).creatures);
    if (!coverageAtRival && w.first('rival-formed')) coverageAtRival = F.islesInfestationResinCoverageV1(w.state.resin, w.grid);
    if (w.first('hive-absorbed')) break;
  }
  if (process.env.ISLES_INFESTATION_TRACE) console.log(w.events.filter(event => !['birth', 'abduction', 'enrolled', 'egg-carried', 'losses', 'clash'].includes(event.type))
    .map(event => Math.round(event.at / 60) + ' min ' + event.type + ' ' + (event.hive ?? '') + ' ' + (event.other ?? '')).join('\n'), F.islesInfestationHiveCensusV1(w.state, w.grid), 'pic', peak, w.state.humans);
  const order = ['hive-founded', 'queen-moult-started', 'queen-risen', 'nest-founded', 'rival-formed', 'war-front', 'war-duel', 'queen-duel', 'hive-absorbed'];
  const moments = order.map(type => w.first(type)?.at ?? null);
  for (let i = 0; i < order.length; i++) assert.notEqual(moments[i], null, order[i] + ' est arrivé (' + JSON.stringify(Object.fromEntries(order.map((type, k) => [type, moments[k]]))) + ')');
  for (let i = 1; i < order.length; i++) assert.ok(moments[i] >= moments[i - 1], `${order[i - 1]} (${moments[i - 1]} s) avant ${order[i]} (${moments[i]} s)`);
  // It grew by itself: births from glued hosts, eggs carried then laid.
  assert.ok(w.first('egg-carried'), 'des œufs épars sont ramenés');
  assert.ok(w.events.filter(event => event.type === 'birth').length >= 20);
  assert.ok(peak >= data.rivals.minSize, 'pic de ' + peak + ' créatures');
  assert.ok(moments[2] - moments[1] >= data.queen.moultSeconds - 1, 'la mue dure');
  // The nest is tied to the heart by resin, and far enough from it.
  const nest = w.first('nest-founded'), mother = w.state.hives[0];
  assert.ok(Math.hypot(nest.x - mother.site.x, nest.z - mother.site.z) >= data.nests.minDistanceMeters);
  // The rival came late, from a far nest of the mother, and took its ground.
  const rivalEvent = w.first('rival-formed'), rival = w.state.hives[1];
  assert.ok(rivalEvent.at >= data.rivals.minSeconds);
  assert.equal(rival.parent, mother.id);
  assert.ok(Math.hypot(rivalEvent.x - mother.site.x, rivalEvent.z - mother.site.z) >= data.rivals.minDistanceMeters);
  assert.ok(coverageAtRival > 0.02, 'l’infestation s’est étendue : ' + coverageAtRival);
  // The front was fought before the queens met, creatures died on it, and one hive ate the other.
  assert.ok(moments[6] - moments[5] >= 120, 'le front dure avant le duel : ' + (moments[6] - moments[5]) + ' s');
  assert.ok(w.events.some(event => event.type === 'clash' && event.at < moments[6]));
  assert.ok(w.events.some(event => event.type === 'clash'), 'combats à la rencontre');
  const end = w.first('hive-absorbed'), loser = w.state.hives.find(hive => hive.id === end.other), winner = w.state.hives.find(hive => hive.id === end.hive);
  assert.ok(!loser.alive && winner.alive);
  assert.equal(w.state.resin.cells[loser.index], 0, 'toute la résine de la perdante passe à la gagnante');
  assert.ok(winner.nests.some(item => item.id === loser.site.id), 'son cœur devient un nid de la gagnante');
  assert.equal(w.state.wars[Math.min(loser.index, winner.index) + '|' + Math.max(loser.index, winner.index)], undefined);
  assert.equal(w.alive().length, 1);
  // Books kept: every cell counted, nobody below zero, no child taken.
  let owned = 0;
  for (const owner of w.state.resin.owner) if (owner >= 0) owned++;
  assert.equal(owned, w.state.resin.covered);
  for (const hive of w.state.hives) for (const count of Object.values({...hive.pool, ...hive.species})) assert.ok(count > 0 && Number.isInteger(count));
  assert.ok(w.events.every(event => event.hostId !== 'enfants'));
  assert.equal(w.hosts.find(host => host.id === 'enfants').count, 20);
});

test('l’île submergée : la part couverte sert la défaite', () => {
  const rules = rulesWith(r => { r.resin.growth.cellsPerMinute = 60; });
  const w = settled(8, false, rules);
  w.hosts = [];
  let out = w.step(1);
  assert.equal(out.defeat, false);
  for (let i = 0; i < 60 && !out.defeat; i++) out = w.step(60);
  assert.equal(out.defeat, true);
  assert.ok(out.coverage >= data.resin.coverage.defeat && out.coverage < data.resin.coverage.defeat + 0.03);
  assert.ok(w.first('resin-warn').at < w.first('resin-defeat').at);
  assert.equal(w.first('resin-defeat').text, data.text['resin-defeat']);
  assert.equal(w.events.filter(event => event.type === 'resin-defeat').length, 1);
});

/* ---------- 7. determinism, save, load ---------- */
test('déterministe : même graine, même histoire ; le pas de temps ne change rien ; la sauvegarde reprend au même point', () => {
  const story = (seed, stepSeconds) => {
    const w = world(seed);
    for (let i = 0; i < 14; i++) w.adult(at(18 + i, MID + 2));
    for (let t = 0; t < 1500; t += stepSeconds) w.step(stepSeconds);
    return w;
  };
  const a = story(SEED, 5), b = story(SEED, 5), c = story(SEED, 0.25), d = story(SEED + 1, 5);
  assert.deepEqual(a.events, b.events);
  assert.deepEqual([...a.state.resin.owner], [...b.state.resin.owner]);
  assert.deepEqual(F.islesInfestationHiveCensusV1(a.state, a.grid), F.islesInfestationHiveCensusV1(c.state, c.grid), 'par pas de cinq secondes ou d’un quart de seconde');
  assert.notDeepEqual(a.events, d.events, 'une autre graine, une autre histoire');
  // Save, reload, go on: the same as never having stopped.
  const save = clone(F.islesInfestationHiveSaveV1(a.state, a.grid));
  assert.ok(JSON.stringify(save).length < 60000, 'sauvegarde légère : ' + JSON.stringify(save).length + ' caractères');
  const loaded = F.islesInfestationHiveLoadV1(save, a.grid);
  assert.deepEqual([...loaded.resin.owner], [...a.state.resin.owner]);
  assert.equal(loaded.resin.covered, a.state.resin.covered);
  const reloaded = {...a, state: loaded, events: []};
  const go = (state, hosts, eggs) => { const events = []; for (let i = 0; i < 120; i++) events.push(...F.islesInfestationHiveStepV1(RULES, state, {seconds: 5, grid: a.grid, shelters: SHELTERS, hosts, looseEggs: eggs, exits: EXITS, hunter: FAR_HUNTER}).events); return events; };
  const hosts = clone(a.hosts), eggs = clone(a.eggs);
  assert.deepEqual(go(reloaded.state, hosts, eggs), go(a.state, hosts, eggs));
  assert.deepEqual([...reloaded.state.resin.owner], [...a.state.resin.owner]);
  assert.deepEqual(F.islesInfestationHiveCensusV1(reloaded.state, a.grid), F.islesInfestationHiveCensusV1(a.state, a.grid));
  assert.equal(F.islesInfestationHiveLoadV1(save, F.createIslesInfestationGridV1({originX: 0, originZ: 0, cellMeters: CELL, width: 10, height: 10}, () => 'open')), null, 'une autre grille : refusé');
  assert.equal(F.islesInfestationHiveLoadV1(null, a.grid), null);
  assert.equal(F.islesInfestationHiveLoadV1({...save, version: 2}, a.grid), null);
});

test('données : tous les textes du joueur existent et sont en français, les valeurs sont saines', () => {
  for (const key of ['hive-founded', 'nest-founded', 'queen-moult-started', 'queen-risen', 'queen-detached', 'queen-settled', 'queen-killed', 'moult-killed', 'rival-formed', 'war-front', 'war-raid',
    'war-duel', 'hive-absorbed', 'hive-dead', 'alert', 'evacuation', 'evacuation-complete', 'exits-lost', 'argos-capture', 'argos-breach', 'yautja-born', 'resin-warn', 'resin-defeat', 'cocoon-freed', 'cocoon-finished'])
    assert.ok(data.text[key]?.length > 8, key);
  assert.equal(data.resin.coverage.defeat, 0.6);
  assert.deepEqual(data.cocoon.gestationSeconds, {small: 40, medium: 90, large: 180});
  assert.equal(data.resin.growth.terrain.blocked, 0);
  assert.ok(data.resin.growth.terrain.tunnel > data.resin.growth.terrain.wall && data.resin.growth.terrain.wall > data.resin.growth.terrain.street && data.resin.growth.terrain.street > data.resin.growth.terrain.open);
  for (let i = 1; i < data.humans.levels.length; i++) assert.ok(data.humans.levels[i].heat > data.humans.levels[i - 1].heat);
  assert.ok(data.resin.effects.creatureSpeed > 1 && data.resin.effects.hunterSpeed < 1 && data.resin.effects.creatureStealth < 1);
  assert.equal(data.abduction.weights.enfant, undefined);
});
