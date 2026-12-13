import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTerrainFloraV1";
export * from "./app/game/isles/islesTerrainFarmlandV1";
export * from "./app/game/isles/islesTerrainSeabedV1";
export * from "./app/game/isles/islesTerrainGeologyV1";
export * from "./app/game/isles/islesTerrainTidesV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const nature = JSON.parse(await readFile('app/game/data/islesTerrainNatureV1.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const FL = nature.flora, FA = nature.farmland, S = nature.seabed, KM = source.scale * 1000, TINY = 1e-9, SEED = source.seed;
const LANDS = [...source.islands.map(island => ({id: island.id, biome: island.biome})), {id: source.chain.id, biome: source.chain.biome}];
const reliefOf = id => living.relief.islands[id];
const lands = F.islesTerrainLandsV1(source);

test('chaque biome de l’archipel a ses étages de végétation, du rivage au sommet, sans trou', () => {
  for (const land of LANDS) {
    assert.ok(FL.biomes[land.biome], 'étages écrits pour le biome ' + land.biome);
    const relief = reliefOf(land.id), belts = F.islesTerrainStrataV1(FL, land.biome, relief);
    assert.ok(belts.length >= 2, land.id + ' a plusieurs étages');
    assert.equal(belts[0].from, 0);
    for (let i = 0; i < belts.length; i++) {
      assert.ok(belts[i].to > belts[i].from, land.id + ' : étage ' + belts[i].id + ' ' + belts[i].from + '–' + belts[i].to);
      if (i) assert.equal(belts[i].from, belts[i - 1].to, 'les étages se touchent');
      assert.ok(belts[i].label && belts[i].biome === land.biome);
      for (const plant of Object.keys(belts[i].plants)) assert.ok(FL.plants[plant], land.biome + ' : plante ' + plant);
    }
    assert.ok(Math.abs(belts[belts.length - 1].to - relief.peak) < TINY, 'le dernier étage va au sommet de ' + land.id);
    assert.equal(new Set(belts.map(belt => belt.id)).size, belts.length);
  }
  for (const biome of Object.values(FL.biomes)) for (const key of [biome.alpine, biome.nival]) if (key) assert.ok(FL.upperBelts[key], key);
  assert.equal(F.islesTerrainStrataV1(FL, 'biome inconnu', {peak: 100, treeLine: 100, snowLine: null})[0].biome, 'default');
});

test('l’étage change avec l’altitude : feuillus en bas, résineux plus haut, pelouse puis neiges au mont Hollow', () => {
  const relief = reliefOf('hollowpine'), at = altitude => F.islesTerrainStratumV1(FL, 'forêt de pins', altitude, relief).id;
  assert.deepEqual([1, 150, 500, 900, relief.treeLine + 50, relief.snowLine + 50].map(at), ['littoral', 'collineen', 'montagnard', 'subalpin', 'alpin', 'nival']);
  assert.equal(at(-5), 'littoral'); assert.equal(at(relief.peak + 100), 'nival');
  assert.ok(F.islesTerrainStratumV1(FL, 'forêt de pins', 900, relief).plants.pin && !F.islesTerrainStratumV1(FL, 'forêt de pins', relief.snowLine + 50, relief).plants.pin, 'pas de pin dans les neiges');
  // The same altitude does not carry the same plants under another biome.
  assert.notDeepEqual(F.islesTerrainStratumV1(FL, 'jungle', 200, reliefOf('verdant')).plants, F.islesTerrainStratumV1(FL, 'désert', 200, reliefOf('redmesa')).plants);
  assert.equal(F.islesTerrainStratumV1(FL, 'toundra', reliefOf('frost-isle').peak * 0.9, reliefOf('frost-isle')).id, 'calotte');
  assert.equal(F.islesTerrainStratumV1(FL, 'volcan', reliefOf('ember').peak - 10, reliefOf('ember')).label, 'lande de cendres');
  // Near a limit the belts reach into each other; far from it the roll changes nothing.
  const limit = F.islesTerrainStrataV1(FL, 'forêt de pins', relief)[1].to, band = nature.geology.transitions.altitudeBandMeters;
  const mix = roll => F.islesTerrainStratumMixV1(FL, 'forêt de pins', limit - 5, relief, band, roll).id;
  assert.equal(mix(0.1), 'collineen'); assert.equal(mix(0.9), 'montagnard');
  assert.equal(F.islesTerrainStratumMixV1(FL, 'forêt de pins', limit - 100, relief, band, 0.99).id, 'collineen');
});

test('chaque plante dit à quoi elle sert : couvert, nourriture, cueillette, feu, blessure', () => {
  const layers = new Set(), tiles = new Set(living.species ? ['water', 'ford', 'sand', 'grass', 'jungle', 'mud', 'road', 'bush', 'rock', 'tree', 'pine', 'palm', 'cactus', 'deadtree', 'snow', 'savanna'] : []);
  for (const [id, plant] of Object.entries(FL.plants)) {
    assert.ok(plant.label && plant.layer && tiles.has(plant.tile), id + ' : tuile ' + plant.tile);
    assert.ok(plant.cover >= 0 && plant.cover <= 1 && plant.height > 0, id);
    assert.ok(plant.fire.flammability >= 0 && plant.fire.flammability <= 1 && plant.fire.burnSeconds >= 0 && plant.fire.regrowDays >= 0, id);
    for (const diet of plant.food) assert.ok(FL.diets[diet], id + ' nourrit ' + diet);
    if (plant.flora) assert.ok(living.flora[plant.flora], id + ' : modèle de flore ' + plant.flora);
    if (plant.forage) {
      assert.ok(plant.forage.item && plant.forage.label && plant.forage.amount[0] >= 1 && plant.forage.amount[1] >= plant.forage.amount[0], id);
      for (const season of plant.forage.seasons) assert.ok(FL.seasons.includes(season), id + ' : ' + season);
    }
    if (plant.harm) assert.ok(plant.harm.kind && plant.harm.damagePerSecond > 0 && plant.harm.slow > 0 && plant.harm.slow <= 1, id);
    layers.add(plant.layer);
  }
  const all = Object.values(FL.plants), used = new Set(Object.values(FL.biomes).flatMap(biome => biome.belts.flatMap(belt => Object.keys(belt.plants))));
  for (const belt of Object.values(FL.upperBelts)) for (const id of Object.keys(belt.plants)) used.add(id);
  for (const id of Object.keys(FL.plants)) assert.ok(used.has(id), 'plante utilisée dans un étage : ' + id);
  assert.ok(layers.size >= 5 && all.length >= 40, layers.size + ' strates, ' + all.length + ' plantes');
  assert.ok(all.filter(plant => plant.forage).length >= 20 && all.filter(plant => plant.harm).length >= 8 && all.filter(plant => plant.food.length).length >= 35);
  for (const diet of Object.keys(FL.diets)) if (diet !== 'algues') assert.ok(all.some(plant => plant.food.includes(diet)), 'une plante nourrit : ' + diet);
});

test('le couvert dépend de la plante et de la posture du corps', () => {
  const cover = (plant, posture) => F.islesTerrainCoverV1(FL, plant, posture);
  assert.equal(cover(null), 0); assert.equal(cover('plante inconnue'), 0);
  assert.equal(cover('roseau', 'crouched'), FL.plants.roseau.cover, 'les roseaux cachent un corps accroupi');
  assert.ok(cover('fougere', 'prone') > cover('fougere', 'crouched') && cover('fougere', 'crouched') > cover('fougere', 'standing'), 'la fougère cache mieux un corps couché');
  assert.ok(cover('hautes-herbes', 'crouched') > cover('herbe', 'prone'), 'les hautes herbes cachent mieux que le pré');
  assert.equal(cover('pin', 'standing'), FL.plants.pin.cover);
  for (const id of Object.keys(FL.plants)) for (const posture of Object.keys(FL.postures)) assert.ok(cover(id, posture) >= 0 && cover(id, posture) <= 1);
});

test('la flore nourrit la faune : pâtures par régime et par étage', () => {
  assert.ok(F.islesTerrainFeedsV1(FL, 'herbe', 'herbe') && !F.islesTerrainFeedsV1(FL, 'herbe', 'fruits') && !F.islesTerrainFeedsV1(FL, null, 'herbe'));
  const savanna = F.islesTerrainStratumV1(FL, 'savane', 40, reliefOf('tallgrass')), ice = F.islesTerrainStratumV1(FL, 'toundra', 600, reliefOf('frost-isle'));
  const tundra = F.islesTerrainStratumV1(FL, 'toundra', 100, reliefOf('frost-isle')), jungle = F.islesTerrainStratumV1(FL, 'jungle', 60, reliefOf('verdant'));
  assert.ok(F.islesTerrainPastureV1(FL, savanna, 'herbe') > 0.4, 'la savane nourrit les brouteurs');
  assert.equal(F.islesTerrainPastureV1(FL, ice, 'herbe'), 0, 'rien à brouter sur la calotte');
  assert.ok(F.islesTerrainPastureV1(FL, tundra, 'lichen') > F.islesTerrainPastureV1(FL, savanna, 'lichen'), 'le lichen est dans la toundra');
  assert.ok(F.islesTerrainPastureV1(FL, jungle, 'fruits') > F.islesTerrainPastureV1(FL, savanna, 'fruits'), 'les fruits sont dans la jungle');
  for (const belt of [savanna, ice, tundra, jungle]) for (const diet of Object.keys(FL.diets)) { const share = F.islesTerrainPastureV1(FL, belt, diet); assert.ok(share >= 0 && share <= 1); }
});

test('la cueillette suit les saisons ; les quantités restent dans les bornes des données', () => {
  assert.equal(F.islesTerrainForageV1(FL, 'myrtille', 'hiver', 0.5), null, 'pas de myrtilles en hiver');
  assert.equal(F.islesTerrainForageV1(FL, 'fougere', 'été', 0.5), null, 'rien à cueillir sur une fougère');
  assert.equal(F.islesTerrainForageV1(FL, null, 'été', 0.5), null);
  const [min, max] = FL.plants.myrtille.forage.amount;
  assert.deepEqual(F.islesTerrainForageV1(FL, 'myrtille', 'été', 0), {item: 'myrtilles', label: 'myrtilles', amount: min, toxic: false});
  assert.equal(F.islesTerrainForageV1(FL, 'myrtille', 'été', 1).amount, max);
  for (let roll = 0; roll <= 1; roll += 0.05) { const got = F.islesTerrainForageV1(FL, 'myrtille', 'été', roll).amount; assert.ok(Number.isInteger(got) && got >= min && got <= max); }
  assert.ok(F.islesTerrainForageV1(FL, 'champignon', 'automne', 0.5, 0.1).toxic && !F.islesTerrainForageV1(FL, 'champignon', 'automne', 0.5, 0.5).toxic, 'un champignon sur cinq est toxique');
  for (const season of FL.seasons) assert.ok(Object.keys(FL.plants).some(id => F.islesTerrainForageV1(FL, id, season, 0.5)), 'quelque chose à cueillir en ' + season);
});

test('les épineux blessent et ralentissent ; l’herbe ne blesse pas', () => {
  assert.equal(F.islesTerrainHarmV1(FL, 'herbe', 5), null);
  const thorns = F.islesTerrainHarmV1(FL, 'cactus', 2);
  assert.deepEqual(thorns, {kind: 'épines', damage: FL.plants.cactus.harm.damagePerSecond * 2, slow: FL.plants.cactus.harm.slow});
  assert.equal(F.islesTerrainHarmV1(FL, 'cactus', -1).damage, 0);
});

test('une plante sèche et inflammable prend feu plus vite ; la pluie, l’eau et la roche arrêtent le feu', () => {
  const chance = (plant, air, seconds = 1) => F.islesTerrainIgniteChanceV1(FL, plant, air, seconds), dry = {wetness: 0};
  assert.ok(chance('hautes-herbes', dry) > chance('feuillu-tropical', dry) && chance('feuillu-tropical', dry) > 0);
  assert.equal(chance('nenuphar', dry), 0); assert.equal(chance(null, dry), 0); assert.equal(chance('hautes-herbes', {wetness: FL.fire.wetnessStops}), 0);
  assert.ok(chance('pin', {wetness: 0.5}) < chance('pin', dry), 'l’humidité freine');
  assert.ok(chance('pin', {wetness: 0, windAlong: 1}) > chance('pin', dry) && chance('pin', {wetness: 0, windAlong: -1}) === chance('pin', dry), 'le vent pousse le feu');
  assert.ok(chance('pin', {wetness: 0, slope: 0.5}) > chance('pin', dry) && chance('pin', {wetness: 0, slope: -0.5}) === chance('pin', dry), 'le feu monte plus vite');
  assert.ok(chance('pin', dry, 10) > chance('pin', dry, 1) && chance('pin', dry, 1e6) <= 1 && chance('pin', dry, 0) === 0);
  const burn = F.islesTerrainBurnV1(FL, 'pin');
  assert.ok(burn.seconds === FL.plants.pin.fire.burnSeconds && burn.damagePerSecond === FL.fire.damagePerSecond && burn.smokeMeters > 0 && burn.leavesTile === FL.fire.scorchedTile);
  assert.equal(F.islesTerrainBurnV1(FL, 'nenuphar'), null);
});

/** A square of tall grass crossed by a river (column 10) with one ford of grass; lit in the west. */
function prairie(wetness, seed) {
  const size = 21, plants = [], tiles = [];
  for (let iz = 0; iz < size; iz++) for (let ix = 0; ix < size; ix++) { const river = ix === 10; plants.push(river ? null : 'hautes-herbes'); tiles.push(river ? 'water' : 'savanna'); }
  let grid = F.islesTerrainLightV1(FL, {width: size, depth: size, plants, tiles, state: new Float32Array(size * size)}, 10 * size + 2);
  const random = F.islesTerrainRandomV1(seed), lit = [], burnt = [];
  for (let step = 0; step < 600; step++) {
    const next = F.islesTerrainFireStepV1(FL, grid, {wetness, windX: 1, windZ: 0}, 1, random);
    grid = next.grid; lit.push(...next.lit); burnt.push(...next.burnt);
  }
  return {grid, lit, burnt, size};
}

test('un feu de prairie brûle toute la rive sèche, ne traverse pas la rivière et ne prend pas sous la pluie', () => {
  const {grid, lit, burnt, size} = prairie(0, SEED);
  for (let iz = 0; iz < size; iz++) for (let ix = 0; ix < size; ix++) {
    const state = grid.state[iz * size + ix];
    if (ix < 10) assert.equal(state, -1, 'la rive ouest a brûlé : ' + ix + ',' + iz);
    else assert.equal(state, 0, 'la rivière et l’autre rive sont intactes : ' + ix + ',' + iz);
  }
  assert.equal(burnt.length, 10 * size); assert.equal(lit.length, 10 * size - 1);
  assert.equal(new Set(lit).size, lit.length, 'une case ne s’allume qu’une fois');
  const again = prairie(0, SEED);
  assert.deepEqual(again.lit, lit, 'même graine, même feu');
  assert.notDeepEqual(prairie(0, SEED + 1).lit, lit, 'autre graine, autre feu');
  const soaked = prairie(0.9, SEED);
  assert.equal(soaked.lit.length, 0); assert.equal(soaked.burnt.length, 1, 'sous la pluie, seule la case allumée brûle');
  // Lighting bare ground, water or a burnt cell does nothing, and the input grid is never modified.
  const base = {width: 2, depth: 1, plants: [null, 'pin'], tiles: ['grass', 'rock'], state: new Float32Array(2)};
  assert.deepEqual([...F.islesTerrainLightV1(FL, base, 0).state], [0, 0]); assert.deepEqual([...F.islesTerrainLightV1(FL, base, 1).state], [0, 0]);
  assert.deepEqual([...base.state], [0, 0]);
});

test('la campagne suit un parcellaire réel : champs sans chevauchement, clôtures, chemins et barrières', () => {
  const sizes = {sections: [1609, 1609], bocage: [900, 700], lanieres: [480, 600], terrasses: [300, 200], enclos: [2400, 1600]};
  for (const [id, pattern] of Object.entries(FA.patterns)) {
    assert.ok(pattern.label && pattern.reference.length > 30 && FA.boundaries[pattern.boundary], id);
    const [width, depth] = sizes[id], plan = F.islesTerrainParcelsV1(FA, id, width, depth, SEED);
    assert.ok(plan.fields.length >= 4, id + ' : ' + plan.fields.length + ' champs');
    let area = 0;
    for (const field of plan.fields) {
      assert.ok(field.x >= -TINY && field.z >= -TINY && field.x + field.width <= width + 1e-6 && field.z + field.depth <= depth + 1e-6, id + ' : champ dans le terrain');
      assert.ok(field.width > 0 && field.depth > 0 && pattern.crops[field.crop] && Math.abs(field.areaM2 - field.width * field.depth) < 1e-6);
      if (field.plant) assert.ok(nature.flora.plants[field.plant], field.plant);
      const short = Math.min(field.width, field.depth);
      assert.ok(short >= pattern.fieldMeters[0] * 0.6 && short <= pattern.fieldMeters[1] * 1.5, id + ' : petit côté ' + short);
      area += field.areaM2;
    }
    for (let i = 0; i < plan.fields.length; i++) for (let j = i + 1; j < plan.fields.length; j++) {
      const a = plan.fields[i], b = plan.fields[j];
      assert.ok(a.x + a.width <= b.x + 1e-6 || b.x + b.width <= a.x + 1e-6 || a.z + a.depth <= b.z + 1e-6 || b.z + b.depth <= a.z + 1e-6, id + ' : les champs ' + i + ' et ' + j + ' ne se chevauchent pas');
    }
    assert.ok(area > width * depth * 0.8 && area <= width * depth + 1e-6, id + ' : les champs couvrent le terrain');
    assert.ok(plan.lanes.length >= 4 && plan.lanes.every(lane => lane.width === pattern.laneWidth));
    assert.equal(plan.gates.length, plan.fields.length * FA.gateEvery, 'une barrière par champ');
    assert.ok(plan.boundaries.length > plan.fields.length * 0.8 * pattern.boundaryShare && plan.boundaries.every(edge => edge.kind === pattern.boundary), id + ' : ' + plan.boundaries.length + ' clôtures');
    assert.deepEqual(F.islesTerrainParcelsV1(FA, id, width, depth, SEED), plan, 'même graine, même plan');
    assert.ok(new Set(plan.fields.map(field => field.crop)).size >= 2, id + ' : plusieurs cultures');
    const field = plan.fields[0], inside = F.islesTerrainParcelAtV1(plan, field.x + field.width / 2, field.z + field.depth / 2);
    assert.ok(inside.kind === 'field' && inside.field.id === field.id, id + ' : le milieu d’un champ est un champ');
    assert.equal(F.islesTerrainParcelAtV1(plan, plan.lanes[1].x1, depth / 3).kind, 'lane');
    assert.equal(F.islesTerrainParcelAtV1(plan, -5, 5).kind, 'outside');
    const gate = plan.gates[plan.gates.length - 1], atGate = F.islesTerrainParcelAtV1(plan, gate.x, gate.z).kind;
    assert.ok(atGate === 'gate' || atGate === 'lane', id + ' : la barrière ouvre la clôture (' + atGate + ')');
  }
  const terraces = F.islesTerrainParcelsV1(FA, 'terrasses', 300, 200, SEED), strips = F.islesTerrainParcelsV1(FA, 'lanieres', 480, 600, SEED);
  assert.ok(terraces.fields.every(field => field.width > field.depth * 2), 'les terrasses sont des planches allongées');
  assert.ok(strips.fields.every(field => field.width > field.depth * 3), 'les lanières sont longues et étroites');
  const sections = F.islesTerrainParcelsV1(FA, 'sections', 1609, 1609, SEED);
  assert.equal(new Set(sections.lanes.map(lane => lane.x1.toFixed(2))).size, 5, 'chemins tous les quarts de mille');
  assert.ok(sections.fields.every(field => field.areaM2 <= 402.25 * 402.25 + 1), 'aucun champ plus grand qu’un quart de quart de section (16 ha)');
  const wall = strips.boundaries[0], mid = F.islesTerrainParcelAtV1(strips, (wall.x1 + wall.x2) / 2 + 7, (wall.z1 + wall.z2) / 2);
  assert.ok(['boundary', 'gate', 'lane'].includes(mid.kind), 'un muret borde le champ : ' + mid.kind);
});

test('le parcellaire d’une zone vient de sa trame réelle, sinon de son biome', () => {
  assert.equal(F.islesTerrainFarmPatternV1(FA, '2.7', 'forêt de pins'), 'sections');
  assert.equal(F.islesTerrainFarmPatternV1(FA, '7.1', 'lande'), 'lanieres');
  assert.equal(F.islesTerrainFarmPatternV1(FA, 'zone inconnue', 'méditerranéen'), 'terrasses');
  assert.equal(F.islesTerrainFarmPatternV1(FA, 'zone inconnue', 'biome inconnu'), FA.byBiome.default);
  const zones = new Set([...source.islands.flatMap(island => island.zones), ...source.chain.zones].map(zone => zone.id));
  for (const [zone, pattern] of Object.entries(FA.zones)) assert.ok(zones.has(zone) && FA.patterns[pattern], zone);
  for (const pattern of Object.values(FA.byBiome)) assert.ok(FA.patterns[pattern]);
  for (const [crop, plant] of Object.entries(FA.cropPlants)) assert.ok(nature.flora.plants[plant], crop);
});

/** The sea bed at a plan position, with the shore and the coast found from the plan. */
function bedAt(xKm, zKm, noise, roll) {
  const shore = F.islesTerrainShoreV1(lands, xKm * KM, zKm * KM), coast = F.islesTerrainCoastAtV1(nature.coasts, shore.land.id, shore.bearing);
  const range = F.islesTerrainTideBoundsV1(nature.tides, shore.land.id).rangeMeters;
  return {shore, cell: F.islesTerrainSeabedAtV1(S, {xKm, zKm, shoreMeters: Math.max(0, shore.meters), coast, rangeMeters: range, noise, roll}, source.scale)};
}
const hash = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

test('toute la mer de l’archipel a un fond : profondeur, zone, région et nature du sol', () => {
  const zones = new Set(), floors = new Set(), regions = new Set(); let sea = 0;
  for (let zKm = 0.05; zKm < source.sizeKm[1]; zKm += 0.1) for (let xKm = 0.05; xKm < source.sizeKm[0]; xKm += 0.1) {
    const {shore, cell} = bedAt(xKm, zKm, hash(xKm, zKm, 1), hash(xKm, zKm, 2));
    if (shore.meters <= 0) continue;
    sea++;
    assert.ok(Number.isFinite(cell.depth) && cell.depth >= S.minDepth - TINY && cell.depth <= cell.region.maxDepth + TINY, 'profondeur à ' + xKm + ',' + zKm + ' : ' + cell.depth);
    assert.ok(S.zones.some(zone => zone.id === cell.zone) && cell.zoneLabel && S.floors[cell.floor] && cell.floorLabel && cell.cover >= 0 && cell.cover <= 1);
    if (cell.floor === 'reef') assert.equal(cell.region.climate, 'tropical', 'le corail ne pousse qu’en eau chaude');
    if (cell.floor === 'kelp') assert.notEqual(cell.region.climate, 'tropical', 'les laminaires ne poussent qu’en eau fraîche');
    if (cell.floor === 'ooze') assert.ok(cell.depth >= 130);
    zones.add(cell.zone); floors.add(cell.floor); regions.add(cell.region.id);
  }
  assert.ok(sea > 5000, sea + ' points de mer sondés');
  for (const zone of S.zones) assert.ok(zones.has(zone.id), 'zone de profondeur rencontrée : ' + zone.id);
  for (const floor of Object.keys(S.floors)) assert.ok(floors.has(floor), 'sol rencontré : ' + floor);
  for (const region of [...S.regions, S.defaultRegion]) assert.ok(regions.has(region.id), 'région rencontrée : ' + region.id);
});

test('le fond descend en s’éloignant du rivage ; lagon peu profond, fosse profonde', () => {
  for (const coast of [undefined, ...Object.values(nature.coasts.types)]) {
    let previous = 0;
    for (let shoreMeters = 0; shoreMeters <= 6000; shoreMeters += 25) {
      const depth = F.islesTerrainSeabedDepthV1(S, {xKm: 2, zKm: 4.2, shoreMeters, coast});
      assert.ok(depth >= previous - TINY, 'le fond ne remonte pas vers le large');
      previous = depth;
    }
    assert.ok(Math.abs(previous - S.basinDepth) < 1 + S.minDepth, 'au large : le bassin, ' + previous + ' m');
  }
  const point = {xKm: 2, zKm: 4.2, shoreMeters: 200};
  assert.ok(F.islesTerrainSeabedDepthV1(S, {...point, coast: nature.coasts.types.falaise}) > 3 * F.islesTerrainSeabedDepthV1(S, {...point, coast: nature.coasts.types.vasiere}), 'profond au pied d’une falaise, à fleur d’eau sur une vasière');
  const lagoon = S.regions.find(region => region.id === 'lagon-des-shallows'), trench = S.regions.find(region => region.id === 'fosse-du-guetteur');
  assert.equal(F.islesTerrainSeaRegionV1(S, 6.4, 11.0).id, lagoon.id);
  assert.ok(F.islesTerrainSeabedDepthV1(S, {xKm: 6.4, zKm: 11.0, shoreMeters: 5000}) <= lagoon.maxDepth);
  assert.ok(F.islesTerrainSeabedDepthV1(S, {xKm: 11.6, zKm: 2, shoreMeters: 5000}) > 300 && F.islesTerrainSeaRegionV1(S, 11.6, 2).id === trench.id);
  assert.equal(F.islesTerrainSeaRegionV1(S, 2, 4.2).id, S.defaultRegion.id);
  assert.equal(F.islesTerrainSeaZoneV1(S, 1, 4).id, 'estran'); assert.equal(F.islesTerrainSeaZoneV1(S, 5, 4).id, 'petits-fonds');
  assert.equal(F.islesTerrainSeaZoneV1(S, 100).id, 'tombant'); assert.equal(F.islesTerrainSeaZoneV1(S, 9000).id, 'abysse');
});

test('les épaves reposent sur le fond, en mer, à la profondeur écrite', () => {
  const wrecks = F.islesTerrainWrecksV1(S, source.scale);
  assert.ok(wrecks.length >= 8); assert.equal(new Set(wrecks.map(wreck => wreck.id)).size, wrecks.length);
  const zones = new Set(source.chain.zones.map(zone => zone.id));
  for (const wreck of wrecks) {
    assert.ok(wreck.label && wreck.kind && wreck.lengthMeters > 0 && wreck.depth >= S.minDepth && Math.abs(wreck.x - wreck.at[0] * KM) < TINY, wreck.id);
    if (wreck.zone) assert.ok(zones.has(wreck.zone), wreck.id + ' : zone ' + wreck.zone);
    const {shore, cell} = bedAt(wreck.at[0], wreck.at[1], 0.5, 0.5);
    // The Meridian lies on the reef of its own islet: the plan draws that islet as a disc, the wreck is at its centre.
    if (!wreck.zone) assert.ok(shore.meters > 0, wreck.id + ' est en mer (' + shore.meters + ' m du rivage)');
    assert.equal(cell.wreck?.id, wreck.id);
    assert.ok(Math.abs(cell.depth - wreck.depth) < 1e-6, wreck.id + ' : fond à ' + cell.depth + ' m pour une épave à ' + wreck.depth + ' m');
    assert.ok(wreck.depth <= F.islesTerrainSeaRegionV1(S, wreck.at[0], wreck.at[1]).maxDepth, wreck.id + ' tient dans sa région');
    const away = bedAt(wreck.at[0] + wreck.lengthMeters * 3 / KM, wreck.at[1], 0.5, 0.5);
    assert.equal(away.cell.wreck, null);
  }
});

test('en plongée la lumière baisse, la pression monte, la vase trouble l’eau', () => {
  let previous = F.islesTerrainDiveV1(S, 0, 'tropical');
  assert.equal(previous.light, 1); assert.equal(previous.pressureBar, 1); assert.equal(previous.visibilityMeters, S.dive.clarity.tropical); assert.ok(!previous.cold);
  for (let depth = 5; depth <= 400; depth += 5) {
    const dive = F.islesTerrainDiveV1(S, depth, 'tropical');
    assert.ok(dive.light <= previous.light && dive.light >= S.dive.minLight && dive.visibilityMeters <= previous.visibilityMeters && dive.visibilityMeters > 0);
    assert.ok(Math.abs(dive.pressureBar - (1 + depth / 10)) < 1e-9 && dive.thermalContrast >= previous.thermalContrast);
    assert.equal(dive.cold, depth >= S.dive.coldBelowMeters);
    previous = dive;
  }
  assert.ok(F.islesTerrainDiveV1(S, 5, 'tropical', 'mud').visibilityMeters < F.islesTerrainDiveV1(S, 5, 'tempéré').visibilityMeters, 'la vase trouble l’eau');
  assert.ok(F.islesTerrainDiveV1(S, 5, 'tropical').visibilityMeters > F.islesTerrainDiveV1(S, 5, 'tempéré').visibilityMeters, 'eau claire sous les tropiques');
  assert.equal(F.islesTerrainDiveV1(S, 5, 'tropical', 'sand', 0).light, 0, 'pas de lumière la nuit');
  assert.equal(F.islesTerrainDiveV1(S, -3, 'climat inconnu').pressureBar, 1);
});
