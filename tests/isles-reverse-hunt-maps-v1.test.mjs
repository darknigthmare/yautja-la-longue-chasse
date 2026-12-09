/** The Isles V1 · Chasse inversée on Tallgrass, Saltmarsh and Hollowpine (MODE_THE_ISLES section 15.2, step 5).
 * One engine (islesReverseHuntV1), one definition per map (islesReverseHuntMapsV1.json). Verdant must stay as it was. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesPathV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntMapsV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const tuning = await json('app/game/data/islesTuningV1.json');
const base = await json('app/game/data/islesReverseHuntV1.json');
const file = await json('app/game/data/islesReverseHuntMapsV1.json');
const T = {movement: tuning.movement, cloak: tuning.cloak};
const DT = 0.05;
const idle = {...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false};

/** Map, rules and helpers of one definition. */
const games = {};
for (const id of file.order) {
  const def = file.maps[id];
  const map = R.parseIslesMapV1(await json('app/game/data/' + def.mapData + '.json'), tuning.tileMeters);
  const rules = R.reverseMapRulesV1(base, def);
  games[id] = {def, map, rules,
    create: (seed, size) => R.createReverseHuntV1(map, rules, T, seed, size),
    step: (state, input = idle, seconds = DT) => { for (let i = 0; i < Math.round(seconds / DT); i++) R.stepReverseHuntV1(state, input, map, rules, T, DT); return state; },
    /** First tile of a kind at least `margin` tiles from every tile of another kind, scanning from the map centre outwards. */
    tileOf: (kind, margin = 0) => {
      const all = [];
      for (let z = 0; z < map.depth; z++) for (let x = 0; x < map.width; x++) if (R.kindAtV1(map, x, z) === kind) all.push([x, z]);
      const inner = all.filter(([x, z]) => { for (let dz = -margin; dz <= margin; dz++) for (let dx = -margin; dx <= margin; dx++) if (R.kindAtV1(map, x + dx, z + dz) !== kind) return false; return true; });
      assert.ok(inner.length, 'une tuile ' + kind + ' avec ' + margin + ' tuiles de marge sur ' + id);
      return inner.sort((a, b) => Math.hypot(a[0] - map.width / 2, a[1] - map.depth / 2) - Math.hypot(b[0] - map.width / 2, b[1] - map.depth / 2))[0];
    }};
}
const NEW_MAPS = ['tallgrass', 'saltmarsh', 'hollowpine'];
const share = (map, test) => { let n = 0; for (let z = 0; z < map.depth; z++) for (let x = 0; x < map.width; x++) if (test(R.kindAtV1(map, x, z), R.heightAtV1(map, x, z))) n++; return n / (map.width * map.depth); };
/** Stands the hunter on a tile, still and uncloaked. */
function place(game, state, tile, more = {}) {
  const at = R.tileCenterV1(game.map, tile[0], tile[1]);
  Object.assign(state.yautja.actor, {x: at.x, z: at.z, y: Math.max(0, R.heightAtV1(game.map, tile[0], tile[1])), vx: 0, vz: 0, vy: 0, grounded: true, cloaked: false, running: false,
    swimming: false, wading: false, revealSeconds: 0, ...more});
}
/** Moves every human but the listed ones to the arrival point, out of the scene under test. */
function park(game, state, keep = []) {
  const arrival = R.markerV1(game.map, 'humanArrival');
  for (const h of state.humans) if (!keep.includes(h)) Object.assign(h, {x: arrival.x, z: arrival.z, path: [], pathTarget: ''});
}

test('the chooser lists Verdant, Tallgrass, Saltmarsh and Hollowpine, with the pieces and the extraction of the plan (section 13.3)', () => {
  assert.deepEqual(file.order.slice(0, 4), ['verdant', 'tallgrass', 'saltmarsh', 'hollowpine']);
  const expected = {
    tallgrass: {pieces: [/clés/, /carburant/, /carte/], extraction: /avion de brousse/i},
    saltmarsh: {pieces: [/hélice/, /carburant/, /radio/], extraction: /hydroglisseur/i},
    hollowpine: {pieces: [/courant/, /clé/, /radio/], extraction: /téléphérique/i},
  };
  for (const id of NEW_MAPS) {
    const {rules, map, def} = games[id];
    assert.equal(rules.pieces.length, 3);
    rules.pieces.forEach((piece, i) => {
      assert.match(piece.name, expected[id].pieces[i], id + ' pièce ' + (i + 1));
      assert.equal(map.markers[piece.marker].length, 3, id + ' : 3 positions pour ' + piece.name);
    });
    assert.match(rules.labels.vehicle, expected[id].extraction);
    assert.ok(def.title && def.summary && def.particularity, id + ' a un titre et un texte pour le choix de carte');
    assert.equal(rules.teamSize, 5, '5 humains par défaut');
    assert.equal(rules.durationSeconds, 900, '15 minutes');
  }
});

test('Verdant keeps the rules of islesReverseHuntV1.json exactly', () => {
  assert.deepEqual(games.verdant.rules, base);
  assert.equal(games.verdant.def.mapData, 'islesMapVerdantV1');
});

test('each definition and its map pass the validation: markers, 3 spots per piece, every spot reachable on foot from the arrival', () => {
  for (const id of file.order) assert.deepEqual(R.validateReverseMapV1(games[id].map, games[id].rules), [], id);
  const broken = {...games.tallgrass.rules, pieces: [{id: 'x', name: 'x', marker: 'piece:absent'}]};
  assert.ok(R.validateReverseMapV1(games.tallgrass.map, broken).length > 0, 'une pièce sans repère est signalée');
});

test('the hunter lands far from the team on every new map', () => {
  for (const id of NEW_MAPS) {
    const {map} = games[id];
    const d = Math.hypot(R.markerV1(map, 'humanArrival').x - R.markerV1(map, 'yautjaDrop').x, R.markerV1(map, 'humanArrival').z - R.markerV1(map, 'yautjaDrop').z);
    assert.ok(d > 80, id + ' : ' + d.toFixed(0) + ' m entre les deux arrivées');
  }
});

test('the three islands are not the same ground: open grass, flooded marsh, pine slopes', () => {
  const tall = games.tallgrass.map, salt = games.saltmarsh.map, pine = games.hollowpine.map;
  assert.ok(share(tall, k => k === 'crop') > 0.2, 'Tallgrass : herbes hautes sur plus de 20 % de la carte');
  assert.ok(share(tall, k => R.isTreeKindV1(k)) < 0.03, 'Tallgrass : presque pas d’arbres');
  const land = map => share(map, k => k !== 'water');
  assert.ok(share(salt, k => k === 'ford') / land(salt) > 0.3, 'Saltmarsh : plus de 30 % des terres sous l’eau à gué');
  assert.ok(share(pine, k => k === 'pine') / land(pine) > 0.2, 'Hollowpine : des pins sur plus de 20 % des terres');
  assert.ok(pine.relief && !tall.relief && !salt.relief && !games.verdant.map.relief, 'seule Hollowpine a du relief pour les humains');
  const levels = new Set();
  for (let z = 0; z < pine.depth; z++) for (let x = 0; x < pine.width; x++) if (R.kindAtV1(pine, x, z) === 'grass') levels.add(R.heightAtV1(pine, x, z));
  assert.ok(levels.size >= 3, 'Hollowpine : trois niveaux de sol au moins (' + [...levels] + ')');
});

test('the team follows the factions of the island: its required roles are in every match, one of each role at most', () => {
  for (const id of NEW_MAPS) {
    const {rules, create} = games[id];
    assert.ok(rules.team.required.length >= 1 && rules.team.required.length <= 3, id);
    const seen = new Set();
    for (let seed = 1; seed <= 40; seed++) {
      const roles = create(seed).humans.map(h => h.role);
      assert.equal(roles.length, 5);
      assert.equal(new Set(roles).size, 5, id + ' graine ' + seed);
      for (const role of rules.team.required) assert.ok(roles.includes(role), id + ' graine ' + seed + ' sans ' + role);
      seen.add([...roles].sort().join());
    }
    assert.ok(seen.size > 1, id + ' : les autres rôles changent d’une partie à l’autre');
  }
  assert.notDeepEqual(games.tallgrass.rules.team.required, games.saltmarsh.rules.team.required);
  assert.notDeepEqual(games.saltmarsh.rules.team.required, games.hollowpine.rules.team.required);
});

for (const [id, seeds] of [['tallgrass', [3, 5]], ['saltmarsh', [3, 5]], ['hollowpine', [3, 5]]]) {
  test(id + ': left alone, the AI team finds the 3 pieces, calls its extraction and leaves the island', () => {
    const game = games[id];
    for (const seed of seeds) {
      const state = game.create(seed);
      // The hunter stays where the ship dropped him, cloaked and still.
      let inbound = -1, landed = -1;
      while (!state.outcome && state.time < game.rules.durationSeconds + 1) {
        game.step(state, idle, 1);
        state.yautja.health = game.rules.yautja.health; // the beasts of the island leave this hunter alone
        if (inbound < 0 && state.extraction.phase === 'inbound') inbound = state.time;
        if (landed < 0 && state.extraction.phase === 'landed') landed = state.time;
      }
      const story = ' graine ' + seed + ' : ' + JSON.stringify(state.outcome) + ' ' + state.log.slice(-8).map(l => l.text).join(' | ');
      assert.ok(state.pieces.every(p => p.found), 'les trois pièces trouvées' + story);
      assert.ok(inbound > 0 && landed > inbound, 'appel puis arrivée' + story);
      assert.equal(state.outcome?.kind, 'fuite', story);
      assert.ok(state.outcome.escaped >= 1);
    }
  });

  test(id + ': the journal of a match never speaks of Verdant, its seaplane or its jaguars', () => {
    const game = games[id];
    const state = game.create(5);
    const lines = [];
    while (!state.outcome && state.time < game.rules.durationSeconds + 1) {
      game.step(state, idle, 1);
      state.yautja.health = game.rules.yautja.health;
      for (const line of state.log) if (!lines.includes(line.text)) lines.push(line.text);
    }
    for (const text of lines) assert.doesNotMatch(text, /hydravion|Verdant|jaguar|fleuve/i);
    assert.ok(lines.some(text => text.includes(game.def.island)), 'le journal nomme ' + game.def.island);
  });

  test(id + ': the match is deterministic for a seed and the same inputs', () => {
    const game = games[id];
    const run = () => {
      const s = game.create(99);
      for (let i = 0; i < 600; i++) R.stepReverseHuntV1(s, {...idle, moveX: Math.sin(i / 30), moveZ: 0.5, run: i % 50 < 25, strike: i % 40 === 0, plasma: i % 90 === 0}, game.map, game.rules, T, DT);
      return JSON.stringify(s);
    };
    assert.equal(run(), run());
  });
}

// ─── Tallgrass : herbes hautes ────────────────────────────────────────────────────────────────

test('Tallgrass: a still hunter in the tall grass is not seen from 12 m, uncloaked, in daylight; in the open he is', () => {
  const game = games.tallgrass, {map, rules} = game;
  const state = game.create(4);
  state.night = false; state.rain = false; state.fog = false; state.wildlife = []; state.herds = [];
  const grass = game.tileOf('crop', 4), open = game.tileOf('savanna', 4);
  const watcher = state.humans[0];
  park(game, state, [watcher]);
  const look = (tile, more) => {
    place(game, state, tile, more);
    const a = state.yautja.actor;
    Object.assign(watcher, {x: a.x, z: a.z - 12, facing: 0, seenAt: -1, path: [], pathTarget: '', fireTimer: 99});
    state.known = null;
    return R.reverseSeesHunterV1(state, map, rules, watcher);
  };
  assert.equal(look(open), true, 'à découvert, vu à 12 m');
  assert.equal(look(grass), false, 'immobile dans les herbes, pas vu à 12 m');
  assert.equal(look(grass, {running: true, vx: 0, vz: 8}), true, 'la course couche les herbes : vu');
  place(game, state, grass);
  Object.assign(watcher, {x: state.yautja.actor.x, z: state.yautja.actor.z - rules.cover.closeRange + 0.5, facing: 0});
  assert.equal(R.reverseSeesHunterV1(state, map, rules, watcher), true, 'de tout près, les herbes ne cachent plus');
});

test('Tallgrass: the hunter does not see a human in the tall grass either: no plasma lock without the thermal view', () => {
  const game = games.tallgrass, {map, rules} = game;
  const fire = thermal => {
    const state = game.create(4);
    state.wildlife = []; state.herds = [];
    const grass = game.tileOf('crop', 4);
    const target = state.humans[0];
    park(game, state, [target]);
    place(game, state, [grass[0], grass[1] - 5], {facing: 0});
    Object.assign(target, R.tileCenterV1(map, grass[0], grass[1]), {surrenderDecided: true, path: [], pathTarget: ''});
    const concealed = R.reverseHumanConcealedV1(state, map, rules, target);
    game.step(state, {...idle, plasma: true, thermal});
    return {concealed, health: target.health};
  };
  const blind = fire(false), masked = fire(true);
  assert.equal(blind.concealed, true, 'à 10 m dans les herbes, l’humain est caché');
  assert.equal(blind.health, rules.humanHealth, 'sans thermique, le plasma ne trouve pas sa cible');
  assert.equal(masked.health, rules.humanHealth - rules.yautja.plasmaDamage, 'avec la vue thermique du biomask, il la trouve');
  const near = game.create(4);
  near.herds = [];
  const grass = game.tileOf('crop', 4);
  place(game, near, [grass[0], grass[1] - 1]);
  Object.assign(near.humans[0], R.tileCenterV1(map, grass[0], grass[1]));
  assert.equal(R.reverseHumanConcealedV1(near, map, rules, near.humans[0]), false, 'à 2 m, il le voit');
});

test('Tallgrass: a herd that the running hunter scatters gives his position to the team; a walking, cloaked hunter passes', () => {
  const game = games.tallgrass, {rules} = game;
  assert.ok(rules.herds.count >= 2);
  const near = (running, cloaked) => {
    const state = game.create(6);
    state.wildlife = [];
    assert.equal(state.herds.length, rules.herds.count);
    const herd = state.herds[0];
    park(game, state);
    const [tx, tz] = R.tileAtV1(game.map, herd.x + rules.herds.fleeRange - 4, herd.z);
    place(game, state, R.nearestWalkableV1(game.map, tx, tz), {running, cloaked, vx: running ? 8 : 0});
    state.known = null;
    game.step(state, {...idle, run: running, moveX: running ? -1 : 0}, 0.5);
    return {known: state.known, fled: state.herds[0].fleeing > 0, log: state.log.map(l => l.text).join(' ')};
  };
  const loud = near(true, false), quiet = near(false, true);
  assert.ok(loud.fled && loud.known, 'le troupeau fuit et l’équipe sait où est le chasseur');
  assert.match(loud.log, /troupeau/i);
  assert.ok(!quiet.fled && !quiet.known, 'immobile et camouflé, le troupeau ne bouge pas');
});

// ─── Saltmarsh : brouillard, eau, alligators ──────────────────────────────────────────────────

test('Saltmarsh: the morning fog shortens what humans see, then lifts during the match', () => {
  const game = games.saltmarsh, {rules} = game;
  assert.ok(rules.weather.fogChance > 0.5 && rules.fog.liftSeconds > 0 && rules.fog.liftSeconds < rules.durationSeconds);
  let foggy = null;
  for (let seed = 1; seed < 30 && !foggy; seed++) { const s = game.create(seed); if (s.fog) foggy = s; }
  assert.ok(foggy, 'une graine avec du brouillard');
  foggy.night = false; foggy.rain = false; foggy.wildlife = [];
  place(game, foggy, game.tileOf('mud', 1));
  assert.equal(R.detectionRangeV1(foggy, rules), rules.perception.range * rules.fog.rangeFactor, 'vue à découvert réduite');
  foggy.time = rules.fog.liftSeconds - 0.01;
  park(game, foggy);
  game.step(foggy, idle, 0.2);
  assert.equal(foggy.fog, false, 'le brouillard se lève');
  assert.ok(foggy.log.some(l => /brouillard/i.test(l.text)));
  place(game, foggy, game.tileOf('mud', 1));
  assert.equal(R.detectionRangeV1(foggy, rules), rules.perception.range);
});

test('Saltmarsh: water gives the hunter away: wading in a channel, the cloak drops and he is seen from farther than in the open', () => {
  const game = games.saltmarsh, {rules} = game;
  const state = game.create(2);
  state.fog = false; state.night = false; state.rain = false; state.wildlife = [];
  park(game, state);
  place(game, state, game.tileOf('ford', 1), {y: -0.35, cloaked: true});
  game.step(state, idle, 0.2);
  assert.equal(state.yautja.actor.wading, true);
  assert.equal(state.yautja.actor.cloaked, false, 'le camouflage tombe dans l’eau');
  assert.equal(R.detectionRangeV1(state, rules), rules.perception.revealedRange);
  assert.ok(rules.perception.revealedRange > rules.perception.range);
});

test('Saltmarsh: alligators are born in the water and the mud, stay there, and bite who wades by', () => {
  const game = games.saltmarsh, {map, rules} = game;
  assert.equal(rules.labels.beast, 'alligator');
  assert.ok(rules.wildlife.count > base.wildlife.count, 'plus de bêtes que de jaguars sur Verdant');
  const state = game.create(9);
  assert.equal(state.wildlife.length, rules.wildlife.count);
  const habitat = beast => rules.wildlife.habitat.includes(R.kindAtV1(map, ...R.tileAtV1(map, beast.x, beast.z)));
  for (const beast of state.wildlife) assert.ok(habitat(beast), beast.id + ' naît dans son milieu');
  for (let t = 0; t < 120; t++) {
    game.step(state, idle, 1);
    state.yautja.health = rules.yautja.health;
    for (const beast of state.wildlife) assert.ok(habitat(beast), beast.id + ' reste dans son milieu à ' + t + ' s');
  }
  const bite = game.create(9);
  park(game, bite);
  bite.wildlife.length = 1;
  place(game, bite, game.tileOf('ford', 1), {y: -0.35});
  Object.assign(bite.wildlife[0], {x: bite.yautja.actor.x + 1, z: bite.yautja.actor.z, attackTimer: 0});
  game.step(bite, idle, 0.3);
  assert.equal(bite.yautja.health, rules.yautja.health - rules.wildlife.damage);
});

// ─── Hollowpine : dénivelé et brouillard ──────────────────────────────────────────────────────

test('Hollowpine: humans climb by the trails only: no step above 0.6 m on any of their paths, cliffs are closed to them', () => {
  const game = games.hollowpine, {map} = game;
  const arrival = R.tileAtV1(map, ...Object.values(R.markerV1(map, 'humanArrival')));
  const top = map.markers.upperStation[0];
  assert.ok(R.heightAtV1(map, ...top) - R.heightAtV1(map, ...arrival) >= 5, 'la gare haute est 5 m au moins au-dessus des chalets');
  const path = R.findPathV1(map, arrival, top);
  assert.ok(path, 'un chemin monte des chalets à la gare haute');
  for (let i = 1; i < path.length; i++) {
    const rise = Math.abs(R.heightAtV1(map, ...path[i]) - R.heightAtV1(map, ...path[i - 1]));
    assert.ok(rise <= 0.6 + 1e-6, 'marche de ' + rise + ' m en ' + path[i]);
  }
  const straight = Math.hypot(top[0] - arrival[0], top[1] - arrival[1]);
  assert.ok(path.length > straight * 1.15, 'le sentier fait des détours (' + path.length + ' tuiles pour ' + straight.toFixed(0) + ' en ligne droite)');
  // A cliff edge facing south: four tiles of open grass on top, then two of open grass 3 m below.
  let cliff = null;
  const grassAt = (x, z, height) => R.kindAtV1(map, x, z) === 'grass' && R.heightAtV1(map, x, z) === height;
  for (let z = 4; z < map.depth - 3 && !cliff; z++) for (let x = 1; x < map.width - 1 && !cliff; x++) {
    const top = R.heightAtV1(map, x, z);
    if ([0, 1, 2, 3].every(i => grassAt(x, z - i, top)) && [1, 2].every(i => grassAt(x, z + i, top - 3))) cliff = [x, z];
  }
  assert.ok(cliff, 'une falaise entre deux niveaux');
  assert.equal(R.canStepV1(map, cliff[0], cliff[1], cliff[0], cliff[1] + 1), false);
  assert.equal(R.findPathV1(map, cliff, [cliff[0], cliff[1] + 1])?.length > 2, true, 'du haut au pied de la falaise, il faut faire le tour');
  game.cliff = cliff;
});

test('Hollowpine: the hunter climbs the cliff the humans must walk around', () => {
  const game = games.hollowpine, {rules} = game;
  const [x, z] = game.cliff;
  const state = game.create(3);
  state.wildlife = [];
  park(game, state);
  place(game, state, [x, z + 1]);
  const before = state.yautja.actor.y;
  game.step(state, {...idle, moveZ: -1}, 4);
  assert.ok(state.yautja.actor.y >= before + 2.5, 'hauteur ' + state.yautja.actor.y.toFixed(1) + ' m après l’escalade');
  assert.ok(rules.yautja.strikeHeight > 0);
});

test('Hollowpine: height cuts the fight: from the top of a cliff the hunter cannot strike a human at its foot', () => {
  const game = games.hollowpine, {map, rules} = game;
  const [x, z] = game.cliff;
  const state = game.create(3);
  state.wildlife = [];
  const victim = state.humans[0];
  park(game, state, [victim]);
  victim.surrenderDecided = true;
  Object.assign(victim, R.tileCenterV1(map, x, z + 1), {path: [], pathTarget: ''});
  place(game, state, [x, z], {facing: 0});
  state.yautja.actor.z = victim.z - 1.6;
  game.step(state, {...idle, strike: true});
  assert.equal(victim.health, rules.humanHealth, 'hors de portée en hauteur');
  place(game, state, [x, z + 2], {facing: Math.PI});
  state.yautja.actor.z = victim.z + 1.6;
  game.step(state, idle, rules.yautja.strikeSeconds + 2 * DT);
  Object.assign(victim, R.tileCenterV1(map, x, z + 1));
  state.yautja.actor.facing = Math.PI;
  game.step(state, {...idle, strike: true});
  assert.equal(victim.health, rules.humanHealth - rules.yautja.strikeDamage, 'au même niveau, le coup porte');
});

test('Hollowpine: a human at the foot of a cliff does not see a hunter standing back from its edge, 3 m above', () => {
  const game = games.hollowpine, {map, rules} = game;
  const [x, z] = game.cliff;
  const state = game.create(3);
  state.night = false; state.rain = false; state.fog = false; state.wildlife = [];
  const watcher = state.humans[0];
  park(game, state, [watcher]);
  Object.assign(watcher, R.tileCenterV1(map, x, z + 2), {facing: Math.PI, path: [], pathTarget: ''});
  place(game, state, [x, z - 3]);
  assert.equal(R.reverseSeesHunterV1(state, map, rules, watcher), false, 'le rebord cache le chasseur');
  place(game, state, [x, z]);
  state.yautja.actor.z += 0.9;
  assert.equal(R.reverseSeesHunterV1(state, map, rules, watcher), true, 'au bord, il se découpe sur le ciel');
});

test('Hollowpine: fog can hold for the whole match (it does not lift like the morning fog of Saltmarsh)', () => {
  const game = games.hollowpine, {rules} = game;
  assert.ok(rules.weather.fogChance > 0 && !rules.fog.liftSeconds);
  let foggy = 0;
  for (let seed = 1; seed <= 60; seed++) if (game.create(seed).fog) foggy++;
  assert.ok(foggy > 10 && foggy < 60, foggy + ' parties sur 60 dans le brouillard');
  let state = null;
  for (let seed = 1; seed < 30 && !state; seed++) { const s = game.create(seed); if (s.fog) state = s; }
  park(game, state);
  state.time = rules.durationSeconds - 5;
  game.step(state, idle, 1);
  assert.equal(state.fog, true);
});
