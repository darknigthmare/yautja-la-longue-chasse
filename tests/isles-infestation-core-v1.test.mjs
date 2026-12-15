import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationCoreV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesInfestationV1.json', 'utf8'));
const R = rules, P = R.parasite, G = R.gestation, S = R.seeder;

/* ---------- Île d'essai : disque de terre dans un cadre de 400 m, un lac, un bâtiment, un village et un point d'eau fréquentés. ---------- */
const SIZE = 400, CENTER = 200, LAND_RADIUS = 180;
const LAKE = {x: 120, z: 260, radius: 25}, WALL = {minX: 230, maxX: 260, minZ: 150, maxZ: 170};
const VILLAGE = {x: 265, z: 205}, WATERHOLE = {x: 150, z: 150}, TRAFFIC_SPREAD = 45;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const blocked = (x, z) => x >= WALL.minX && x <= WALL.maxX && z >= WALL.minZ && z <= WALL.maxZ;
const deepWater = (x, z) => Math.hypot(x - CENTER, z - CENTER) > LAND_RADIUS || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius;
const bell = (x, z, at) => Math.exp(-((x - at.x) ** 2 + (z - at.z) ** 2) / (2 * TRAFFIC_SPREAD ** 2));
const traffic = (x, z) => 3 * bell(x, z, VILLAGE) + 2 * bell(x, z, WATERHOLE);

/** Espèces d'essai. Souris, scarabée et enfant ne doivent jamais être pris ; la buse vole trop haut. */
const SPECIES = {
  cerf: {kind: 'animal', sizeMeters: 1.5}, lapin: {kind: 'animal', sizeMeters: 0.4}, bison: {kind: 'animal', sizeMeters: 2.8},
  villageois: {kind: 'humain', sizeMeters: 1.75}, enfant: {kind: 'humain', sizeMeters: 1.2, child: true},
  souris: {kind: 'animal', sizeMeters: 0.1}, scarabee: {kind: 'insecte', sizeMeters: 0.6},
  goeland: {kind: 'animal', sizeMeters: 0.7, altitude: 1}, buse: {kind: 'animal', sizeMeters: 0.6, altitude: 25}, carpe: {kind: 'animal', sizeMeters: 0.6},
};
const FORBIDDEN = new Set(['enfant', 'souris', 'scarabee', 'buse']);
const host = (id, species, x, z) => ({id, species, child: false, alive: true, x, z, ...SPECIES[species]});

/** Population fixe et reproductible, posée en spirale autour des deux lieux fréquentés et dans le lac. */
function population() {
  const hosts = [], kinds = ['cerf', 'lapin', 'villageois', 'enfant', 'souris', 'scarabee', 'bison', 'goeland', 'buse'];
  for (let i = 0; i < 72; i++) {
    const anchor = i % 2 ? VILLAGE : WATERHOLE, angle = i * 2.399963, radius = 6 + (i % 12) * 7;
    const x = anchor.x + Math.cos(angle) * radius, z = anchor.z + Math.sin(angle) * radius;
    if (!blocked(x, z) && !deepWater(x, z)) hosts.push(host('h' + i, kinds[i % kinds.length], x, z));
  }
  for (let i = 0; i < 4; i++) hosts.push(host('carpe' + i, 'carpe', LAKE.x + (i - 1.5) * 6, LAKE.z));
  return hosts;
}

const HUNTER = {health: 240, speed: 9, shotDamage: 55, shotRange: 30, shotSeconds: 0.6, tapsPerTick: 3, followSeeder: 16};
const newSim = (hosts = population(), at = {x: CENTER, z: CENTER}) => ({hosts, resin: null, hunter: {id: 'chasseur', x: at.x, z: at.z, alive: true, health: HUNTER.health, cooldown: 0}});
const worldOf = sim => ({
  bounds: () => ({minX: 0, minZ: 0, maxX: SIZE, maxZ: SIZE}), blocked, deepWater, hostTraffic: traffic,
  hostsNear: (x, z, radius) => sim.hosts.filter(item => item.alive && Math.hypot(item.x - x, item.z - z) <= radius),
  host: id => sim.hosts.find(item => item.id === id) ?? null,
  hunters: () => [{id: sim.hunter.id, x: sim.hunter.x, z: sim.hunter.z, alive: sim.hunter.alive}],
  ...(sim.resin === null ? {} : {resinShare: () => sim.resin}),
});

/** Le monde applique les événements : l'hôte percé ou délivré meurt, le chasseur encaisse, meurt et revient. */
function apply(state, sim, events) {
  for (let i = 0; i < events.length; i++) {
    const event = events[i], hunter = sim.hunter;
    if (event.hostDies && event.hostId) { const taken = sim.hosts.find(item => item.id === event.hostId); if (taken) taken.alive = false; }
    if (event.damage && event.hunterId === hunter.id && (event.type === 'attack' || event.type === 'extraction-done')) {
      hunter.health -= event.damage;
      if (hunter.health <= 0) { hunter.health = HUNTER.health; events.push(...F.infestationHunterDiedV1(state, hunter, R)); }
    }
  }
  return events;
}
const DT = 0.25;
function tick(state, sim, script, dt = DT) {
  const events = script ? script(state, sim, dt) : [];
  events.push(...F.stepInfestationV1(state, dt, worldOf(sim), R));
  return apply(state, sim, events);
}
function run(state, sim, script, seconds, log = []) {
  for (let t = 0; t < seconds && !state.outcome; t += DT) log.push(...tick(state, sim, script));
  return log;
}
const toward = (body, at, distance) => { const gap = far(body, at); if (gap > 1e-6) { const step = Math.min(gap, distance); body.x += (at.x - body.x) / gap * step; body.z += (at.z - body.z) / gap * step; } };

/** Joueur scripté « purgeur » : s'arrache, s'opère, tire sur ce qui vit, délivre les hôtes pris, suit le Semeur sinon. */
function purger(state, sim, dt) {
  const hunter = sim.hunter, events = [];
  hunter.cooldown = Math.max(0, hunter.cooldown - dt);
  if (F.infestationGrabV1(state, hunter.id, R)) { for (let i = 0; i < HUNTER.tapsPerTick; i++) events.push(...F.infestationStruggleV1(state, hunter.id, R)); return events; }
  if (state.carriers.some(item => item.hunter && item.hostId === hunter.id)) {
    if (!state.extractions.some(item => item.hunterId === hunter.id)) events.push(...F.infestationBeginExtractionV1(state, hunter, hunter.id, R).events);
    return events;
  }
  const targets = [
    ...state.creatures.map(item => ({kind: 'creature', id: item.id, x: item.x, z: item.z, reach: HUNTER.shotRange})),
    ...state.parasites.map(item => ({kind: 'parasite', id: item.id, x: item.x, z: item.z, reach: HUNTER.shotRange})),
    ...state.eggs.map(item => ({kind: 'egg', id: item.id, x: item.x, z: item.z, reach: HUNTER.shotRange})),
    ...state.carriers.filter(item => !item.hunter).map(item => ({kind: 'carrier', id: item.hostId, x: item.x, z: item.z, reach: G.extraction.range})),
  ].map(item => ({...item, gap: far(hunter, item)})).sort((a, b) => a.gap - b.gap || (a.id < b.id ? -1 : 1));
  const target = targets[0];
  if (!target) { if (far(hunter, state.seeder) > HUNTER.followSeeder) toward(hunter, state.seeder, HUNTER.speed * dt); return events; }
  if (target.gap > target.reach * 0.9) toward(hunter, target, Math.min(HUNTER.speed * dt, target.gap - target.reach * 0.8));
  else if (target.kind === 'carrier') events.push(...F.infestationDeliverHostV1(state, target.id, R));
  else if (hunter.cooldown <= 0) { hunter.cooldown = HUNTER.shotSeconds; events.push(...F.infestationStrikeV1(state, target, HUNTER.shotDamage, R)); }
  return events;
}
/** Joueur scripté « imprudent » : marche sur l'œuf le plus proche et ne fait rien d'autre. */
function careless(state, sim, dt) {
  const hunter = sim.hunter, egg = [...state.eggs].sort((a, b) => far(hunter, a) - far(hunter, b) || (a.id < b.id ? -1 : 1))[0];
  if (egg && !state.carriers.some(item => item.hunter)) toward(hunter, egg, HUNTER.speed * dt);
  else if (!egg && state.seeder.phase !== 'gone' && far(hunter, state.seeder) > HUNTER.followSeeder) toward(hunter, state.seeder, HUNTER.speed * dt);
  return [];
}

/** Partie sans Semeur, pour étudier un œuf ou un parasite seul. */
function quiet(sim, settings = {}) {
  const state = F.createInfestationV1({islandId: 'essai', ...settings}, 77, worldOf(sim), R);
  state.seeder.phase = 'gone';
  return state;
}
const SPOT = {x: 200, z: 120};
const types = events => events.map(item => item.type);

test('données : les valeurs décidées sont dans le JSON', () => {
  assert.equal(S.firstIntervalSeconds, 240, 'première ponte à 4 min');
  assert.ok(S.intervalFactor < 1, 'pontes de plus en plus rapprochées');
  assert.equal(R.egg.openRadius, 6); assert.equal(P.leapRadius, 4);
  assert.deepEqual(G.classes.map(item => item.seconds), [40, 90, 180]);
  assert.deepEqual(Object.values(R.difficulty.levels).map(item => item.lives), [null, 3, 1]);
  const perLay = Object.values(R.difficulty.levels).flatMap(item => item.eggsPerLay);
  assert.equal(Math.min(...perLay), 3); assert.equal(Math.max(...perLay), 6);
  assert.ok(R.growth.adultSeconds[0] >= 60 && R.growth.adultSeconds[1] <= 120, 'adulte en 1 à 2 min');
  assert.equal(G.deliver.honorLoss, 0); assert.ok(G.extraction.honor > G.deliver.honor);
  assert.equal(R.end.resinDefeatShare, 0.6);
  for (const type of ['capsule', 'lay', 'signal', 'latch', 'birth', 'molt']) assert.ok(R.texts[type], 'texte ' + type);
});

test('réglages : valeurs inconnues ramenées aux défauts', () => {
  const kept = F.infestationSettingsV1({islandId: 'verdant', difficulty: 'ancien', seederPace: 'rapide', population: 'dense', hour: 26, weather: 'orage', season: 'hiver'}, R);
  assert.deepEqual(kept, {islandId: 'verdant', difficulty: 'ancien', seederPace: 'rapide', population: 'dense', hour: 2, weather: 'orage', season: 'hiver'});
  const fixed = F.infestationSettingsV1({difficulty: 'dieu', seederPace: 'x', population: 'y', weather: 'grele', season: 'z'}, R);
  assert.deepEqual(fixed, {islandId: '', difficulty: R.difficulty.default, ...R.settings.defaults});
  const state = F.createInfestationV1({population: 'dense'}, 1, worldOf(newSim()), R);
  assert.equal(F.infestationPopulationFactorV1(state, R), R.settings.populations.dense.factor);
});

test('hôtes : tout être vivant sauf insectes, trop petits et enfants', () => {
  const ok = species => F.infestationHostEligibleV1(host('x', species, 0, 0), R);
  for (const species of ['cerf', 'lapin', 'bison', 'villageois', 'goeland', 'carpe']) assert.ok(ok(species), species);
  for (const species of ['enfant', 'souris', 'scarabee']) assert.ok(!ok(species), species);
  assert.ok(!F.infestationHostEligibleV1({...host('x', 'cerf', 0, 0), alive: false}, R), 'mort');
  assert.ok(!F.infestationHostEligibleV1({...host('x', 'bison', 0, 0), child: true}, R), 'un enfant, même grand, jamais');
  assert.ok(!F.infestationHostEligibleV1({...host('x', 'cerf', 0, 0), sizeMeters: P.sizeMeters / 2}, R), 'deux fois plus petit que le parasite');
  assert.deepEqual([0.4, 1.75, 2.8].map(size => F.infestationGestationV1(size, R).seconds), [40, 90, 180]);
});

test('œuf : dormant à 7 m, ouvert à 6 m, puis signal, bond à 4 m et prise', () => {
  const walker = host('cerf-1', 'cerf', SPOT.x + 7, SPOT.z), sim = newSim([walker], {x: 20, z: 200}), state = quiet(sim);
  const egg = F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
  let log = run(state, sim, null, 10);
  assert.deepEqual(log, [], 'rien ne bouge à 7 m');
  walker.x = SPOT.x + 5.9;
  // L'œuf s'ouvre, le parasite sort, rampe jusqu'à 4 m, émet son signal, puis bondit.
  log = run(state, sim, null, 10);
  assert.deepEqual(types(log), ['egg-open', 'hatch', 'signal', 'latch']);
  assert.equal(log[0].id, egg.id);
  assert.ok(Math.abs(log[1].at - log[0].at - R.egg.openSeconds) <= DT, 'délai d\'ouverture');
  assert.equal(state.eggs.length, 0);
  log = log.slice(2);
  assert.ok(Math.hypot(log[0].x - walker.x, log[0].z - walker.z) <= P.leapRadius + 1e-9, 'bond déclenché à 4 m au plus');
  assert.ok(Math.abs(log[1].at - log[0].at - P.signalSeconds) <= DT, 'le signal sonore précède le bond');
  assert.equal(log[1].hostId, 'cerf-1'); assert.equal(log[1].species, 'cerf');
  assert.deepEqual(state.carriers.map(item => [item.hostId, item.sizeClass, item.total]), [['cerf-1', 'humain', 90]]);
  assert.equal(state.parasites.length, 0, 'le parasite meurt en pondant');
});

test('œuf : jamais ouvert par un enfant, un insecte, une souris ou un oiseau haut', () => {
  const near = ['enfant', 'scarabee', 'souris', 'buse'].map((species, i) => host('n' + i, species, SPOT.x + 1 + i, SPOT.z + 1));
  const sim = newSim(near, {x: 20, z: 200}), state = quiet(sim);
  F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
  assert.deepEqual(run(state, sim, null, 300), []);
  assert.equal(state.eggs[0].state, 'dormant'); assert.equal(state.carriers.length, 0);
});

test('œuf : destructible, jamais posé dans un mur ni en eau profonde', () => {
  const sim = newSim([], {x: 20, z: 200}), state = quiet(sim), world = worldOf(sim);
  assert.equal(F.infestationSpawnEggV1(state, world, WALL.minX + 5, WALL.minZ + 5, R), null);
  assert.equal(F.infestationSpawnEggV1(state, world, LAKE.x, LAKE.z, R), null);
  const egg = F.infestationSpawnEggV1(state, world, SPOT.x, SPOT.z, R);
  assert.deepEqual(F.infestationMaskContactsV1(state, {x: SPOT.x + R.egg.maskDetectRadius - 1, z: SPOT.z}, R).map(item => item.id), [egg.id], 'vu au masque');
  assert.deepEqual(F.infestationMaskContactsV1(state, {x: SPOT.x + R.egg.maskDetectRadius + 1, z: SPOT.z}, R), []);
  assert.deepEqual(F.infestationStrikeV1(state, {kind: 'egg', id: egg.id}, R.egg.health - 1, R), []);
  const events = F.infestationStrikeV1(state, {kind: 'egg', id: egg.id}, 1, R);
  assert.deepEqual(types(events), ['egg-destroyed']); assert.equal(events[0].honor, R.egg.honor);
  assert.equal(state.eggs.length, 0); assert.equal(state.stats.honor, R.egg.honor);
  run(state, sim, null, 1);
  assert.deepEqual(state.outcome && [state.outcome.result, state.outcome.reason], ['victoire', 'purge']);
});

test('gestation : naissance en larve qui fuit, adulte en 1 à 2 min', () => {
  const rabbit = host('lapin-1', 'lapin', SPOT.x + 3, SPOT.z), sim = newSim([rabbit], {x: SPOT.x + 20, z: SPOT.z}), state = quiet(sim);
  sim.hunter.alive = false; // le chasseur n'est pas un hôte ici ; sa position sert de menace plus bas.
  F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
  const log = run(state, sim, null, 60);
  const latch = log.find(item => item.type === 'latch'), born = log.find(item => item.type === 'birth');
  assert.ok(latch && born, 'prise puis naissance');
  assert.ok(Math.abs(born.at - latch.at - 40) <= DT, 'petit hôte : 40 s');
  assert.equal(born.hostDies, true); assert.equal(rabbit.alive, false, 'l\'hôte meurt à la naissance');
  const larva = state.creatures[0];
  assert.deepEqual([larva.stage, larva.hostSpecies, larva.hostKind, larva.hostId, larva.id], ['larve', 'lapin', 'animal', 'lapin-1', born.id]);
  assert.ok(larva.adultAt >= R.growth.adultSeconds[0] && larva.adultAt <= R.growth.adultSeconds[1]);
  sim.hunter.alive = true; sim.hunter.x = larva.x + 10; sim.hunter.z = larva.z;
  const before = far(larva, sim.hunter);
  run(state, sim, null, 2);
  assert.ok(far(larva, sim.hunter) > before + 5, 'la larve fuit le chasseur');
  sim.hunter.alive = false;
  const later = run(state, sim, null, 130);
  const molt = later.find(item => item.type === 'molt');
  assert.ok(molt && molt.id === larva.id); assert.equal(larva.stage, 'adulte'); assert.equal(larva.health, R.growth.adult.health);
  assert.ok(molt.at - born.at >= 60 - DT && molt.at - born.at <= 120 + DT, 'mue entre 1 et 2 min');
  assert.equal(state.outcome, null, 'une créature vit : pas de victoire');
});

test('hôte pris : délivrance sans perte d\'honneur, ou extraction au médikit (longue, risquée, gros honneur)', () => {
  const setup = (difficulty, seed) => {
    const bison = host('bison-1', 'bison', SPOT.x + 3, SPOT.z), sim = newSim([bison], {x: SPOT.x + 40, z: SPOT.z});
    const state = quiet(sim, {difficulty}); state.rng = seed;
    sim.hunter.alive = false;
    F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
    run(state, sim, null, 8);
    assert.equal(state.carriers[0]?.total, 180, 'gros hôte : 3 min');
    sim.hunter.alive = true;
    return {state, sim, bison};
  };
  const a = setup('chasseur', 5);
  const delivered = apply(a.state, a.sim, F.infestationDeliverHostV1(a.state, 'bison-1', R));
  assert.deepEqual(types(delivered), ['host-delivered']);
  assert.equal(delivered[0].honorLoss, 0); assert.equal(a.bison.alive, false); assert.equal(a.state.carriers.length, 0);
  run(a.state, a.sim, null, 200);
  assert.equal(a.state.creatures.length, 0, 'la larve meurt avec l\'hôte');
  assert.deepEqual(a.state.outcome?.reason, 'purge');

  const b = setup('chasseur', 5);
  assert.equal(F.infestationBeginExtractionV1(b.state, b.sim.hunter, 'bison-1', R).reason, 'trop-loin');
  b.sim.hunter.x = SPOT.x + 4; // à portée de l'hôte
  assert.equal(F.infestationBeginExtractionV1(b.state, b.sim.hunter, 'bison-1', R).ok, true);
  assert.equal(F.infestationBeginExtractionV1(b.state, b.sim.hunter, 'bison-1', R).reason, 'deja-en-cours');
  b.sim.hunter.x += 30; // il s'éloigne : interrompue
  assert.deepEqual(types(run(b.state, b.sim, null, 1)), ['extraction-stop']);
  b.sim.hunter.x -= 30;
  // Issue tirée au sort : on parcourt les graines pour voir les deux.
  const seen = {};
  for (let seed = 1; seed <= 40 && !(seen['extraction-done'] && seen['extraction-failed']); seed++) {
    const c = setup('ancien', seed); c.sim.hunter.x = SPOT.x + 4;
    F.infestationBeginExtractionV1(c.state, c.sim.hunter, 'bison-1', R);
    const early = run(c.state, c.sim, null, G.extraction.hostSeconds - 1);
    assert.deepEqual(early, [], 'longue : rien avant la fin');
    const end = run(c.state, c.sim, null, 2).find(item => item.type.startsWith('extraction-'));
    seen[end.type] = end;
    if (end.type === 'extraction-done') { assert.equal(end.honor, G.extraction.honor); assert.equal(c.bison.alive, true, 'l\'hôte survit'); assert.equal(c.state.creatures.length, 0); }
    else { assert.equal(c.bison.alive, false); assert.equal(c.state.creatures.length, 1, 'la larve perce'); assert.equal(end.honor, undefined); }
  }
  assert.ok(seen['extraction-done'] && seen['extraction-failed'], 'réussite et échec existent');
});

test('hôte pris tué par ailleurs : la larve meurt avec lui', () => {
  const deer = host('cerf-1', 'cerf', SPOT.x + 3, SPOT.z), sim = newSim([deer], {x: 20, z: 200}), state = quiet(sim);
  sim.hunter.alive = false;
  F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
  run(state, sim, null, 8);
  assert.equal(state.carriers.length, 1);
  deer.alive = false;
  assert.deepEqual(types(run(state, sim, null, 1)), ['host-lost', 'outcome']);
});

test('chasseur pris : arrachage par touches répétées', () => {
  const sim = newSim([], {x: SPOT.x + 3, z: SPOT.z}), state = quiet(sim, {difficulty: 'chasseur'});
  F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
  const log = run(state, sim, null, 4);
  assert.deepEqual(types(log), ['egg-open', 'hatch', 'signal', 'hunter-grabbed']);
  const needed = P.struggle.taps.chasseur, grab = F.infestationGrabV1(state, 'chasseur', R);
  assert.deepEqual([grab.taps, grab.needed], [0, needed]);
  for (let i = 0; i < needed - 1; i++) assert.deepEqual(F.infestationStruggleV1(state, 'chasseur', R), []);
  assert.deepEqual(types(F.infestationStruggleV1(state, 'chasseur', R)), ['torn-off']);
  assert.equal(F.infestationGrabV1(state, 'chasseur', R), null);
  assert.equal(state.parasites[0].state, 'stunned', 'le parasite retombe, encore vivant');
  assert.deepEqual(types(F.infestationStrikeV1(state, {kind: 'parasite', id: state.parasites[0].id}, P.health, R)), ['parasite-dead']);
  run(state, sim, null, 1);
  assert.equal(state.outcome?.result, 'victoire');
});

test('chasseur pris sans s\'arracher : gestation, extraction au médikit avant la fin, sinon défaite', () => {
  const taken = () => {
    const sim = newSim([], {x: SPOT.x + 3, z: SPOT.z}), state = quiet(sim, {difficulty: 'apprenti'});
    F.infestationSpawnEggV1(state, worldOf(sim), SPOT.x, SPOT.z, R);
    const log = run(state, sim, null, 4 + P.struggle.seconds);
    assert.equal(log.at(-1).type, 'hunter-implanted');
    assert.deepEqual(state.carriers.map(item => [item.hunter, item.species, item.total]), [[true, 'yautja', 180]]);
    return {sim, state};
  };
  const saved = taken();
  assert.equal(F.infestationBeginExtractionV1(saved.state, saved.sim.hunter, 'chasseur', R).ok, true);
  const log = run(saved.state, saved.sim, null, G.extraction.selfSeconds + 1);
  assert.deepEqual(types(log), ['extraction-done', 'outcome']);
  assert.equal(log[0].damage, G.extraction.selfDamage, 'l\'opération coûte de la vie');
  assert.equal(saved.sim.hunter.health, HUNTER.health - G.extraction.selfDamage);
  assert.equal(saved.state.outcome.result, 'victoire');

  const lost = taken(), end = run(lost.state, lost.sim, null, 200);
  assert.deepEqual(types(end), ['birth', 'outcome']);
  assert.deepEqual([lost.state.outcome.result, lost.state.outcome.reason], ['defaite', 'chasseur-eclos'], 'défaite même en vies illimitées');
  assert.equal(end[1].text, R.end.reasons['chasseur-eclos']);
  assert.equal(lost.state.creatures[0].hostSpecies, 'yautja');
  assert.deepEqual(tick(lost.state, lost.sim, null), [], 'plus rien n\'avance après la fin');
});

test('vies selon la difficulté : illimité, 3, 1', () => {
  const deaths = difficulty => {
    const sim = newSim([]), state = F.createInfestationV1({difficulty}, 9, worldOf(sim), R);
    let count = 0;
    while (!state.outcome && count < 12) { F.infestationHunterDiedV1(state, sim.hunter, R); count++; }
    return {count, state};
  };
  assert.equal(deaths('apprenti').state.outcome, null); assert.equal(deaths('apprenti').count, 12);
  for (const [difficulty, lives] of [['chasseur', 3], ['ancien', 1]]) {
    const result = deaths(difficulty);
    assert.equal(result.count, lives);
    assert.deepEqual([result.state.outcome.result, result.state.outcome.reason], ['defaite', 'chasseur-mort']);
  }
});

test('défaite : chasseur tué par une créature adulte (une seule vie)', () => {
  const sim = newSim([], SPOT), state = quiet(sim, {difficulty: 'ancien'});
  F.infestationSpawnCreatureV1(state, {hostSpecies: 'cerf', hostKind: 'animal', stage: 'adulte', x: SPOT.x + 20, z: SPOT.z}, R);
  const log = run(state, sim, null, 60), hits = log.filter(item => item.type === 'attack');
  assert.equal(hits.length, Math.ceil(HUNTER.health / R.growth.adult.damage));
  assert.deepEqual([state.outcome.result, state.outcome.reason], ['defaite', 'chasseur-mort']);
});

test('défaite : île submergée quand la part de résine atteint le seuil', () => {
  const sim = newSim([]), state = F.createInfestationV1({}, 3, worldOf(sim), R);
  sim.resin = R.end.resinDefeatShare - 0.01; run(state, sim, null, 5);
  assert.equal(state.outcome, null);
  sim.resin = R.end.resinDefeatShare; run(state, sim, null, 1);
  assert.deepEqual([state.outcome.result, state.outcome.reason], ['defaite', 'ile-submergee']);
  const other = F.createInfestationV1({}, 3, worldOf(newSim([])), R);
  F.infestationSetResinShareV1(other, 0.9); F.stepInfestationV1(other, DT, worldOf(newSim([])), R);
  assert.equal(other.outcome.reason, 'ile-submergee');
});

test('foyer de chasse libre : resinDefeat=false, la résine ne fait jamais perdre l’île', () => {
  const sim = newSim([]), state = F.createInfestationV1({}, 3, worldOf(sim), R);
  state.resinDefeat = false; sim.resin = 0.99; run(state, sim, null, 5);
  assert.notEqual(state.outcome?.reason, 'ile-submergee');
});

test('Semeur : capsule, pontes de 3 à 6 œufs de plus en plus rapprochées, retrait réserve vide', () => {
  for (const difficulty of ['apprenti', 'chasseur', 'ancien']) {
    const level = R.difficulty.levels[difficulty], sim = newSim([], {x: 20, z: 200});
    sim.hunter.alive = false;
    const state = F.createInfestationV1({difficulty}, 4242, worldOf(sim), R), drop = {x: state.seeder.x, z: state.seeder.z};
    assert.ok(!blocked(drop.x, drop.z) && !deepWater(drop.x, drop.z), 'capsule sur sol ferme');
    const log = [], eggs = [];
    for (let t = 0; t < 4 * 3600 && state.seeder.phase !== 'gone'; t += DT) { log.push(...tick(state, sim, null)); for (const egg of state.eggs) if (!eggs.includes(egg)) eggs.push(egg); }
    assert.deepEqual(types(log.slice(0, 2)), ['capsule', 'landing']);
    assert.ok(Math.abs(log[0].at - S.dropDelaySeconds) <= DT);
    const lays = log.filter(item => item.type === 'lay');
    for (const lay of lays.slice(0, -1)) assert.ok(lay.count >= level.eggsPerLay[0] && lay.count <= level.eggsPerLay[1], difficulty + ' : ' + lay.count + ' œufs');
    assert.equal(lays.reduce((sum, lay) => sum + lay.count, 0), level.reserveEggs, 'toute la réserve est pondue');
    assert.equal(eggs.length, level.reserveEggs);
    const gaps = lays.slice(1).map((lay, i) => lay.at - lays[i].at);
    assert.ok(Math.abs(gaps[0] - S.firstIntervalSeconds - S.laySeconds) <= DT, '4 min au début (' + gaps[0] + ')');
    for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] <= gaps[i - 1] + 1e-6, 'intervalle ' + i + ' pas plus long que le précédent');
    assert.ok(gaps.at(-1) < gaps[0], 'plus rapproché à la fin');
    assert.ok(gaps.every(gap => gap >= S.minIntervalSeconds), 'plancher');
    for (const egg of eggs) assert.ok(!blocked(egg.x, egg.z) && !deepWater(egg.x, egg.z), 'œuf sur sol ferme');
    assert.deepEqual(types(log.slice(-2)), ['seeder-empty', 'seeder-gone']);
    assert.ok(Math.abs(log.at(-1).at - log.at(-2).at - S.retreatSeconds) <= DT);
    assert.equal(state.outcome, null, 'des œufs restent : pas de victoire');
    assert.equal(F.infestationLivingCountV1(state).eggs, level.reserveEggs);
  }
});

test('Semeur : rythme réglable et intouchable', () => {
  const firstGap = seederPace => {
    const sim = newSim([], {x: 20, z: 200}); sim.hunter.alive = false;
    const state = F.createInfestationV1({seederPace}, 11, worldOf(sim), R), lays = [];
    for (let t = 0; t < 1200 && lays.length < 2; t += DT) lays.push(...tick(state, sim, null).filter(item => item.type === 'lay'));
    return lays[1].at - lays[0].at;
  };
  assert.ok(firstGap('rapide') < firstGap('normal') && firstGap('normal') < firstGap('lent'));
  assert.ok(!Object.keys(F).some(name => /seeder.*(strike|damage|hit)|(strike|damage|hit).*seeder/i.test(name)), 'aucune API ne blesse le Semeur');
  const sim = newSim([]), state = F.createInfestationV1({}, 11, worldOf(sim), R), before = JSON.stringify(state.seeder);
  for (const kind of ['egg', 'parasite', 'creature']) F.infestationStrikeV1(state, {kind, id: 'semeur'}, 9999, R);
  assert.equal(JSON.stringify(state.seeder), before);
});

test('Semeur : lieux de ponte pondérés par le passage d\'hôtes', () => {
  let laid = 0, sites = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const sim = newSim([], {x: 20, z: 200}); sim.hunter.alive = false;
    const state = F.createInfestationV1({seederPace: 'rapide'}, seed * 7919, worldOf(sim), R);
    for (let t = 0; t < 4 * 3600 && state.seeder.phase !== 'gone'; t += 0.5) for (const event of tick(state, sim, null, 0.5)) if (event.type === 'lay') { laid += traffic(event.x, event.z); sites++; }
  }
  let ground = 0, cells = 0;
  for (let x = 5; x < SIZE; x += 10) for (let z = 5; z < SIZE; z += 10) if (!blocked(x, z) && !deepWater(x, z)) { ground += traffic(x, z); cells++; }
  assert.ok(sites > 60);
  assert.ok(laid / sites > 1.3 * ground / cells, 'passage moyen aux pontes ' + (laid / sites).toFixed(2) + ' contre ' + (ground / cells).toFixed(2) + ' sur l\'île');
});

test('grand pas de temps : découpé, même issue qu\'à petits pas pour le Semeur', () => {
  const lays = dt => {
    const sim = newSim([], {x: 20, z: 200}); sim.hunter.alive = false;
    const state = F.createInfestationV1({}, 31, worldOf(sim), R), log = [];
    for (let t = 0; t < 2400; t += dt) log.push(...F.stepInfestationV1(state, dt, worldOf(sim), R));
    return log.filter(item => item.type === 'lay').map(item => [item.count, Math.round(item.x), Math.round(item.z)]);
  };
  assert.deepEqual(lays(60), lays(0.5));
  assert.ok(lays(60).length >= 5);
});

/* ---------- Simulation longue accélérée avec joueur scripté. ---------- */
const LONG = 6 * 3600;
function play(script, settings, seed) {
  const sim = newSim(), state = F.createInfestationV1({islandId: 'essai', ...settings}, seed, worldOf(sim), R);
  const log = run(state, sim, script, LONG);
  return {sim, state, log};
}

test('simulation longue : le purgeur atteint la victoire', () => {
  const {state, sim, log} = play(purger, {difficulty: 'chasseur'}, 20261213);
  assert.deepEqual(state.outcome && [state.outcome.result, state.outcome.reason], ['victoire', 'purge'], 'issue à ' + Math.round(state.time) + ' s');
  assert.equal(state.seeder.phase, 'gone'); assert.equal(F.infestationLivingCountV1(state).total, 0);
  assert.equal(state.stats.eggsLaid, R.difficulty.levels.chasseur.reserveEggs);
  assert.ok(state.stats.eggsDestroyed > 0 && state.stats.honor > 0);
  const seen = new Set(types(log));
  for (const type of ['capsule', 'landing', 'lay', 'seeder-empty', 'seeder-gone', 'egg-destroyed', 'outcome']) assert.ok(seen.has(type), 'événement ' + type);
  // Aucun enfant, insecte, être minuscule ou oiseau haut n'a jamais été pris ni blessé.
  for (const event of log) if (event.hostId) assert.ok(!FORBIDDEN.has(sim.hosts.find(item => item.id === event.hostId).species), event.type + ' sur ' + event.hostId);
  for (const item of sim.hosts) if (FORBIDDEN.has(item.species)) assert.equal(item.alive, true, item.species + ' intact');
  assert.equal(log.at(-1).text, R.end.reasons.purge);
});

test('simulation longue : l\'île vit sa contagion (prises, naissances, mues) quand le chasseur tarde', () => {
  // Le chasseur n'entre en chasse qu'après une demi-heure : le cycle complet se déroule, puis il purge.
  const late = (state, sim, dt) => state.time < 1800 ? [] : purger(state, sim, dt);
  const sim = newSim(); sim.hunter.x = 20; sim.hunter.z = 200;
  const state = F.createInfestationV1({difficulty: 'apprenti', seederPace: 'rapide'}, 99, worldOf(sim), R), log = run(state, sim, late, LONG), seen = new Set(types(log));
  for (const type of ['egg-open', 'hatch', 'signal', 'latch', 'birth', 'molt', 'creature-dead']) assert.ok(seen.has(type), 'événement ' + type);
  for (const event of log) if (event.hostId) assert.ok(!FORBIDDEN.has(sim.hosts.find(item => item.id === event.hostId).species), event.type + ' sur ' + event.hostId);
  assert.deepEqual(state.outcome && [state.outcome.result, state.outcome.reason], ['victoire', 'purge'], 'issue à ' + Math.round(state.time) + ' s');
});

test('simulation longue : l\'imprudent atteint la défaite', () => {
  const {state, log} = play(careless, {difficulty: 'apprenti'}, 20261213);
  assert.deepEqual(state.outcome && [state.outcome.result, state.outcome.reason], ['defaite', 'chasseur-eclos']);
  assert.deepEqual(types(log).filter(type => type.startsWith('hunter-')), ['hunter-grabbed', 'hunter-implanted']);
});

test('sauvegarde → reprise : même suite, même résultat', () => {
  for (const [script, settings, seed, saveAt] of [[purger, {difficulty: 'chasseur'}, 20261213, 500], [careless, {difficulty: 'apprenti'}, 5, 150]]) {
    const sim = newSim(), state = F.createInfestationV1(settings, seed, worldOf(sim), R);
    run(state, sim, script, saveAt);
    assert.equal(state.outcome, null, 'la partie est en cours au moment de sauver');
    const text = F.serializeInfestationV1(state), worldCopy = structuredClone(sim);
    assert.deepEqual(JSON.parse(text), state, 'l\'état est du JSON pur');
    const resumed = F.restoreInfestationV1(text);
    assert.notEqual(resumed, state);
    const tail = run(state, sim, script, LONG), tailResumed = run(resumed, worldCopy, script, LONG);
    assert.ok(state.outcome, 'la partie se termine');
    assert.ok(tail.length >= 2, 'la suite contient des événements');
    assert.deepEqual(tailResumed, tail, 'mêmes événements après reprise');
    assert.equal(F.serializeInfestationV1(resumed), F.serializeInfestationV1(state), 'même état final');
    assert.deepEqual(worldCopy, sim);
  }
  assert.throws(() => F.restoreInfestationV1('{"version":2}'), /sauvegarde illisible/);
  assert.throws(() => F.restoreInfestationV1('null'), /sauvegarde illisible/);
  const broken = F.createInfestationV1({}, 1, worldOf(newSim()), R); broken.time = NaN;
  assert.throws(() => F.serializeInfestationV1(broken), /non finie/);
});

test('même graine, même partie ; autre graine, autre partie', () => {
  const a = play(purger, {}, 808), b = play(purger, {}, 808), c = play(purger, {}, 809);
  assert.deepEqual(a.log, b.log);
  assert.notDeepEqual(a.log.filter(item => item.type === 'lay'), c.log.filter(item => item.type === 'lay'));
});
