// Lot H (IA4) · écosystème simulé autour du chasseur : niveaux de détail, chaîne alimentaire, zone surchassée,
// réactions en chaîne (charognards, envols, odeur du sang), persistance légère et budget de la couche agrégée.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesEcosystemV1";
export * from "./app/game/isles/islesEcosystemeV2";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const ecoData = JSON.parse(await readFile('app/game/data/islesEcosystemV1.json', 'utf8'));
const data = JSON.parse(await readFile('app/game/data/islesEcosystemeV2.json', 'utf8'));
const eco = F.createIslesEcosystemRulesV1(living, ecoData);
const rules = F.createIslesEcosystemeRulesV2(data, eco);

const SEED = 4242;
const ISLAND = Object.keys(eco.islands).find(id => eco.islands[id].fauna.some(s => F.islesEcosystemeRoleV2(rules, s) === 'herbivore'));
const speciesOf = role => eco.islands[ISLAND].fauna.find(s => F.islesEcosystemeRoleV2(rules, s) === role);
const HERB = speciesOf('herbivore');
/** The heaviest herbivore of the island: a carcass worth the scavengers. */
const BIG = eco.islands[ISLAND].fauna.filter(s => F.islesEcosystemeRoleV2(rules, s) === 'herbivore').sort((a, b) => eco.profiles[b].mass - eco.profiles[a].mass)[0];
const PRED = speciesOf('predateur') ?? Object.keys(eco.profiles).find(s => F.islesEcosystemeRoleV2(rules, s) === 'predateur');
const SCAV = Object.keys(eco.profiles).find(s => F.islesEcosystemeRoleV2(rules, s) === 'charognard');
const BIRD = Object.keys(eco.profiles).find(s => F.islesEcosystemeRoleV2(rules, s) === 'oiseau');
const Z = data.zone.meters;
const FAR = {x: 50 * Z, z: 50 * Z, islandId: ISLAND};
/** A zone centre `n` zones east of the origin. */
const at = n => ({x: (n + 0.5) * Z, z: 0.5 * Z});
const herbAt = (state, p) => F.islesEcosystemeRatioV2(state, rules, ISLAND, HERB, p.x, p.z);

/** Steps the simulation every `everyHours` game hours from `from` to `to`, the hunter standing at `hunter`. */
function run(state, from, to, hunter = FAR, everyHours = 1, growthAt = () => 1) {
  const events = [];
  for (let h = from; h <= to; h += everyHours) events.push(...F.stepIslesEcosystemeV2(state, rules, {hours: h, hunter, growthAt}).events);
  return events;
}

test('les rôles viennent des guildes de la donnée ; les espèces marines ne sont pas suivies par zone', () => {
  assert.ok(HERB && PRED && SCAV && BIRD, [HERB, PRED, SCAV, BIRD].join(','));
  assert.equal(F.islesEcosystemeRoleV2(rules, 'baleine-a-bosse'), null);
  assert.equal(F.islesEcosystemeRatioV2(F.createIslesEcosystemeV2(rules, SEED), rules, ISLAND, 'baleine-a-bosse', 0, 0), 1);
});

test('niveaux de détail : complète dans le rayon du chasseur, agrégée au-delà', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...at(30), hours: 0, seconds: 0});
  const farAfterKill = herbAt(state, at(30));
  const hunter = {...at(0), islandId: ISLAND};
  F.stepIslesEcosystemeV2(state, rules, {hours: 0, hunter});
  const lod = F.islesEcosystemeLodV2(state, rules, hunter);
  assert.ok(lod.full >= 1, 'zones complètes : ' + lod.full);
  assert.ok(lod.aggregated >= 1, 'zones agrégées : ' + lod.aggregated);
  // A full zone is held by the live animals: its numbers do not drift while the hunter stands there.
  F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...at(0), hours: 0, seconds: 0});
  const before = herbAt(state, at(0));
  run(state, 1, 24 * 10, hunter, 3);
  assert.equal(herbAt(state, at(0)), before);
  assert.notEqual(herbAt(state, at(30)), farAfterKill, 'la zone lointaine continue de vivre');
});

test('sans chasseur une zone reste à l’équilibre (chaîne stable)', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  F.islesEcosystemeTouchV2(state, rules, {islandId: ISLAND, ...at(5)}, 0);
  run(state, 0, 24 * 60, FAR, 6);
  const zone = F.islesEcosystemeZoneV2(state, rules, ISLAND, at(5).x, at(5).z);
  for (const role of ['veg', 'herb', 'pred', 'scav', 'bird']) assert.ok(Math.abs(zone[role] - 1) < 1e-6, role + ' ' + zone[role]);
});

test('chaîne alimentaire : moins d’herbivores fait pousser la végétation et baisser les prédateurs', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  for (let i = 0; i < 9; i++) F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...at(8), hours: 0, seconds: i});
  const zone = F.islesEcosystemeZoneV2(state, rules, ISLAND, at(8).x, at(8).z);
  run(state, 0, 24 * 6, FAR, 6);
  assert.ok(zone.veg > 1.05, 'végétation ' + zone.veg);
  assert.ok(zone.pred < 0.95, 'prédateurs ' + zone.pred);
});

test('une zone surchassée se vide puis se repeuple lentement, et le dit', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  const p = at(12), events = [];
  for (let i = 0; i < 10; i++) events.push(...F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...p, hours: i * 0.1, seconds: i}).events);
  assert.ok(herbAt(state, p) < data.status.emptyBelow, 'vidée : ' + herbAt(state, p));
  assert.ok(events.some(e => e.type === 'vide'), 'annonce de la zone vide');
  // Groups of the zone mostly stop showing up.
  let shown = 0;
  for (let i = 0; i < 200; i++) if (F.islesEcosystemeGroupPresentV2(state, rules, {key: '0:0:' + i, species: HERB, islandId: ISLAND, members: [{x: p.x, y: 0, z: p.z}]})) shown++;
  assert.ok(shown < 80, 'groupes encore présents : ' + shown);
  const twoDays = run(state, 1, 48, FAR, 2);
  assert.ok(herbAt(state, p) < data.status.backAbove, 'pas de retour en deux jours : ' + herbAt(state, p));
  assert.ok(!twoDays.some(e => e.type === 'retour'));
  const later = run(state, 50, 24 * 60, FAR, 6);
  assert.ok(herbAt(state, p) > data.status.backAbove, 'repeuplée après deux mois : ' + herbAt(state, p));
  assert.ok(later.some(e => e.type === 'retour'));
});

test('déterministe et seedé : même graine, même histoire ; autre graine, autres points d’eau', () => {
  const go = seed => {
    const state = F.createIslesEcosystemeV2(rules, seed);
    for (let i = 0; i < 4; i++) F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...at(i), hours: 0, seconds: i});
    run(state, 0, 24 * 20, FAR, 5);
    return JSON.stringify(F.exportIslesEcosystemeV2(state, rules));
  };
  assert.equal(go(SEED), go(SEED));
  const water = seed => [0, 1, 2, 3, 4, 5].map(n => { const s = F.createIslesEcosystemeV2(rules, seed); F.islesEcosystemeTouchV2(s, rules, {islandId: ISLAND, ...at(n)}, 0); return F.islesEcosystemeZoneV2(s, rules, ISLAND, at(n).x, at(n).z).water; }).join();
  assert.notEqual(water(SEED), water(SEED + 1));
});

test('saison sèche : les herbivores quittent les zones sans eau pour celles qui en ont', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  const siteAt = (x) => ({water: x < 2 * Z ? 1 : 0});
  F.islesEcosystemeTouchV2(state, rules, {islandId: ISLAND, ...at(0)}, 0, siteAt);
  F.islesEcosystemeTouchV2(state, rules, {islandId: ISLAND, ...at(6)}, 0, siteAt);
  for (let h = 0; h <= 24 * 20; h += 6) F.stepIslesEcosystemeV2(state, rules, {hours: h, hunter: FAR, growthAt: () => 0.05});
  assert.ok(herbAt(state, at(0)) > herbAt(state, at(6)) + 0.2, herbAt(state, at(0)) + ' / ' + herbAt(state, at(6)));
});

const animal = (id, species, x, z, extra = {}) => ({id, species, x, z, dead: false, airborne: false, state: 'idle', alarm: 0, goalX: x, goalZ: z, homeX: x, homeZ: z, timer: 0, ...extra});

test('charognards attirés par la carcasse laissée par le chasseur, après un délai', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  const kill = {x: 100, z: 100};
  F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: BIG, ...kill, hours: 10, seconds: 0});
  assert.equal(state.carcasses.length, 1);
  const vulture = animal('v1', SCAV, 200, 140), deer = animal('d1', HERB, 150, 120);
  const input = (hours, seconds) => ({hours, seconds, hunter: {x: 0, z: 0, islandId: ISLAND, bleeding: false}, wind: null, animals: [vulture, deer], flushed: []});
  assert.deepEqual(F.islesEcosystemeReactV2(state, rules, input(10.1, 6)).steer, [], 'pas avant le délai');
  const later = F.islesEcosystemeReactV2(state, rules, input(10 + data.reactions.carcass.scavengerDelayMinutes / 60 + 0.01, 30));
  assert.deepEqual(later.steer.map(s => [s.id, s.why]), [['v1', 'charogne']]);
  assert.ok(later.events.some(e => e.type === 'charognards' && e.text.includes('charognards')));
  F.islesEcosystemeSteerV2(vulture, later.steer[0]);
  assert.equal(vulture.state, 'wander');
  assert.ok(Math.hypot(vulture.goalX - kill.x, vulture.goalZ - kill.z) <= data.reactions.carcass.spread + 1e-9);
  // Told once.
  const again = F.islesEcosystemeReactV2(state, rules, input(10.6, 40));
  assert.ok(!again.events.some(e => e.type === 'charognards'));
  // The carcass feeds the aggregated chain: scavengers of the zone rise.
  const zone = F.islesEcosystemeZoneV2(state, rules, ISLAND, kill.x, kill.z);
  assert.ok(zone.carrion > 0);
  run(state, 11, 11 + 24 * 2, FAR, 3);
  assert.ok(zone.scav > 1.05, 'charognards ' + zone.scav);
  // It rots away.
  run(state, 60, 10 + data.reactions.carcass.lifeHours + 1, FAR, 3);
  F.islesEcosystemeReactV2(state, rules, input(10 + data.reactions.carcass.lifeHours + 1, 99));
  assert.equal(state.carcasses.length, 0);
});

test('oiseaux qui s’envolent près du chasseur : position trahie (bruit pour les humains)', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  const hunter = {x: 300, z: 300, islandId: ISLAND, bleeding: false};
  const near = F.islesEcosystemeReactV2(state, rules, {hours: 1, seconds: 1, hunter, wind: null, animals: [], flushed: [{species: BIRD, x: 320, z: 310}]});
  assert.ok(near.noise >= data.reactions.birds.noiseMeters * data.reactions.birds.ratioRange[0], 'bruit ' + near.noise);
  assert.ok(near.events.some(e => e.type === 'envol' && e.text.includes('trahie')));
  const far = F.islesEcosystemeReactV2(F.createIslesEcosystemeV2(rules, SEED), rules, {hours: 1, seconds: 1, hunter, wind: null, animals: [], flushed: [{species: BIRD, x: 600, z: 600}]});
  assert.equal(far.noise, 0);
  // The cooldown keeps the log readable but the noise still betrays.
  const soon = F.islesEcosystemeReactV2(state, rules, {hours: 1, seconds: 3, hunter, wind: null, animals: [], flushed: [{species: BIRD, x: 310, z: 300}]});
  assert.ok(soon.noise > 0);
  assert.ok(!soon.events.some(e => e.type === 'envol'));
});

test('prédateurs qui suivent l’odeur du sang, plus loin sous le vent', () => {
  const mk = () => F.createIslesEcosystemeV2(rules, SEED);
  const hunter = {x: 0, z: 0, islandId: ISLAND, bleeding: true};
  const wind = {x: 1, z: 0}; // blows towards +x
  const reach = data.reactions.blood.meters;
  const down = animal('p-down', PRED, reach * 1.3, 0), up = animal('p-up', PRED, -reach * 1.3, 0), deer = animal('d', HERB, 20, 0);
  const s = mk();
  const r = F.islesEcosystemeReactV2(s, rules, {hours: 1, seconds: 10, hunter, wind, animals: [down, up, deer], flushed: []});
  assert.deepEqual(r.steer.map(x => [x.id, x.why]), [['p-down', 'sang']]);
  assert.ok(r.events.some(e => e.type === 'sang' && e.text.includes('sang')));
  // Not bleeding: nothing.
  const calm = F.islesEcosystemeReactV2(mk(), rules, {hours: 1, seconds: 10, hunter: {...hunter, bleeding: false}, wind, animals: [down], flushed: []});
  assert.deepEqual(calm.steer, []);
  // A fleeing or hunting predator is not pulled.
  const busy = F.islesEcosystemeReactV2(mk(), rules, {hours: 1, seconds: 10, hunter, wind, animals: [animal('p2', PRED, 30, 0, {state: 'hunt'})], flushed: []});
  assert.deepEqual(busy.steer, []);
  // It follows the trail: the point it heads for is a blood point the hunter left.
  const t = mk();
  F.islesEcosystemeReactV2(t, rules, {hours: 1, seconds: 0, hunter: {...hunter, x: 0}, wind: null, animals: [], flushed: []});
  F.islesEcosystemeReactV2(t, rules, {hours: 1, seconds: 5, hunter: {...hunter, x: 20}, wind: null, animals: [], flushed: []});
  const follow = F.islesEcosystemeReactV2(t, rules, {hours: 1, seconds: 10, hunter: {...hunter, x: 40}, wind: null, animals: [animal('p3', PRED, -60, 0)], flushed: []});
  assert.equal(follow.steer[0]?.x, 0, 'remonte vers le premier point de sang');
});

test('persistance légère : export compact, relecture, profil additif facultatif', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  for (let i = 0; i < 6; i++) F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...at(3), hours: 5, seconds: i});
  F.islesEcosystemeTouchV2(state, rules, {islandId: ISLAND, ...at(9)}, 5);
  F.stepIslesEcosystemeV2(state, rules, {hours: 5, hunter: FAR});
  const saved = F.exportIslesEcosystemeV2(state, rules);
  assert.equal(saved.v, 2);
  assert.equal(Object.keys(saved.zones).length, 1, 'seules les zones hors équilibre sont gardées');
  assert.ok(JSON.stringify(saved).length < 400);
  const back = F.migrateIslesEcosystemeV2(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(back, saved);
  const restored = F.createIslesEcosystemeV2(rules, SEED, back);
  assert.ok(Math.abs(herbAt(restored, at(3)) - herbAt(state, at(3))) < 0.002);
  for (const bad of [null, 3, 'x', [], {v: 1}, {v: 2, hours: -1, zones: {}}, {v: 2, hours: 1, zones: {'a|b': [1]}}]) {
    const m = F.migrateIslesEcosystemeV2(bad);
    assert.ok(m === null || Object.keys(m.zones).length === 0);
  }
  const profile = F.migrateIslesProfileV1({version: 1, ecosystemeV2: saved});
  assert.deepEqual(profile.ecosystemeV2, saved);
  assert.equal('ecosystemeV2' in F.migrateIslesProfileV1({version: 1}), false);
});

test('budget : la couche agrégée reste sous quelques dixièmes de ms par image', t => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  // Fill the archipelago with the most zones allowed, half of them off balance.
  for (let i = 0; i < data.zone.maxZones; i++) {
    const p = {x: ((i % 24) + 0.5) * Z, z: (Math.floor(i / 24) + 0.5) * Z};
    if (i % 2) F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...p, hours: 0, seconds: i});
    else F.islesEcosystemeTouchV2(state, rules, {islandId: ISLAND, ...p}, 0);
  }
  assert.equal(state.order.length, data.zone.maxZones);
  const frames = 3000, hunter = {...at(2), islandId: ISLAND};
  // Warm the JIT, then measure half a game hour per frame (fast forward: every zone visited catches up several steps).
  for (let f = 0; f < 300; f++) F.stepIslesEcosystemeV2(state, rules, {hours: f / 2, hunter});
  const start = performance.now();
  for (let f = 300; f < 300 + frames; f++) F.stepIslesEcosystemeV2(state, rules, {hours: f / 2, hunter});
  const perFrame = (performance.now() - start) / frames;
  assert.ok(perFrame < 0.3, 'ms par image : ' + perFrame.toFixed(4));
  t.diagnostic('ms par image (couche agrégée) : ' + perFrame.toFixed(4));
  assert.ok(state.order.length <= data.zone.maxZones);
});

test('le nombre de zones reste borné : les zones revenues à l’équilibre partent les premières', () => {
  const state = F.createIslesEcosystemeV2(rules, SEED);
  F.islesEcosystemeKillV2(state, rules, {islandId: ISLAND, species: HERB, ...at(0), hours: 0, seconds: 0});
  for (let i = 1; i < data.zone.maxZones + 50; i++) F.islesEcosystemeTouchV2(state, rules, {islandId: ISLAND, x: (i + 0.5) * Z, z: 3.5 * Z}, 0);
  assert.equal(state.order.length, data.zone.maxZones);
  assert.ok(herbAt(state, at(0)) < 1, 'la zone chassée est gardée');
});

test('branchement minimal dans IslesModeV1 : pas, réactions, présence, prises, bruit des envols, profil', async () => {
  const source = await readFile('app/game/IslesModeV1.tsx', 'utf8');
  for (const call of ['stepIslesEcosystemeV2(ecoV2', 'islesEcosystemeReactV2(ecoV2', 'islesEcosystemeGroupPresentV2(ecoV2', 'islesEcosystemeKillV2(ecoV2',
    'islesEcosystemeSteerV2(animal', 'Math.max(arsenal.noise||0, ecoV2Noise)', 'worldProfile.ecosystemeV2 = exportIslesEcosystemeV2', 'createIslesEcosystemeV2(ecoV2Rules, seed, worldProfile?.ecosystemeV2)', 'spent("ecosystemeV2"'])
    assert.ok(source.includes(call), call);
});
