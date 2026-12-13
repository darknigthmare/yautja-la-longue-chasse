/** The Isles · Chasse inversée on Frost Isle, Gull Pier and Ashgrove (ISLES_FICHES_MISSIONS section 5; decision of
 * 13 December 2026). The engine (islesReverseHuntV1) plays the three new maps unchanged; the hazards of each island
 * (cold, mirrors, contamination) are stepped over it by islesReverseHuntV2Maps. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntMapsV1";
export * from "./app/game/isles/islesReverseHuntV2Maps";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const tuning = await json('app/game/data/islesTuningV1.json');
const base = await json('app/game/data/islesReverseHuntV1.json');
const first = await json('app/game/data/islesReverseHuntMapsV1.json');
const added = await json('app/game/data/islesReverseHuntV2Maps.json');
const T = {movement: tuning.movement, cloak: tuning.cloak};
const DT = 0.05;
const idle = {...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false};
const NEW_MAPS = ['frostisle', 'gullpier', 'ashgrove'];

const games = {};
for (const id of NEW_MAPS) {
  const def = added.maps[id];
  const map = R.parseIslesMapV1(await json('app/game/data/' + def.mapData + '.json'), tuning.tileMeters);
  const rules = R.reverseMapRulesV1(base, def);
  games[id] = {def, map, rules, hazards: R.reverseMapHazardsV2(def), create: (seed, size) => R.createReverseHuntV1(map, rules, T, seed, size)};
}
const share = (map, pick) => { let n = 0; for (let z = 0; z < map.depth; z++) for (let x = 0; x < map.width; x++) if (pick(R.kindAtV1(map, x, z), R.heightAtV1(map, x, z))) n++; return n / (map.width * map.depth); };
const metres = (map, a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Puts a body on the centre of a tile. */
const put = (map, body, tile) => Object.assign(body, R.tileCenterV1(map, tile[0], tile[1]));
/** Steps the hazards alone for some seconds. */
const wait = (game, hazards, state, seconds) => { const all = []; for (let i = 0; i < Math.round(seconds / DT); i++) all.push(...R.stepReverseHazardsV2(hazards, state, game.map, game.hazards, DT)); return all; };

test('the chooser has nine maps: the six of the first file untouched, then Frost Isle, Gull Pier and Ashgrove', () => {
  const all = R.reverseMapsWithV2(first, added);
  assert.deepEqual(all.order, [...first.order, ...NEW_MAPS]);
  for (const id of first.order) assert.deepEqual(all.maps[id], first.maps[id], id);
  assert.equal(R.reverseMapListV1(all).length, 9);
  assert.equal(R.reverseMapDefV1(all, 'gullpier').title, 'Gull Pier — De nuit');
  assert.deepEqual(R.reverseMapHazardsV2(first.maps.verdant), {}, 'une carte du premier fichier n’a pas de particularité ajoutée');
});

test('each map has the pieces and the extraction of the mission sheets, three spots per piece', () => {
  const expected = {
    frostisle: {pieces: [/carburant/, /balise/, /carte/], vehicle: /avion de la station/},
    gullpier: {pieces: [/jeton/, /fusible/, /radio du gardien/], vehicle: /bateau/},
    ashgrove: {pieces: [/code/, /batterie/, /fusées/], vehicle: /hélicoptère/},
  };
  for (const id of NEW_MAPS) {
    const {rules, map, def} = games[id];
    assert.equal(rules.pieces.length, 3);
    rules.pieces.forEach((piece, i) => {
      assert.match(piece.name, expected[id].pieces[i], id + ' pièce ' + (i + 1));
      assert.equal(map.markers[piece.marker].length, 3, id + ' : 3 positions pour ' + piece.name);
    });
    assert.match(rules.labels.vehicle, expected[id].vehicle);
    assert.ok(def.title && def.summary && def.particularity && def.source, id + ' : textes du choix de carte');
    assert.equal(rules.teamSize, base.teamSize); assert.equal(rules.durationSeconds, base.durationSeconds);
    assert.equal(map.width, 96); assert.equal(map.depth, 96);
  }
});

test('each map passes the validation of the engine: markers, spots reachable on foot from both entries', () => {
  for (const id of NEW_MAPS) {
    const {map, rules} = games[id];
    assert.deepEqual(R.validateReverseMapV1(map, rules), [], id);
    assert.equal(map.markers.humanArrival.length, 2, id + ' : deux entrées');
    assert.equal(rules.labels.arrivals.length, 2);
    const drop = R.markerV1(map, 'yautjaDrop');
    for (const index of [0, 1]) assert.ok(metres(map, R.markerV1(map, 'humanArrival', index), drop) > 80, id + ' : le chasseur se pose loin de l’entrée ' + (index + 1));
  }
});

test('the committed tile maps are what the build script writes', () => {
  execFileSync(process.execPath, ['scripts/build-isles-reverse-hunt-v2-maps.mjs', '--check'], {stdio: 'pipe'});
});

test('the three grounds differ: snow and glacier, a pier over the sea, a burnt town inside a wall', () => {
  const frost = games.frostisle.map, pier = games.gullpier.map, ruins = games.ashgrove.map;
  const land = map => share(map, k => k !== 'water');
  assert.ok(share(frost, k => k === 'snow') / land(frost) > 0.5, 'Frost Isle : plus de la moitié des terres sous la neige');
  assert.ok(share(frost, k => R.isTreeKindV1(k)) === 0, 'Frost Isle : aucun arbre');
  assert.ok(share(frost, k => k === 'ford') > 0, 'Frost Isle : crevasses noyées');
  assert.ok(share(pier, k => k === 'water') > 0.5, 'Gull Pier : la mer sur plus de la moitié de la carte');
  assert.ok(share(pier, (k, h) => k === 'road' && h === 0.5) > 0.15, 'Gull Pier : le platelage du ponton');
  assert.ok(share(pier, (k, h) => k === 'rail' && h >= 6) > 0, 'Gull Pier : les rails des montagnes russes en hauteur');
  assert.ok(share(ruins, k => k === 'ruin' || k === 'building') > 0.2, 'Ashgrove : immeubles et ruines sur plus de 20 % de la carte');
  assert.ok(share(ruins, k => k === 'mud') > 0.05, 'Ashgrove : cendres');
  for (const game of Object.values(games)) assert.ok(!game.map.relief);
});

test('matches follow the island: required roles, beasts, weather', () => {
  const beasts = {frostisle: 2, gullpier: 0, ashgrove: 3};
  for (const id of NEW_MAPS) {
    const {rules, create} = games[id], entries = new Set(), fogs = new Set();
    for (let seed = 1; seed <= 40; seed++) {
      const state = create(seed), roles = state.humans.map(h => h.role);
      assert.equal(new Set(roles).size, 5, id + ' graine ' + seed);
      for (const role of rules.team.required) assert.ok(roles.includes(role), id + ' graine ' + seed + ' sans ' + role);
      assert.equal(state.wildlife.length, beasts[id], id + ' graine ' + seed);
      if (id === 'gullpier') { assert.equal(state.night, true, 'Gull Pier se joue de nuit'); assert.equal(state.fog, false); }
      if (id === 'frostisle') assert.equal(state.rain, false, 'pas de pluie sur Frost Isle');
      entries.add(state.arrival); fogs.add(state.fog);
    }
    assert.equal(entries.size, 2, id + ' : les deux entrées sortent au tirage');
    if (id !== 'gullpier') assert.equal(fogs.size, 2, id + ' : blizzard ou cendres certains jours seulement');
  }
  assert.match(games.frostisle.rules.labels.beast, /ours polaire/); assert.match(games.ashgrove.rules.labels.beast, /charognard/);
});

test('a whole match runs on each map with the hazards on: the team finds pieces and the match ends', () => {
  for (const id of NEW_MAPS) {
    const game = games[id], state = game.create(7), hazards = R.createReverseHazardsV2(state, game.hazards);
    const limit = Math.round((game.rules.durationSeconds + 30) / DT);
    for (let i = 0; i < limit && !state.outcome; i++) {
      R.stepReverseHuntV1(state, idle, game.map, game.rules, T, DT);
      R.stepReverseHazardsV2(hazards, state, game.map, game.hazards, DT);
    }
    assert.ok(state.outcome, id + ' : la partie se termine');
    assert.ok(state.pieces.some(piece => piece.found), id + ' : l’équipe trouve au moins une pièce');
    for (const h of state.humans) assert.ok(Number.isFinite(h.x) && Number.isFinite(h.z) && Number.isFinite(h.health), id);
    assert.ok(Number.isFinite(state.yautja.health));
  }
});

test('Frost Isle · warmth falls outside, twice as fast in a blizzard, comes back near a heated place; the cold weakens without killing', () => {
  const game = games.frostisle, cold = game.hazards.cold, state = game.create(3), hazards = R.createReverseHazardsV2(state, game.hazards);
  const human = state.humans[0], other = state.humans[1], far = [40, 40], heat = game.map.markers.heat[0];
  for (const h of state.humans) put(game.map, h, heat);
  put(game.map, state.yautja.actor, heat); put(game.map, human, far);
  state.fog = false;
  wait(game, hazards, state, 10);
  assert.ok(Math.abs(hazards.warmth[human.id] - (cold.max - 10 * cold.lossPerSecond)) < 1e-6, 'perte dehors');
  assert.equal(hazards.warmth[other.id], cold.max, 'au chaud près de la station');
  assert.equal(hazards.warmth[R.REVERSE_HAZARD_HUNTER_V2], cold.max);
  state.fog = true;
  const before = hazards.warmth[human.id];
  wait(game, hazards, state, 10);
  assert.ok(Math.abs(before - hazards.warmth[human.id] - 10 * cold.lossPerSecond * cold.blizzardFactor) < 1e-6, 'blizzard');
  put(game.map, state.yautja.actor, far);
  wait(game, hazards, state, 10);
  assert.ok(Math.abs(cold.max - hazards.warmth[R.REVERSE_HAZARD_HUNTER_V2] - 10 * cold.lossPerSecond * cold.blizzardFactor * cold.hunterLossFactor) < 1e-6, 'le chasseur perd plus vite');
  // Frozen: health wears down to the floor and stops there; the warning is given once.
  hazards.warmth[human.id] = 0.01; human.health = cold.floorHealth + 15;
  const events = wait(game, hazards, state, 60);
  assert.equal(human.health, cold.floorHealth); assert.equal(human.status, 'active');
  assert.equal(events.filter(e => e.kind === 'frozen' && e.id === human.id).length, 1);
  assert.ok(state.log.some(line => /gèle/.test(line.text)));
  hazards.warmth[R.REVERSE_HAZARD_HUNTER_V2] = 0; wait(game, hazards, state, 600);
  assert.equal(state.yautja.health, cold.hunterFloorHealth);
  // Back in shelter.
  put(game.map, human, heat); wait(game, hazards, state, 5);
  assert.ok(Math.abs(hazards.warmth[human.id] - 5 * cold.gainPerSecond) < 1e-6);
  const gauges = R.reverseHazardGaugesV2(hazards, game.hazards);
  assert.deepEqual(gauges.map(g => g.id), ['warmth']); assert.equal(gauges[0].alert, true); assert.equal(gauges[0].label, 'Chaleur');
});

test('Gull Pier · in the house of mirrors the cloak hides nothing', () => {
  const game = games.gullpier, state = game.create(3), hazards = R.createReverseHazardsV2(state, game.hazards), actor = state.yautja.actor;
  const [a, b] = game.map.markers['zone:mirrors'];
  let inside = null;
  for (let z = a[1]; z <= b[1] && !inside; z++) for (let x = a[0]; x <= b[0] && !inside; x++) if (R.isWalkableV1(game.map, x, z)) inside = [x, z];
  assert.ok(inside, 'la maison des miroirs a un sol où marcher');
  actor.cloaked = true; actor.revealSeconds = 0;
  assert.deepEqual(wait(game, hazards, state, 1), [], 'rien hors de la maison');
  assert.equal(actor.revealSeconds, 0); assert.equal(hazards.mirrored, false);
  put(game.map, actor, inside);
  const events = wait(game, hazards, state, 2);
  assert.equal(events.length, 1); assert.equal(events[0].kind, 'mirrors');
  assert.equal(actor.revealSeconds, game.hazards.mirrors.revealSeconds); assert.equal(hazards.mirrored, true);
  assert.equal(R.reverseInZoneV2(game.map, 'zone:mirrors', R.markerV1(game.map, 'yautjaDrop')), false);
  assert.deepEqual(hazards.warmth, {}); assert.deepEqual(hazards.exposure, {});
});

test('Ashgrove · contamination rises around ground zero for everyone, three times faster at its core, and falls away from it', () => {
  const game = games.ashgrove, dirt = game.hazards.contamination, state = game.create(3), hazards = R.createReverseHazardsV2(state, game.hazards);
  const zero = game.map.markers.groundZero[0], [core, ring, away] = state.humans;
  for (const h of state.humans) put(game.map, h, [3, 87]);
  put(game.map, state.yautja.actor, zero); put(game.map, core, zero); put(game.map, ring, [zero[0] + 15, zero[1]]);
  wait(game, hazards, state, 10);
  assert.ok(Math.abs(hazards.exposure[core.id] - 10 * dirt.gainPerSecond * dirt.coreFactor) < 1e-6);
  assert.ok(Math.abs(hazards.exposure[ring.id] - 10 * dirt.gainPerSecond) < 1e-6);
  assert.equal(hazards.exposure[away.id], 0);
  assert.ok(Math.abs(hazards.exposure[R.REVERSE_HAZARD_HUNTER_V2] - hazards.exposure[core.id]) < 1e-9, 'le chasseur est exposé comme les humains');
  core.health = 50;
  const events = wait(game, hazards, state, 60);
  assert.equal(hazards.exposure[core.id], dirt.max); assert.equal(core.health, dirt.floorHealth);
  assert.equal(state.yautja.health, Math.max(dirt.hunterFloorHealth, state.yautja.health));
  assert.equal(events.filter(e => e.kind === 'contaminated' && e.id === core.id).length, 1);
  put(game.map, core, [3, 87]); wait(game, hazards, state, 10);
  assert.ok(Math.abs(hazards.exposure[core.id] - (dirt.max - 10 * dirt.decayPerSecond)) < 1e-6);
});

test('the hazards stop with the match and leave the dead alone', () => {
  const game = games.frostisle, state = game.create(5), hazards = R.createReverseHazardsV2(state, game.hazards);
  state.humans[0].status = 'dead'; put(game.map, state.humans[0], [40, 40]);
  wait(game, hazards, state, 5);
  assert.equal(hazards.warmth[state.humans[0].id], game.hazards.cold.max, 'un mort ne perd plus de chaleur');
  state.outcome = {winner: 'yautja', kind: 'chasse', humanScore: 0, honor: 0, escaped: 0, alive: 0};
  const copy = structuredClone(hazards);
  assert.deepEqual(wait(game, hazards, state, 5), []); assert.deepEqual(hazards, copy);
});
