// Lot AI (Story ISLES-LOT-AI) · branchement du chasseur d'entraînement du lot AF (I-IA-15) dans la Chasse inversée locale.
// islesReverseTrainingHostV1 est l'hôte que IslesModeV1 appelle : il choisit le niveau, joue le pas à la place du joueur
// (les touches du joueur n'arrivent pas au chasseur), garde le code en ville et dit au HUD ce que fait le chasseur.
// Doc : docs/campagne/ISLES_LOT_AI_ENTRAINEMENT_RECETTES_20261219.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesPathV1";
export * from "./app/game/isles/islesReverseHuntV1";
export * from "./app/game/isles/islesReverseHuntMapsV1";
export * from "./app/game/isles/islesReverseHuntTrainingV1";
export * from "./app/game/isles/islesReverseTrainingHostV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile('app/game/data/' + file, 'utf8'));
const tuning = await json('islesTuningV1.json'), rules = await json('islesReverseHuntV1.json'), TRAIN = await json('islesReverseHuntTrainingV1.json'), HOST = await json('islesReverseTrainingHostV1.json');
const people = (await json('islesLivingWorldV1.json')).people, mapsFile = await json('islesReverseHuntMapsV1.json');
const map = R.parseIslesMapV1(await json('islesMapVerdantV1.json'), tuning.tileMeters);
const T = {movement: tuning.movement, cloak: tuning.cloak}, DT = 0.05, SEED = 5;
const idle = {...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false};
/** What a player hammering his keys would send: the host must not let any of it reach the hunter. */
const WILD = {...idle, moveX: 1, moveZ: -1, run: true, jump: true, cloak: true, strike: true, plasma: true, trophyHeld: true, selfDestruct: true, acceptDuel: true};
const LEVELS = Object.keys(TRAIN.levels);

test('lot AI · les choix du menu viennent de la donnée : trois niveaux, un par défaut, un résumé chiffré', () => {
  const choices = R.islesReverseTrainingChoicesV1();
  assert.deepEqual(choices.map(choice => choice.id), LEVELS);
  assert.deepEqual(choices.filter(choice => choice.byDefault).map(choice => choice.id), [TRAIN.default]);
  for (const choice of choices) {
    const level = TRAIN.levels[choice.id];
    assert.equal(choice.label, HOST.menu.start.replace('{level}', level.name));
    assert.ok(choice.summary.includes(level.senseMeters + ' m'), choice.summary);
    assert.ok(choice.summary.includes(String(level.reactionSeconds).replace('.', ',') + ' s'), choice.summary);
    assert.equal(choice.summary.includes(HOST.menu.cloak), level.cloak, 'le camouflage est dit quand le niveau s’en sert');
    assert.equal(choice.summary.includes(HOST.menu.plasma), level.plasma);
    assert.ok(!/\{[a-z]+\}/i.test(choice.summary + choice.label), 'aucun jeton non remplacé : ' + choice.summary);
  }
});

test('lot AI · sans niveau, pas d’hôte : la Chasse inversée ordinaire ne change pas ; un niveau inconnu prend celui par défaut', () => {
  assert.equal(R.createIslesReverseTrainingHostV1(undefined), null);
  assert.equal(R.createIslesReverseTrainingHostV1(null), null);
  assert.equal(R.createIslesReverseTrainingHostV1(''), null);
  const host = R.createIslesReverseTrainingHostV1('inconnu');
  assert.equal(host.levelId, TRAIN.default);
  // Lot AR : l'hôte joue le niveau avec le rythme d'une partie d'entraînement (`match.levels`), le reste du niveau à l'identique.
  assert.deepEqual(host.level, R.reverseTrainingMatchLevelV1(TRAIN.default));
  assert.deepEqual({...host.level, restSeconds: undefined}, {...R.REVERSE_TRAINING_RULES_V1.levels[TRAIN.default], restSeconds: undefined});
  assert.equal(R.createIslesReverseTrainingHostV1('ancien').levelId, 'ancien');
});

test('lot AI · le pas de l’hôte joue le chasseur du lot AF et ignore les touches du joueur', () => {
  for (const id of LEVELS) {
    const viaHost = R.createReverseHuntV1(map, rules, T, SEED), direct = R.createReverseHuntV1(map, rules, T, SEED);
    const host = R.createIslesReverseTrainingHostV1(id), level = R.reverseTrainingMatchLevelV1(id); // lot AR : le niveau avec son rythme d'entraînement
    let memory = R.createReverseTrainingV1();
    for (let i = 0; i < 800; i++) {
      const returned = host.step(viaHost, WILD, map, rules, T, DT);
      assert.equal(returned, viaHost, 'même retour que stepReverseHuntV1');
      memory = R.stepReverseTrainingV1(direct, memory, map, rules, T, level, DT);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(viaHost)), JSON.parse(JSON.stringify(direct)), id + ' : la partie est celle du chasseur d’entraînement, à l’identique');
    assert.ok(viaHost.time > 39 && !viaHost.outcome, 'la partie a avancé et dure encore');
  }
});

test('lot AI · une partie entière par niveau finit, sans faute au code', () => {
  for (const id of LEVELS) {
    const state = R.createReverseHuntV1(map, rules, T, SEED), host = R.createIslesReverseTrainingHostV1(id);
    while (!state.outcome && state.time < rules.durationSeconds + 5) host.step(state, WILD, map, rules, T, DT);
    assert.ok(state.outcome, id + ' : la partie a une issue');
    assert.notEqual(state.outcome.kind, 'faute', id + ' : ' + state.log.slice(-3).map(line => line.text).join(' | '));
    const view = host.view(state);
    assert.ok(view.coups + view.tirs >= 0 && Number.isInteger(view.coups) && Number.isInteger(view.tirs));
    if (!TRAIN.levels[id].plasma) assert.equal(view.tirs, 0, 'un niveau sans canon ne tire jamais');
  }
});

test('lot AI · seules les touches d’observation passent', () => {
  const host = R.createIslesReverseTrainingHostV1('chasseur');
  for (const code of HOST.observerKeys) assert.equal(host.allowsKey(code), true, code);
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC', 'KeyE', 'KeyJ', 'KeyF', 'KeyT', 'KeyY', 'Enter', 'KeyK', 'KeyH', 'KeyQ', 'KeyI', 'ShiftLeft'])
    assert.equal(host.allowsKey(code), false, code);
  assert.equal(host.viewNotice, HOST.hud.view);
});

test('lot AI · la ligne du HUD dit le niveau, ce que fait le chasseur et ce que son masque lui donne', () => {
  const state = R.createReverseHuntV1(map, rules, T, SEED), host = R.createIslesReverseTrainingHostV1('chasseur');
  const before = host.view(state);
  assert.equal(before.levelId, 'chasseur');
  assert.equal(before.level, TRAIN.levels.chasseur.name);
  assert.equal(before.intent, 'attente');
  assert.ok(before.line.includes(HOST.intents.attente) && before.line.includes(TRAIN.levels.chasseur.name), before.line);
  const seen = new Set();
  for (let i = 0; i < 6000 && !state.outcome; i++) {
    host.step(state, idle, map, rules, T, DT);
    const view = host.view(state), a = state.yautja.actor;
    seen.add(view.intent);
    const near = state.humans.filter(h => (h.status === 'active' || h.status === 'downed') && Math.hypot(h.x - a.x, h.z - a.z) <= TRAIN.levels.chasseur.senseMeters).length;
    assert.equal(view.sensed, near, 'ce qu’il perçoit est ce que son niveau lui donne');
    assert.ok(view.line.includes(HOST.intents[view.intent]), view.line);
    assert.equal(view.line.includes(HOST.hud.sensed.split('{count}')[1].replace('{sense}', TRAIN.levels.chasseur.senseMeters)), near > 0, view.line);
    assert.ok(!/\{[a-z]+\}/i.test(view.line), view.line);
  }
  assert.ok(seen.has('patrouille') && seen.has('approche'), 'il a patrouillé puis approché : ' + [...seen].join(', '));
  assert.ok(seen.size >= 3, [...seen].join(', '));
  for (const intent of ['patrouille', 'approche', 'lame', 'plasma', 'trophée', 'repli', 'duel', 'autodestruction', 'attente']) assert.ok(HOST.intents[intent]?.length > 0, 'texte de « ' + intent + ' »');
});

// —— Le code en ville : aucune personne sans arme (un enfant compris) dans le cône d'un coup du chasseur d'entraînement ——

const city = (() => { const def = mapsFile.maps.calder; return {rules: R.reverseMapRulesV1(rules, def), def}; })();
const cityMap = R.parseIslesMapV1(await json(city.def.mapData + '.json'), tuning.tileMeters);
const CT = {...T, people};

/** A match on Calder with the people of the city replaced by the given ones, the hunter facing +z. */
function cityState(persons) {
  const state = R.createReverseHuntV1(cityMap, city.rules, CT, SEED);
  assert.ok(state.city, 'Calder est une carte de ville');
  const a = state.yautja.actor; a.facing = 0;
  const model = state.city.people.people[0];
  state.city.people = {...state.city.people, people: persons.map((p, i) => ({...model, id: 'qa' + i, dead: false, aboard: null, armed: false, ...p, x: a.x + (p.dx ?? 0), z: a.z + (p.dz ?? 0), y: a.y}))};
  return state;
}
const armedInput = {...idle, strike: true, plasma: true};
const childType = Object.keys(people.types).find(type => people.types[type].child);

test('lot AI · en ville, l’hôte retient la lame et le canon quand une personne sans arme est dans le cône', () => {
  const Y = city.rules.yautja;
  assert.ok(childType, 'la donnée a un type enfant');
  // A child two metres ahead: neither blade nor plasma.
  let guarded = R.islesReverseTrainingCityGuardV1(cityState([{type: childType, dz: 2}]), armedInput, city.rules);
  assert.equal(guarded.strike, false); assert.equal(guarded.plasma, false);
  // An unarmed adult far ahead, inside the reach of the plasma only: the blade stays, the plasma is held.
  guarded = R.islesReverseTrainingCityGuardV1(cityState([{dz: Y.plasmaRange * 0.8}]), armedInput, city.rules);
  assert.equal(guarded.strike, true); assert.equal(guarded.plasma, false);
  // Behind the hunter, dead, or armed: nothing is held.
  for (const persons of [[{dz: -2}], [{dz: 2, dead: true}], [{dz: 2, armed: true}], []]) {
    guarded = R.islesReverseTrainingCityGuardV1(cityState(persons), armedInput, city.rules);
    assert.equal(guarded.strike, true, JSON.stringify(persons)); assert.equal(guarded.plasma, true, JSON.stringify(persons));
  }
  // A child is held back even if a datum called it armed.
  guarded = R.islesReverseTrainingCityGuardV1(cityState([{type: childType, dz: 2, armed: true}]), armedInput, city.rules);
  assert.equal(guarded.strike, false); assert.equal(guarded.plasma, false);
  // The margin of the data widens the reach tested.
  guarded = R.islesReverseTrainingCityGuardV1(cityState([{dz: Y.strikeRange * 1.05}]), armedInput, city.rules);
  assert.equal(guarded.strike, false, 'dans la marge de ' + HOST.cityGuard.margin);
  // Off a city map, the guard leaves the inputs alone (same object).
  const plain = R.createReverseHuntV1(map, rules, T, SEED);
  assert.equal(R.islesReverseTrainingCityGuardV1(plain, armedInput, rules), armedInput);
  // The other inputs pass untouched.
  guarded = R.islesReverseTrainingCityGuardV1(cityState([{type: childType, dz: 2}]), {...armedInput, moveX: 0.5, trophyHeld: true}, city.rules);
  assert.equal(guarded.moveX, 0.5); assert.equal(guarded.trophyHeld, true);
});

test('lot AI · une partie entière à Calder : aucune faute de ville, aucun enfant blessé', () => {
  for (const id of LEVELS) {
    const state = R.createReverseHuntV1(cityMap, city.rules, CT, SEED), host = R.createIslesReverseTrainingHostV1(id);
    const children = () => state.city.people.people.filter(p => people.types[p.type]?.child);
    while (!state.outcome && state.time < city.rules.durationSeconds + 5) {
      host.step(state, WILD, cityMap, city.rules, CT, DT);
      for (const child of children()) assert.ok(!child.dead && child.health >= child.maxHealth, id + ' : un enfant touché à ' + state.time.toFixed(1) + ' s');
    }
    assert.ok(state.outcome, id + ' : issue');
    assert.equal(state.city.faults, 0, id + ' : ' + state.log.filter(line => line.text.startsWith('Faute')).map(line => line.text).join(' | '));
    assert.notEqual(state.outcome.kind, 'faute');
  }
});

// —— Le branchement dans le mode (lecture de la source : IslesModeV1.tsx ne se charge pas sous Node) ——

test('lot AI · IslesModeV1 appelle l’hôte : création, pas, touches, verrou, HUD, menu, crochet de recette', async () => {
  const source = await readFile('app/game/IslesModeV1.tsx', 'utf8');
  for (const [what, pattern] of [
    ['import', /from "\.\/isles\/islesReverseTrainingHostV1"/],
    ['création', /createIslesReverseTrainingHostV1\(training\)/],
    ['pas à la place du joueur', /\(trainer\?\.step\s*\?\?\s*stepReverseHuntV1\)\(match,/],
    ['touches', /trainer&&!trainer\.allowsKey\(code\)/],
    ['verrou des actions', /const actionLocked=.*!!trainer/],
    ['vue', /trainer\.viewNotice/],
    ['HUD', /data-isles-training=/],
    ['menu', /data-isles-start-training=/],
    ['crochet', /training:\s*\(\)\s*=>/],
  ]) assert.match(source, pattern, what);
});
