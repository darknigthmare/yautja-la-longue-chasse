import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldLifeV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile(`app/game/data/${name}.json`, 'utf8'));
const source = await json('islesArchipelagoV1'), living = await json('islesLivingWorldV1'), life = await json('islesBibleWorldLifeV1');
const bible = await json('islesBibleWorldV1'), nihon = await json('islesBibleWorldNihonV1');

const species = new Set([...Object.keys(living.species), ...Object.keys(life.newSpecies)]);
const islandOf = new Map([...source.islands.flatMap(island => island.zones.map(zone => [zone.id, island.id])), ...source.chain.zones.map(zone => [zone.id, source.chain.id]),
  ...source.islets.flatMap(islet => (islet.zones ?? []).map(zone => [zone.id, islet.id])), ...Object.entries({...bible.zones, ...nihon.zones}).map(([id, zone]) => [id, zone.island])]);
const lists = Object.fromEntries(Object.entries(living.islands).map(([id, island]) => [id, island.fauna]));
lists.nihon = nihon.living.island.fauna;
const decided = F.islesBibleFaunaListsV1(life, lists);
/** Small islets take their fauna from the nearest coast: no island list of their own. */
const FREE = new Set(['navigator', 'breakwater', 'gull-rock', 'cinder-rocks', 'little-ember', 'ironhook', 'blackrock']);

test('fauna decisions: each one says what and why, and changes the lists without touching the data', () => {
  assert.ok(life.decisions.length >= 15);
  assert.equal(new Set(life.decisions.map(item => item.id)).size, life.decisions.length);
  for (const item of life.decisions) {
    assert.ok(item.subject.length > 5 && item.decision.length > 20 && item.real.length > 20, item.id);
    for (const list of [...Object.values(item.add ?? {}), ...Object.values(item.remove ?? {})]) for (const id of list) assert.ok(species.has(id), item.id + ' : ' + id);
    for (const id of [...Object.values(item.apex ?? {}), ...Object.keys(item.class ?? {})]) assert.ok(species.has(id), item.id + ' : ' + id);
    for (const [island, table] of Object.entries(item.only ?? {})) for (const [id, zones] of Object.entries(table)) {
      assert.ok(decided[island].includes(id), `${item.id} : ${id} sur ${island}`);
      for (const zone of zones) assert.equal(islandOf.get(zone), island, item.id + ' : ' + zone);
    }
  }
  assert.ok(living.islands.saltmarsh.fauna.includes('anaconda') && !decided.saltmarsh.includes('anaconda') && decided.saltmarsh.includes('python'));
  assert.ok(!decided.shallows.includes('crocodile') && decided.shallows.includes('crocodile-marin'));
  assert.ok(decided['halcyon-cay'].includes('fauve-du-zoo'));
  const apex = F.islesBibleApexV1(life);
  assert.deepEqual([apex.redmesa, apex.tallgrass, apex.shallows, apex.solana, apex.nihon], ['puma', 'lion', 'crocodile-marin', 'sanglier', 'ours-a-collier']);
  for (const [island, id] of Object.entries(apex)) assert.ok(decided[island].includes(id), island + ' : ' + id);
  assert.equal(apex.highland, undefined);
  assert.equal(F.islesBibleSpeciesClassV1(life, 'rhinoceros', living.species.rhinoceros.class), 'gros gibier');
  assert.equal(F.islesBibleSpeciesClassV1(life, 'lion', living.species.lion.class), living.species.lion.class);
  assert.deepEqual(F.islesBibleFaunaGroupV1(life, 'solana', 'loup', living.species.loup.group), [1, 1]);
  assert.deepEqual(F.islesBibleFaunaGroupV1(life, 'hollowpine', 'loup', living.species.loup.group), living.species.loup.group);
});

test('fauna by zone: every zone has its list, taken from its island; every species of an island lives somewhere', () => {
  for (const [zone, island] of islandOf) {
    const list = life.faunaByZone[zone];
    assert.ok(Array.isArray(list), zone + ' : une liste');
    for (const id of list) {
      assert.ok(species.has(id), zone + ' : ' + id);
      if (!FREE.has(island)) assert.ok(decided[island].includes(id), `${zone} : ${id} n’est pas sur ${island}`);
      assert.ok(F.islesBibleFaunaAllowedV1(life, island, zone, id), `${zone} : ${id} permis`);
    }
  }
  for (const [island, list] of Object.entries(decided)) for (const id of list)
    assert.ok([...islandOf].some(([zone, of]) => of === island && life.faunaByZone[zone].includes(id)), `${island} : ${id} dans une zone`);
  assert.equal(F.islesBibleFaunaAllowedV1(life, 'calder', '4.3', 'puma'), false);
  assert.equal(F.islesBibleFaunaAllowedV1(life, 'calder', '4.9', 'puma'), true);
  assert.equal(F.islesBibleFaunaAllowedV1(life, 'solana', '11.2', 'loup'), false);
  assert.equal(F.islesBibleFaunaAllowedV1(life, 'calder', 'zone-sans-liste', 'pigeon'), true);
  // No animal below ground or in the cities' cores beyond the small ones.
  for (const zone of ['4.1', '4.3', '4.10']) for (const id of life.faunaByZone[zone]) assert.ok(['pigeon', 'rat'].includes(id), zone + ' : ' + id);
});

test('new species of Nihon: complete sheets on a known base', () => {
  for (const [id, sheet] of Object.entries(life.newSpecies)) {
    assert.ok(!living.species[id], id + ' est nouvelle');
    assert.ok(living.species[sheet.base], id + ' : base ' + sheet.base);
    assert.ok(sheet.label && sheet.health > 0 && sheet.speed > 0 && sheet.group[0] >= 1 && sheet.group[1] >= sheet.group[0] && sheet.honor >= 0);
    assert.ok(nihon.living.island.fauna.includes(id));
    assert.ok(sheet.model !== 'form' || F.islesBibleAnimalFormV1(life, id), id + ' : une forme');
  }
  assert.equal(Object.values(life.newSpecies).filter(sheet => sheet.class === 'apex').length, 1);
});

test('every species that borrows a model has a body of its own, of a believable size', () => {
  const borrowed = Object.entries(living.speciesModels.models).filter(([id, model]) => id !== model).map(([id]) => id);
  assert.ok(borrowed.length >= 30);
  for (const id of borrowed) {
    const form = F.islesBibleAnimalFormV1(life, id);
    assert.ok(form, id + ' : une forme dédiée');
    assert.ok(life.gaits[form.gait] && life.archetypes[form.archetype], id);
    assert.ok(form.length > 0.5 && form.length < 9 && form.height > 0.1 && form.height < 4, `${id} : ${form.length} × ${form.height}`);
    assert.equal(new Set(form.parts.map(part => part.id)).size, form.parts.length, id + ' : volumes nommés');
    for (const part of form.parts) {
      assert.ok(part.size.every(n => n > 0) && /^#[0-9a-f]{6}$/.test(part.color), id + ' ' + part.id);
      assert.ok(part.at[1] - part.size[1] / 2 > -0.75, `${id} ${part.id} : au-dessus du sol`);
    }
    assert.ok(form.parts.length >= 4, id + ' : ' + form.parts.length + ' volumes');
  }
  const legs = id => F.islesBibleAnimalFormV1(life, id).parts.filter(part => typeof part.joint === 'number').length;
  assert.deepEqual([legs('puma'), legs('python'), legs('morse'), legs('grue'), legs('dauphin')], [4, 0, 2, 2, 2]);
  // What makes each one itself: antlers on the moose, tusks on the walrus, a horn on the rhinoceros, stripes on the zebra.
  const has = (id, part) => F.islesBibleAnimalFormV1(life, id).parts.some(item => item.id.startsWith(part));
  assert.ok(has('elan', 'palmate-antlers') && has('morse', 'tusk') && has('rhinoceros', 'nose-horn') && has('zebre', 'pattern-stripes') && has('dauphin', 'dorsal-fin'));
  const size = id => F.islesBibleAnimalFormV1(life, id);
  assert.ok(size('rhinoceros').length > size('puma').length && size('elan').length > size('cerf-des-landes').length && size('crocodile-marin').length > size('alligator').length);
  assert.equal(F.islesBibleAnimalFormV1(life, 'lion'), null, 'une espèce qui a son modèle le garde');
  assert.equal(F.islesBibleAnimalFormV1(life, 'note'), null);
});

test('animation: a walk cycle, a faster run, breathing at rest, a body that lies when dead; deterministic', () => {
  const puma = F.islesBibleAnimalFormV1(life, 'puma'), python = F.islesBibleAnimalFormV1(life, 'python');
  const pose = (form, speed, time, state, id) => F.islesBibleAnimalPoseV1(life, form, {speed, time, state, id});
  assert.deepEqual(pose(puma, 3, 1.37, 'move', 'a'), pose(puma, 3, 1.37, 'move', 'a'));
  assert.notDeepEqual(pose(puma, 3, 1.37, 'move', 'a'), pose(puma, 3, 1.37, 'move', 'b'), 'deux animaux ne marchent pas au pas');
  let walk = 0, run = 0, opposite = 0;
  for (let t = 0; t < 2; t += 0.01) {
    const a = pose(puma, 2, t, 'move'), b = pose(puma, 11, t, 'move');
    walk = Math.max(walk, Math.abs(a.legs[0])); run = Math.max(run, Math.abs(b.legs[0]));
    if (Math.abs(a.legs[0] + a.legs[1]) < 1e-6) opposite++;
    assert.ok(a.bob >= 0 && a.roll === 0 && a.legs.length === 4);
  }
  assert.ok(walk > 15 && run > walk * 1.5, `${walk} → ${run}`);
  assert.equal(opposite, 200, 'les deux pattes avant sont en opposition');
  const still = pose(puma, 0, 0.7, 'idle');
  assert.deepEqual(still.legs, [0, 0, 0, 0]);
  assert.ok(still.bob >= 0 && still.bob <= life.gaits.stalk.breath);
  assert.equal(pose(puma, 5, 1, 'dead').roll, 90);
  assert.equal(pose(puma, 5, 1, 'attack').head, -12);
  const wave = pose(python, 1.5, 0.4, 'move');
  assert.ok(wave.legs.every(angle => angle === 0) && wave.spine.some(offset => Math.abs(offset) > 0.05), 'un serpent ondule');
});

test('flora: the four missing forms and more, each island draws its own trees', () => {
  const forms = life.flora.forms;
  for (const id of ['mangrove', 'cypress', 'olive', 'acacia']) assert.ok(forms[id], id);
  assert.ok(Object.keys(forms).length >= 14);
  for (const [id, form] of Object.entries(forms)) {
    assert.ok(['tree', 'pine', 'palm'].includes(form.tile) && form.height[1] >= form.height[0] && form.trunk[0] > 0 && form.trunk[2] >= 1, id);
    assert.ok(['dome', 'cone', 'umbrella', 'tuft', 'sphere', 'layered', 'column'].includes(form.crown.shape) && form.crown.colors.length >= 1, id);
    assert.ok(['none', 'stilt', 'knees', 'buttress'].includes(form.roots.kind) && form.cover.length > 3, id);
  }
  assert.deepEqual([forms.mangrove.roots.kind, forms.cypress.roots.kind, forms.acacia.crown.shape, forms.mangrove.ground], ['stilt', 'knees', 'umbrella', 'ford']);
  // Heights agree with the flora table of the living data where the entry exists.
  for (const id of ['mangrove', 'cypress', 'acacia', 'jungle-giant']) assert.ok(forms[id].height[0] >= living.flora[id].height[0] && forms[id].height[1] <= living.flora[id].height[1], id);
  for (const [island, table] of Object.entries(life.flora.islands)) for (const [tile, list] of Object.entries(table)) for (const [id, weight] of list) {
    assert.ok(forms[id] && weight > 0 && forms[id].tile === tile, `${island} ${tile} ${id}`);
  }
  const pick = (island, tile, value, forced) => F.islesBibleFloraPickV1(life, island, tile, value, forced);
  assert.equal(pick('shallows', 'tree', 0.4).id, 'mangrove');
  assert.equal(pick('saltmarsh', 'tree', 0.1).id, 'cypress');
  assert.equal(pick('solana', 'tree', 0.2).id, 'olive');
  assert.equal(pick('tallgrass', 'tree', 0.5).id, 'acacia');
  assert.equal(pick('tallgrass', 'tree', 0.95).id, 'baobab');
  assert.equal(pick('hollowpine', 'pine', 0.5).id, 'pine');
  assert.equal(pick('hollowpine', 'tree', 0.5, 'bamboo').id, 'bamboo');
  assert.equal(pick('hollowpine', 'cactus', 0.5), null);
  for (const value of [0, 0.33, 0.999, 1]) { const tree = pick('nihon', 'tree', value); assert.ok(tree.height >= tree.form.height[0] && tree.height <= tree.form.height[1]); }
  assert.deepEqual(pick('verdant', 'tree', 0.77), pick('verdant', 'tree', 0.77));
  // Every form a place of the Bible world asks for exists.
  for (const zone of Object.values({...bible.zones, ...nihon.zones})) for (const place of zone.places) if (place.flora) assert.ok(forms[place.flora], place.id + ' : ' + place.flora);
});

test('step B: the living data with the Bible life applied keeps the source intact and knows the new species', () => {
  const before = JSON.stringify(living);
  const nihonLiving = {...living, islands: {...living.islands, nihon: nihon.living.island}};
  const out = F.islesBibleLivingWithLifeV1(nihonLiving, life);
  assert.equal(JSON.stringify(living), before);
  for (const [id, island] of Object.entries(out.islands)) assert.deepEqual(island.fauna, decided[id] ?? F.islesBibleFaunaListsV1(life, {[id]: nihonLiving.islands[id].fauna})[id], id);
  for (const id of nihon.living.island.fauna) assert.ok(out.species[id]?.label, id);
  for (const id of Object.keys(life.newSpecies)) assert.ok(out.speciesModels.models[id], id);
  assert.equal(out.speciesModels.models.macaque, living.speciesModels.models[life.newSpecies.macaque.base] ?? life.newSpecies.macaque.base);
});
