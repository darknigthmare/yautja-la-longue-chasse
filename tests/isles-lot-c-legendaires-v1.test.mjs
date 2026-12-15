/** Story ISLES-LOT-C — the Isles: a signature prey and a legendary on every island (LD7); every legendary with its own conduct,
 * stronger numbers and a memory of the hunter saved in the profile of the Isles (IA5). islesLegendaryMindV1 on the real fauna
 * (islesFaunaV1) and the real archipelago. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLegendaryMindV1";
export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesSaveV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const G = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const mind = await json('app/game/data/islesLegendaryMindV1.json');
const living = await json('app/game/data/islesLivingWorldV1.json');
const legendRules = await json('app/game/data/islesLegendaryV1.json');
const source = await json('app/game/data/islesArchipelagoV1.json');
const zones = new Set();
(function collect(node) {
  if (Array.isArray(node)) node.forEach(collect);
  else if (node && typeof node === 'object') { if (Array.isArray(node.zones)) for (const zone of node.zones) if (zone?.id) zones.add(zone.id); Object.values(node).forEach(collect); }
})(source);
const legendOf = id => living.legendaries.find(item => item.id === id) ?? legendRules.legendaries.find(item => item.id === id);
const STEP = 0.1;

/** A bare legendary animal for the director (no map needed): fields as islesFaunaSpawnLegendaryV1 sets them. */
function beast(id, extra = {}) {
  const legend = legendOf(id), species = living.species[legend.species ?? 'lion'];
  const health = Math.round(species.health * legend.health);
  return {id: 'leg:' + id, group: 'leg:' + id, species: legend.species, label: legend.name, honor: 1, damage: Math.round(species.damage * legend.damage),
    speed: species.speed, temper: species.temper === 'pack' ? 'hunter' : species.temper, active: species.active, swims: false, waterOnly: false, flies: false,
    x: 0, y: 0, z: 0, yaw: 0, homeX: 0, homeZ: 0, goalX: 0, goalZ: 0, health, maxHealth: health, state: 'idle', airborne: false, altitude: 0,
    hurt: false, struck: false, dead: false, timer: 0, alarm: 0, attackTimer: 0, turn: 1, prey: null, migrate: 0, legendary: id, ...extra};
}
const fauna = animals => ({seed: 1, rng: 1, minutes: 0, lastClock: null, scanTimer: 1e9, scanCell: '', cells: {}, killed: {}, animals});

/** The same scripted encounter for every legendary: the hunter walks in from 80 m to 5 m, strikes it (a quarter of its health)
 * at 6 s, stays near, strikes again at 12 s. The trace is the (phase, temper, speed, damage) of every step. */
function encounter(id, memory = null) {
  let state = {}, f = fauna([beast(id)]), trace = [], notes = [];
  for (let i = 0; i < 200; i++) {
    const t = i * STEP, hunter = {x: Math.max(5, 80 - t * 15), z: 0};
    if (i === 60 || i === 120) f = {...f, animals: f.animals.map(a => ({...a, health: a.health - a.maxHealth * 0.25}))};
    const out = G.stepIslesLegendaryMindV1({fauna: f, hunter, memory, state, day: 3, zoneOf: () => 'z', dt: STEP});
    state = out.state; f = out.fauna; memory = out.memory; notes.push(...out.notes);
    const a = f.animals[0], plan = out.plans[id];
    trace.push([plan.phase, a.temper, +a.speed.toFixed(2), a.damage].join('/'));
  }
  return {trace, memory, notes, state};
}

test('LD7 : chaque île de la faune a une proie signature qui y vit et un légendaire qui y vit', () => {
  const islands = Object.keys(living.islands);
  assert.deepEqual(Object.keys(mind.islands).sort(), [...islands].sort(), 'les quinze îles de la faune');
  const legendaries = new Set();
  for (const island of islands) {
    const hunt = G.islesIslandHuntV1(mind, island);
    assert.ok(hunt, island);
    assert.ok(living.islands[island].fauna.includes(hunt.signature.species), island + ' : la proie signature y vit');
    assert.ok(hunt.signature.weight > 1 && hunt.signature.honor >= 1, island + ' : la proie signature pèse plus');
    assert.notEqual(hunt.signature.species, 'tortue', 'jamais une espèce protégée');
    const legend = legendOf(hunt.legendary);
    assert.ok(legend, island + ' : légendaire connu ' + hunt.legendary);
    assert.equal(legend.island, island, hunt.legendary);
    // The legendaries of islesLegendaryV1.json may be of a species brought there (Cendre, a lion of Grayhaven); the living world's live on it.
    if (legend.species) assert.ok(living.species[legend.species] && (living.legendaries.every(item => item.id !== legend.id) || living.islands[island].fauna.includes(legend.species)), hunt.legendary + ' : espèce connue');
    assert.ok(!legendaries.has(hunt.legendary)); legendaries.add(hunt.legendary);
    assert.ok(mind.minds[hunt.legendary], hunt.legendary + ' : a une conduite');
  }
  assert.equal(G.islesIslandHuntV1(mind, 'nowhere'), null);
});

test('IA5 statistiques : chaque légendaire est plus fort que son espèce, et digne d’honneur', () => {
  for (const {legendary} of Object.values(mind.islands)) {
    const legend = legendOf(legendary);
    assert.ok(legend.health > 1 && legend.damage > 1 && legend.honor > 1, legendary);
    if (legend.species) assert.ok((living.species[legend.species].honor || legend.honorBase || 0) > 0, legendary + ' : rapporte de l’honneur');
  }
  // A harmless species made legendary takes its honour from `honorBase` (the spawner of the fauna).
  const archipelago = G.createArchipelagoWorldV1(source, 900, living);
  const stag = legendOf('seize-cors'), site = archipelago.sites.find(item => item.id === stag.zone);
  const state = G.islesFaunaSpawnLegendaryV1(G.createIslesFaunaV1(5), living, archipelago, stag, site);
  const placed = state.animals.find(a => a.id === 'leg:seize-cors');
  assert.ok(placed, 'le Seize-Cors trouve sa lande');
  assert.equal(placed.honor, Math.round(stag.honorBase * stag.honor));
  assert.equal(placed.maxHealth, Math.round(living.species['cerf-des-landes'].health * stag.health));
});

test('les zones des conduites existent, et chaque légendaire animal se pose sur son île', () => {
  const archipelago = G.createArchipelagoWorldV1(source, 900, living);
  for (const [id, spec] of Object.entries(mind.minds)) {
    for (const zone of spec.zones) assert.ok(zones.has(zone), id + ' : zone ' + zone);
    assert.ok(spec.phases[spec.start] && spec.phases[spec.trapGo], id + ' : phases de départ et de piège');
    for (const phase of Object.values(spec.phases)) for (const exit of phase.to) assert.ok(spec.phases[exit.go], id + ' → ' + exit.go);
  }
  const animals = [...living.legendaries.filter(item => mind.minds[item.id]), ...G.islesLegendaryIslandFaunaV1(legendRules, mind)];
  assert.deepEqual(G.islesLegendaryIslandFaunaV1(legendRules, mind).map(item => [item.id, item.zone]),
    [['roi-de-verdant', '9.8'], ['faucheuse-des-passes', '10.2'], ['cendre', '1N.4']]);
  for (const legend of animals) {
    const site = archipelago.sites.find(item => item.id === legend.zone);
    assert.ok(site, legend.id + ' : site ' + legend.zone);
    const state = G.islesFaunaSpawnLegendaryV1(G.createIslesFaunaV1(5), living, archipelago, legend, site);
    const placed = state.animals.find(a => a.legendary === legend.id);
    assert.ok(placed, legend.id + ' : posé');
    assert.equal(archipelago.placeAt(placed.x, placed.z)?.islandId ?? legend.island, legend.island, legend.id + ' : sur son île');
  }
});

test('IA5 comportement unique : la même rencontre donne une conduite différente pour chaque légendaire', () => {
  const traces = {};
  for (const id of Object.keys(mind.minds)) {
    const {trace} = encounter(id);
    traces[id] = trace.map(step => step.split('/').slice(1).join('/')).join(' ');
    assert.ok(new Set(trace.map(step => step.split('/')[0])).size >= 2, id + ' : change de phase pendant la rencontre');
  }
  const ids = Object.keys(traces);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) assert.notEqual(traces[ids[i]], traces[ids[j]], ids[i] + ' et ' + ids[j]);
  // Three readable signatures: the jaguar waits motionless then leaps; the stag runs from far; the boar charges at contact.
  const first = id => encounter(id).trace.slice(0, 60).map(s => s.split('/')[1]);
  assert.equal(first('roi-de-verdant')[0], 'ambush');
  assert.ok(first('roi-de-verdant').includes('hunter'), 'le Roi bondit quand on approche');
  assert.ok(first('seize-cors').every(t => t === 'flee'), 'le Seize-Cors fuit de loin, avant tout coup');
  assert.equal(first('solitaire-des-garrigues')[0], 'charge-when-hurt');
});

test('IA5 mémoire : rencontres, blessures et fuites comptées une fois par apparition', () => {
  const {memory, notes} = encounter('roi-de-verdant');
  assert.deepEqual(memory['roi-de-verdant'], {met: 1, wounded: 1, escaped: 0, zone: 'z', day: 3});
  assert.ok(notes.some(line => line.includes('ne l’oubliera pas')));
  // The hunter walks away: an escape; gone from the fauna after that, nothing more.
  let state = encounter('roi-de-verdant').state, f = fauna([beast('roi-de-verdant')]);
  let out = G.stepIslesLegendaryMindV1({fauna: f, hunter: {x: 400, z: 0}, memory, state, day: 3, dt: STEP});
  assert.equal(out.memory['roi-de-verdant'].escaped, 1); assert.equal(out.changed, true);
  out = G.stepIslesLegendaryMindV1({fauna: fauna([]), hunter: {x: 400, z: 0}, memory: out.memory, state: out.state, day: 3, dt: STEP});
  assert.equal(out.memory['roi-de-verdant'].escaped, 1);
  // Gone alive right after an encounter (despawned): an escape too.
  const met = G.stepIslesLegendaryMindV1({fauna: fauna([beast('cendre')]), hunter: {x: 10, z: 0}, memory: null, state: {}, day: 1, dt: STEP});
  const gone = G.stepIslesLegendaryMindV1({fauna: fauna([]), hunter: {x: 10, z: 0}, memory: met.memory, state: met.state, day: 1, dt: STEP});
  assert.deepEqual([gone.memory.cendre.met, gone.memory.cendre.escaped], [1, 1]);
  // Killed: no escape is counted.
  const dead = G.stepIslesLegendaryMindV1({fauna: fauna([beast('cendre', {dead: true, health: 0, state: 'dead'})]), hunter: {x: 10, z: 0}, memory: met.memory, state: met.state, day: 1, dt: STEP});
  assert.equal(dead.memory.cendre.escaped, 0);
});

test('IA5 mémoire qui change le comportement : il fuit plus tôt, réagit de plus loin, tend un piège, change de territoire', () => {
  const veteran = {'roi-de-verdant': {met: 3, wounded: 2, escaped: 2, zone: '9.8', day: 9}};
  const fresh = encounter('roi-de-verdant'), known = encounter('roi-de-verdant', veteran);
  assert.notDeepEqual(fresh.trace, known.trace, 'la même rencontre ne se joue plus pareil');
  // Breaks off sooner: after the second blow (half its health left) the veteran flees, the newcomer fights on.
  const after = trace => trace[130].split('/')[0];
  assert.notEqual(after(fresh.trace), 'rompt');
  assert.equal(after(known.trace), 'rompt');
  const lesson = G.islesLegendaryLessonV1(mind.minds['roi-de-verdant'].memory, veteran['roi-de-verdant']);
  assert.ok(lesson.fleeAt >= 0.25 && lesson.reach > 1 && lesson.trap);
  // The trap: on its first step near the hunter the veteran walks to wait on his line of approach.
  const set = G.stepIslesLegendaryMindV1({fauna: fauna([beast('roi-de-verdant')]), hunter: {x: 50, z: 0}, memory: veteran, state: {}, day: 10, dt: STEP});
  const entry = set.state['roi-de-verdant'];
  assert.ok(entry.trap && entry.trap.x > 0 && Math.abs(entry.trap.z) < 1e-9, 'piège sur la ligne d’approche');
  assert.equal(set.plans['roi-de-verdant'].phase, G.ISLES_LEGENDARY_TRAP_PHASE_V1);
  assert.ok(set.notes.some(line => line.includes('t’attend')));
  assert.deepEqual([set.fauna.animals[0].homeX, set.fauna.animals[0].homeZ], [entry.trap.x, entry.trap.z], 'il rejoint son affût');
  const sprung = G.stepIslesLegendaryMindV1({fauna: set.fauna, hunter: {x: entry.trap.x + 2, z: 0}, memory: set.memory, state: set.state, day: 10, dt: STEP});
  assert.equal(sprung.plans['roi-de-verdant'].phase, mind.minds['roi-de-verdant'].trapGo);
  assert.ok(sprung.notes.some(line => line.includes('jaillit')));
  // A newcomer sets no trap.
  const plain = G.stepIslesLegendaryMindV1({fauna: fauna([beast('roi-de-verdant')]), hunter: {x: 50, z: 0}, memory: null, state: {}, day: 10, dt: STEP});
  assert.equal(plain.state['roi-de-verdant'].trap, null);
  // Never a trap for a legendary whose conduct has none, however well it knows the hunter.
  const stag = G.stepIslesLegendaryMindV1({fauna: fauna([beast('seize-cors')]), hunter: {x: 50, z: 0}, memory: {'seize-cors': {met: 9, wounded: 9, escaped: 0, zone: '', day: 1}}, state: {}, day: 10, dt: STEP});
  assert.equal(stag.state['seize-cors'].trap, null);
  // Reacts from further: the veteran Roi leaps from further away than the newcomer.
  const leapAt = memory => { let state = {}, f = fauna([beast('roi-de-verdant')]);
    for (let d = 40; d > 0; d -= 0.5) { const out = G.stepIslesLegendaryMindV1({fauna: f, hunter: {x: 0, z: d}, memory, state, day: 1, dt: STEP});
      state = out.state; f = out.fauna; if (out.plans['roi-de-verdant'].phase === 'bond') return d; } return 0; };
  assert.ok(leapAt({'roi-de-verdant': {met: 3, wounded: 0, escaped: 0, zone: '', day: 1}}) > leapAt(null) + 3);
  // New territory after escaping, cycling through its other zones.
  assert.deepEqual(G.islesLegendaryZoneV1(mind, 'roi-de-verdant', null, ''), {zone: '9.8', moved: false});
  assert.deepEqual(G.islesLegendaryZoneV1(mind, 'roi-de-verdant', {'roi-de-verdant': {met: 1, wounded: 0, escaped: 1, zone: '', day: 1}}, ''), {zone: '9.3', moved: true});
  assert.deepEqual(G.islesLegendaryZoneV1(mind, 'roi-de-verdant', veteran, ''), {zone: '9.2', moved: true});
  assert.deepEqual(G.islesLegendaryZoneV1(mind, 'hales-pride', {'hales-pride': {met: 1, wounded: 0, escaped: 1, zone: '', day: 1}}, '14.1'), {zone: '14.1', moved: false}, 'Hale’s Pride tient deux fuites');
  assert.match(G.islesLegendaryRelocatedNoteV1(mind, 'Roi-de-Verdant', {zone: '9.3', moved: true}, 'Le fleuve'), /Le fleuve/);
});

test('la conduite passe par l’IA de la faune : sur l’archipélago réel, le Solitaire charge puis, vétéran, rompt au premier coup', () => {
  const archipelago = G.createArchipelagoWorldV1(source, 900, living);
  const boar = legendOf('solitaire-des-garrigues'), site = archipelago.sites.find(item => item.id === boar.zone);
  const rules = G.islesSignatureFaunaRulesV1(living, mind);
  const run = memory => {
    let f = G.islesFaunaSpawnLegendaryV1(G.createIslesFaunaV1(9), rules, archipelago, boar, site);
    const start = f.animals[0];
    f = {...f, scanTimer: 1e9, scanCell: Math.floor((start.x + 6) / 128) + ':' + Math.floor(start.z / 128)};
    let state = {}, closest = Infinity, fled = false;
    const hunter = {x: start.x + 6, y: start.y, z: start.z, cloaked: false, moving: false};
    for (let i = 0; i < 60; i++) {
      if (i === 5) f = G.damageIslesFaunaV1(f, start.id, start.maxHealth * 0.55).state;
      const stepped = G.stepIslesFaunaV1(f, rules, archipelago, hunter, {hour: 7, day: 0}, living.weatherTypes.clair, STEP);
      const out = G.stepIslesLegendaryMindV1({fauna: stepped.state, hunter, memory, state, day: 0, dt: STEP});
      f = out.fauna; state = out.state; memory = out.memory;
      const a = f.animals[0]; closest = Math.min(closest, Math.hypot(a.x - hunter.x, a.z - hunter.z));
      if (a.state === 'flee') fled = true;
    }
    const a = f.animals[0];
    return {closest, fled, far: Math.hypot(a.x - hunter.x, a.z - hunter.z), phase: state['solitaire-des-garrigues'].phase};
  };
  const fresh = run(null), veteran = run({'solitaire-des-garrigues': {met: 4, wounded: 3, escaped: 0, zone: '11.3', day: 1}});
  assert.ok(fresh.closest < 3, 'le nouveau venu vient au contact : ' + fresh.closest.toFixed(1));
  assert.equal(veteran.phase, 'rompt');
  assert.ok(veteran.fled && veteran.far > fresh.far + 3, 'le vétéran rompt et s’éloigne : ' + veteran.far.toFixed(1) + ' contre ' + fresh.far.toFixed(1));
});

test('proie signature : plus fréquente dans le tirage de son île, honneur majoré sur son île seulement', () => {
  const archipelago = G.createArchipelagoWorldV1(source, 900, living);
  const plain = living, boosted = G.islesSignatureFaunaRulesV1(living, mind);
  assert.equal(plain.signatureV1, undefined, 'les règles passées ne changent pas');
  const centre = archipelago.sites.find(item => item.id === '14.1'), ccx = Math.floor(centre.x / 128), ccz = Math.floor(centre.z / 128);
  const count = (rules, island, species) => { let n = 0, all = 0;
    for (let cx = ccx - 12; cx <= ccx + 12; cx++) for (let cz = ccz - 12; cz <= ccz + 12; cz++) for (const group of G.islesFaunaCellV1(rules, archipelago, cx, cz, 7, {hour: 12})) {
      if (group.islandId !== island) continue; all++; if (group.species === species) n++; }
    return all ? n / all : 0; };
  const before = count(plain, 'tallgrass', 'buffle'), after = count(boosted, 'tallgrass', 'buffle');
  assert.ok(after > before * 1.3, 'buffle à Tallgrass : ' + before.toFixed(3) + ' → ' + after.toFixed(3));
  assert.equal(G.islesSignatureHonorV1(mind, 'tallgrass', 'buffle'), 1.5);
  assert.equal(G.islesSignatureHonorV1(mind, 'hollowpine', 'buffle'), 1);
  assert.equal(G.islesSignatureHonorV1(mind, null, 'buffle'), 1);
  assert.equal(0 * G.islesSignatureHonorV1(mind, 'highland', 'cerf-des-landes'), 0, 'une proie sans défense ne rapporte toujours rien');
});

test('sauvegarde : la mémoire fait l’aller-retour du profil des Îles ; un ancien profil sans le champ reste valide', () => {
  const store = new Map(), storage = {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value)};
  const profile = {...G.defaultIslesProfileV1(), legendaryMemoryV1: {'roi-de-verdant': {met: 3, wounded: 1, escaped: 2, zone: '9.3', day: 12}}};
  assert.equal(G.saveIslesProfileV1(storage, profile), true);
  assert.ok(store.has(G.ISLES_PROFILE_KEY_V1) && G.ISLES_PROFILE_KEY_V1 === 'yautja.isles.profile.v1');
  const loaded = G.loadIslesProfileV1(storage).profile;
  assert.deepEqual(loaded.legendaryMemoryV1, profile.legendaryMemoryV1);
  // An older profile (written before lot C): no field, nothing invented, everything else kept.
  const old = {version: 1, honor: 120, legendariesTaken: ['hales-pride'], trophies: [], missions: {}, contracts: {day: 2, accepted: [], done: [], progress: {}}};
  store.set(G.ISLES_PROFILE_KEY_V1, JSON.stringify(old));
  const older = G.loadIslesProfileV1(storage);
  assert.equal(older.warning, null);
  assert.equal(older.profile.legendaryMemoryV1, undefined);
  assert.equal('legendaryMemoryV1' in older.profile, false);
  assert.deepEqual([older.profile.honor, older.profile.legendariesTaken], [120, ['hales-pride']]);
  // Damaged values are cleaned, not trusted.
  assert.deepEqual(G.migrateIslesProfileV1({legendaryMemoryV1: {a: {met: -4, wounded: 'x', escaped: 1e9, zone: 'x'.repeat(40), day: 1.5}, b: {met: 0}, c: [1]}}).legendaryMemoryV1,
    {a: {met: 0, wounded: 0, escaped: 999, zone: '', day: -1}});
  assert.equal(G.migrateIslesProfileV1({legendaryMemoryV1: [1, 2]}).legendaryMemoryV1, undefined);
  assert.equal(G.normalizeIslesLegendaryMemoryV1(null), null);
});
