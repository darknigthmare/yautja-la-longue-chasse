/** The Isles V1 · Chasse inversée in the cities: Calder (the docks) and Dustwater (MODE_THE_ISLES section 15.2, step 6).
 * Same engine and same data file as the other maps; a city adds the optional `city` rule, which runs the people and the
 * five-level alert of the archipelago (islesPeopleV1, `people` of islesLivingWorldV1.json) inside the match.
 * The four earlier maps retain their content and deterministic replays. V3 localises enemy shots;
 * the intentional combat-only digest migration is audited against 338ffbe9115c41ee667c5ebb62f08b7e0ca78757
 * in production/biomask-lifecycle-v3/isles/contact-digests/comparison.json. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesPathV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntMapsV1";
export * from "./app/game/isles/islesLabelLayoutV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const tuning = await json('app/game/data/islesTuningV1.json');
const base = await json('app/game/data/islesReverseHuntV1.json');
const file = await json('app/game/data/islesReverseHuntMapsV1.json');
const people = (await json('app/game/data/islesLivingWorldV1.json')).people;
const T = {movement: tuning.movement, cloak: tuning.cloak, people};
const DT = 0.05;
const idle = {...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false};
const CITIES = ['calder', 'dustwater'];

const games = {};
for (const id of file.order) {
  const def = file.maps[id];
  const map = R.parseIslesMapV1(await json('app/game/data/' + def.mapData + '.json'), tuning.tileMeters);
  const rules = R.reverseMapRulesV1(base, def);
  games[id] = {def, map, rules,
    create: (seed, size) => R.createReverseHuntV1(map, rules, T, seed, size),
    step: (state, input = idle, seconds = DT) => { for (let i = 0; i < Math.round(seconds / DT); i++) R.stepReverseHuntV1(state, input, map, rules, T, DT); return state; }};
}
/** Stands the hunter on a tile, still and uncloaked, facing +z. */
function place(game, state, tile, more = {}) {
  const at = R.tileCenterV1(game.map, tile[0], tile[1]);
  Object.assign(state.yautja.actor, {x: at.x, z: at.z, y: Math.max(0, R.heightAtV1(game.map, tile[0], tile[1])), vx: 0, vz: 0, vy: 0, grounded: true, cloaked: false,
    running: false, swimming: false, wading: false, revealSeconds: 0, facing: 0, ...more});
}
/** Sends the team back to its arrival, out of the scene under test. */
function park(game, state) {
  const arrival = R.markerV1(game.map, 'humanArrival', state.arrival ?? 0);
  for (const h of state.humans) Object.assign(h, {x: arrival.x, z: arrival.z, path: [], pathTarget: ''});
}
/** Puts one person of the people module on a tile (a witness, a policeman). */
function person(game, state, id, type, tile) {
  const at = R.tileCenterV1(game.map, tile[0], tile[1]);
  state.city.people = R.islesPeopleSpawnNamedV1(state.city.people, people, R.reverseCityWorldV1(game.map, game.rules.city), {id, type, x: at.x, z: at.z});
  return state.city.people.people.find(p => p.id === id);
}
/** First open street tile from which `run` tiles straight towards +z are open street too, far from the team's entries. */
function openStreet(game, run = 6) {
  const {map} = game;
  for (let z = 10; z < map.depth - run; z++) for (let x = 4; x < map.width - 4; x++) {
    let ok = true;
    for (let k = 0; k <= run && ok; k++) for (let dx = -1; dx <= 1; dx++) if (R.kindAtV1(map, x + dx, z + k) !== 'road' || R.heightAtV1(map, x + dx, z + k) !== 0) ok = false;
    if (ok && map.markers.humanArrival.every(([ax, az]) => Math.hypot(ax - x, az - z) > 25)) return [x, z];
  }
  throw new Error('pas de rue droite sur ' + game.def.id);
}
/** Clears the people the cells put around the hunter, so that a test speaks of its own witnesses. */
const emptyStreets = state => { state.city.people = {...state.city.people, people: [], settled: true, scanTimer: 1e9}; };

test('the four established maps retain deterministic replays and their content boundaries after localised shots', () => {
  const frozen = {
    verdant: ['fa026a0a213d7d8f', 'd93f63809427585c', '6c21ca6ae60e4f1d'],
    tallgrass: ['fa874a032e47446e', 'c3808de2cc5ffa5f', '7a5c04963c741756'],
    saltmarsh: ['c42f8d49b94794cf', '4b30560bedd770a8', '685f721a887cb22e'],
    hollowpine: ['a3e50c73619d66aa', '9337a937c9c5fd81', '1abdd59009e71b68'],
  };
  for (const [id, digests] of Object.entries(frozen)) {
    const game = games[id], plain = {movement: tuning.movement, cloak: tuning.cloak};
    [3, 77, 2026].forEach((seed, n) => {
      const replay = () => {
        const s = R.createReverseHuntV1(game.map, game.rules, plain, seed);
        for (let i = 0; i < 20 * 240; i++) {
          const phase = Math.floor(i * DT / 8) % 4;
          R.stepReverseHuntV1(s, {...R.NO_MOVE_INPUT_V1, moveX: [1, 0, -1, 0][phase], moveZ: [0, 1, 0, -1][phase], run: phase === 1, cloak: i === 40, jump: false,
            strike: i % 30 === 0, plasma: i % 97 === 0, trophyHeld: false, selfDestruct: false, acceptDuel: false}, game.map, game.rules, plain, DT);
        }
        return s;
      };
      const s = replay();
      assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex').slice(0, 16), digests[n], id + ' graine ' + seed);
      assert.deepEqual(replay(), s, id + ' : rejouer la même graine reproduit exactement l’état');
      assert.ok(!('city' in s) && !('arrival' in s), id + ' : ni ville ni entrée tirée');
    });
  }
});

test('the chooser adds Calder and Dustwater with the pieces, spots, entries and extraction of the mission sheets', () => {
  assert.deepEqual(file.order, ['verdant', 'tallgrass', 'saltmarsh', 'hollowpine', 'calder', 'dustwater']);
  const expected = {
    calder: {title: /Calder — Les docks/, pieces: [/badge du port/, /clé de (la )?vedette/, /radio/], vehicle: /vedette/, entries: [/marché/, /conteneurs/]},
    dustwater: {title: /Dustwater — Le train/, pieces: [/aiguillage/, /clé de la locomotive/, /radio du shérif/], vehicle: /train de minerai/, entries: [/rue principale/, /motel/]},
  };
  for (const id of CITIES) {
    const {def, rules, map} = games[id], want = expected[id];
    assert.match(def.title, want.title);
    want.pieces.forEach((pattern, i) => assert.match(rules.pieces[i].name, pattern));
    assert.match(R.reverseLabelsV1(rules).vehicle, want.vehicle);
    assert.equal(map.markers.humanArrival.length, 2, id + ' : deux entrées');
    want.entries.forEach((pattern, i) => assert.match(rules.labels.arrivals[i], pattern));
    assert.deepEqual(R.validateReverseMapV1(map, rules), [], id);
    for (const piece of rules.pieces) assert.equal(map.markers[piece.marker].length, 3);
  }
});

test('the seed picks one of the two entries; the team starts there and the journal says which', () => {
  for (const id of CITIES) {
    const game = games[id], seen = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const s = game.create(seed);
      seen.add(s.arrival);
      const at = R.markerV1(game.map, 'humanArrival', s.arrival);
      for (const h of s.humans) assert.ok(Math.hypot(h.x - at.x, h.z - at.z) < 8, id + ' : ' + h.name + ' près de son entrée');
      assert.ok(s.log[0].text.startsWith(game.rules.labels.arrivals[s.arrival]));
    }
    assert.deepEqual([...seen].sort(), [0, 1], id);
  }
});

test('cities are not the wild maps: buildings to climb, streets that cut the view, no beast, the docks at night', () => {
  for (const id of CITIES) {
    const {map, rules} = games[id];
    let tall = 0, street = 0;
    for (let z = 0; z < map.depth; z++) for (let x = 0; x < map.width; x++) {
      const kind = R.kindAtV1(map, x, z), h = R.heightAtV1(map, x, z);
      if (['building', 'roof', 'wall'].includes(kind) && h >= 3.5) tall++;
      if (kind === 'road' || kind === 'rail') street++;
    }
    assert.ok(tall / (map.width * map.depth) > 0.12, id + ' : bâti ' + tall);
    assert.ok(street / (map.width * map.depth) > 0.08, id + ' : rues ' + street);
    assert.equal(rules.wildlife.count, 0);
    assert.equal(rules.yautja.strikeHeight, 1.5);
  }
  // Calder is tall and dense, Dustwater low (section 7.5: « bas et horizontal, à l'opposé de Calder »).
  const top = id => { const {map} = games[id]; let best = 0; for (let i = 0; i < map.width * map.depth; i++) if (map.kinds[i] !== 'pillar') best = Math.max(best, map.heights[i]); return best; };
  assert.ok(top('calder') >= 16 && top('dustwater') <= 8, top('calder') + ' / ' + top('dustwater'));
  for (let seed = 1; seed <= 8; seed++) assert.equal(games.calder.create(seed).night, true, 'les docks de nuit');
  for (const id of ['verdant', 'tallgrass', 'saltmarsh', 'hollowpine']) assert.equal(games[id].rules.city, undefined);
});

test('the city alert is the one of the archipelago: five levels, police at 1 and 2, tactical unit at 3, army at 4, ARGOS at 5', () => {
  const game = games.calder, s = game.create(5);
  assert.equal(s.city.people.alert.level, 0);
  assert.equal(people.alert.max, 5);
  const street = openStreet(game);
  place(game, s, street); park(game, s); emptyStreets(s);
  const reached = {};
  for (let level = 1; level <= 5; level++) {
    s.city.people = R.islesPeopleTrespassV1(s.city.people, people, level, s.yautja.actor.x, s.yautja.actor.z);
    s.yautja.health = 1e6;
    game.step(s, idle, 0.2);
    reached[level] = s.city.people.people.filter(p => p.responder).map(p => p.type);
    assert.equal(s.city.people.alert.level, level);
    assert.ok(s.log.some(l => l.text.startsWith('Alerte ' + level + ' à Old Harbor')), 'journal du niveau ' + level);
  }
  const has = (level, type) => reached[level].includes(type);
  assert.ok(has(1, 'policier') && has(2, 'chien') && has(3, 'swat') && has(4, 'militaire') && has(5, 'argos'), JSON.stringify(reached));
});

test('a civilian who watches the hunter from beyond the panic range calls the police after 3 s: alert 1, and the team learns where he is', () => {
  for (const id of CITIES) {
    const game = games[id];
    // Dustwater by day (its night is dark: only the armed call); Calder is always at night, under its neons.
    let seed = 9; while (id === 'dustwater' && game.create(seed).night) seed++;
    const s = game.create(seed);
    const street = openStreet(game, 9);
    place(game, s, [street[0], street[1] + 8]); park(game, s); emptyStreets(s);
    s.known = null;
    person(game, s, 'temoin', 'citadin', street);
    game.step(s, idle, 1);
    assert.equal(s.city.people.alert.level, 0, id + ' : pas encore d’appel');
    game.step(s, idle, 3);
    assert.equal(s.city.people.alert.level, 1, id);
    assert.ok(s.known && Math.hypot(s.known.x - s.yautja.actor.x, s.known.z - s.yautja.actor.z) < 4 && s.known.marked > s.time, id + ' : position transmise');
    game.step(s, idle, 0.5);
    assert.ok(s.city.people.people.some(p => p.responder && p.type === 'policier'), id + ' : police en route');
  }
});

test('cloaked and still, the hunter is not reported by a civilian at 16 m', () => {
  const game = games.calder, s = game.create(9);
  const street = openStreet(game, 9);
  place(game, s, [street[0], street[1] + 8], {cloaked: true}); park(game, s); emptyStreets(s);
  person(game, s, 'temoin', 'citadin', street);
  game.step(s, {...idle, cloak: false}, 6);
  assert.equal(s.city.people.alert.level, 0);
});

test('a building cuts the view of the street: a witness behind a block does not report', () => {
  const game = games.calder, s = game.create(9), {map} = game;
  // The warehouse block B (9 m) of the quay: the witness south of it, the hunter north of it, in line.
  let pick = null;
  for (let x = 4; x < map.width - 4 && !pick; x++) for (let z = 4; z < map.depth - 20 && !pick; z++) {
    if (R.kindAtV1(map, x, z) !== 'road' || R.kindAtV1(map, x, z + 1) !== 'building') continue;
    let k = z + 1; while (R.kindAtV1(map, x, k) === 'building') k++;
    if (k - z > 4 && k - z < 13 && R.kindAtV1(map, x, k) === 'road') pick = {hunter: [x, z], witness: [x, k]};
  }
  assert.ok(pick, 'un bloc entre deux rues');
  place(game, s, pick.hunter); park(game, s); emptyStreets(s);
  const w = person(game, s, 'temoin', 'citadin', pick.witness);
  w.yaw = Math.PI; // facing north, towards the block and the hunter behind it
  game.step(s, idle, 6);
  assert.equal(s.city.people.alert.level, 0);
});

test('killing an unarmed civilian is the fault of the code: honour −100 and two alert levels; the match goes on', () => {
  const game = games.dustwater, s = game.create(4);
  const street = openStreet(game);
  place(game, s, street); park(game, s); emptyStreets(s);
  person(game, s, 'passant', 'citadin', [street[0], street[1] + 1]);
  for (let i = 0; i < 6 && !s.city.people.people.find(p => p.id === 'passant').dead; i++) {
    place(game, s, street, {facing: 0});
    const p = s.city.people.people.find(q => q.id === 'passant');
    Object.assign(p, {x: s.yautja.actor.x, z: s.yautja.actor.z + 1.2});
    game.step(s, {...idle, strike: true}, DT); game.step(s, idle, 0.8);
  }
  assert.ok(s.city.people.people.find(p => p.id === 'passant').dead);
  assert.equal(s.yautja.honor, people.code.faultHonor);
  assert.ok(s.city.people.alert.level >= people.code.faultAlert);
  assert.equal(s.city.faults, 1);
  assert.equal(s.outcome, null);
});

test('police fire hurts the hunter; an armed policeman brought down gives the honour of his type', () => {
  const game = games.calder, s = game.create(6);
  const street = openStreet(game);
  place(game, s, [street[0], street[1] + 5]); park(game, s); emptyStreets(s);
  person(game, s, 'agent', 'policier', street);
  const before = s.yautja.health;
  game.step(s, idle, 15);
  assert.ok(s.yautja.health < before, 'touché par la police');
  emptyStreets(s);
  place(game, s, street);
  const cop = person(game, s, 'agent2', 'policier', [street[0], street[1] + 1]);
  const honor = s.yautja.honor;
  for (let i = 0; i < 10 && !s.city.people.people.find(p => p.id === 'agent2').dead; i++) {
    place(game, s, street, {facing: 0});
    Object.assign(s.city.people.people.find(q => q.id === 'agent2'), {x: s.yautja.actor.x, z: s.yautja.actor.z + 1.2});
    game.step(s, {...idle, strike: true}, DT); game.step(s, idle, 0.8);
  }
  assert.ok(cop && s.city.people.people.find(p => p.id === 'agent2').dead);
  assert.ok(s.yautja.honor - honor >= people.types.policier.honor, 'honneur ' + (s.yautja.honor - honor));
});

test('verticality: from a roof the blades do not reach a human in the street below; he does not see a hunter back from the edge', () => {
  const game = games.dustwater, s = game.create(4), {map} = game;
  // A flat roof of the main street (4.5 m), the street tile at its foot.
  let roof = null, foot = null;
  for (let x = 8; x < 80 && !roof; x++) if (R.kindAtV1(map, x, 43) === 'wall' && R.kindAtV1(map, x, 40) === 'wall' && R.kindAtV1(map, x, 45) === 'road') { roof = [x, 42]; foot = [x, 45]; }
  assert.ok(roof);
  place(game, s, roof, {facing: 0}); emptyStreets(s);
  const h = s.humans[0];
  park(game, s);
  const at = R.tileCenterV1(map, ...foot);
  Object.assign(h, {x: at.x, z: at.z, facing: Math.PI, path: [], pathTarget: 'stay'});
  const health = h.health;
  s.yautja.actor.y = R.heightAtV1(map, ...roof);
  Object.assign(h, {x: s.yautja.actor.x, z: s.yautja.actor.z + 2});
  game.step(s, {...idle, strike: true}, DT);
  assert.equal(h.health, health, 'hors de portée des lames');
  Object.assign(h, {x: at.x, z: at.z});
  const back = R.tileCenterV1(map, roof[0], 38);
  Object.assign(s.yautja.actor, {x: back.x, z: back.z, y: R.heightAtV1(map, roof[0], 38)});
  assert.equal(R.reverseSeesHunterV1(s, map, game.rules, h), false);
});

test('left alone at night on the docks, the team searches, calls from the quay and the match ends', () => {
  const game = games.calder, s = game.create(11);
  // The hunter waits cloaked on a roof, out of everybody's sight.
  let roof = null;
  for (let z = 70; z < 80 && !roof; z++) for (let x = 80; x < 94 && !roof; x++) if (R.heightAtV1(game.map, x, z) >= 16) roof = [x, z];
  place(game, s, roof, {cloaked: true});
  for (let t = 0; t < 900 && !s.outcome; t += 5) { game.step(s, {...idle, cloak: false}, 5); s.yautja.actor.cloakEnergy = tuning.cloak.capacity; s.yautja.actor.cloaked = true; }
  assert.ok(s.pieces.every(p => p.found), 'les trois pièces trouvées');
  assert.ok(s.outcome && s.outcome.winner === 'humans', JSON.stringify(s.outcome) + ' ' + s.log.slice(-4).map(l => l.text).join(' | '));
});

test('name labels: two labels at the same place are pulled apart, and none is left under the top bar', () => {
  const options = {top: 70, height: 20, charWidth: 6.2, padding: 14, gap: 2, maxShift: 120};
  const labels = [{text: 'Okafor · Pisteur', x: 400, y: 300}, {text: 'Lindqvist · Tireur', x: 410, y: 304}, {text: 'Ramos · Radio', x: 300, y: 30}];
  const out = R.spreadLabelsV1(labels, options);
  assert.equal(out.length, 3);
  assert.ok(Math.abs(out[0].y - out[1].y) >= options.height, 'superposées : ' + out[0].y + ' / ' + out[1].y);
  assert.ok(out.every(label => label.y >= options.top), 'sous la barre : ' + out.map(label => label.y));
  assert.equal(out[2].text, 'Ramos · Radio');
  // Far apart labels do not move.
  const apart = R.spreadLabelsV1([{text: 'A', x: 100, y: 300}, {text: 'B', x: 600, y: 300}], options);
  assert.deepEqual(apart.map(label => label.y), [300, 300]);
});
