import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBossV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const B = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesBossesV1.json', 'utf8'));
const KOST = R.bosses.kost, HALE = R.bosses.hale, HEAT = R.heat, SEED = 1962, DT = 0.25;
const ORIGIN = {x: 100, y: -4, z: 200};
const hunterAt = (dx, dz = 0, dy = 0) => ({x: ORIGIN.x + dx, y: ORIGIN.y + dy, z: ORIGIN.z + dz});
const input = (more = {}) => ({hunter: hunterAt(20), cloaked: false, moving: false, hits: [], ...more});
/** Runs `n` steps of a fight with the same input; returns the last state, all events and the damage to the hunter. */
function run(state, n, more = {}) {
  const events = [];
  let damage = 0;
  for (let i = 0; i < n; i++) {
    const out = B.stepIslesBossV1(R, state, input(typeof more === 'function' ? more(i, state) : more), DT);
    state = out.state; events.push(...out.events); damage += out.hunterDamage;
  }
  return {state, events, damage};
}
const fresh = (id = 'kost', seed = SEED) => B.createIslesBossV1(R, id, ORIGIN, seed);
const body = damage => ({damage, weapon: 'blade', target: 'body'});

test('the data: each phase has a sight or is disarmed, each attack its cadence, range, damage and accuracy', () => {
  for (const def of Object.values(R.bosses)) {
    assert.ok(def.health > 0 && def.leash > 0 && def.phases.length === 3, def.id);
    for (const phase of def.phases) {
      assert.ok(phase.sight || phase.disarmed, def.id + ' ' + phase.id);
      if (phase.sight) assert.ok(phase.sight.cloakedRange <= phase.sight.cloakedMovingRange && phase.sight.cloakedMovingRange <= phase.sight.range);
      for (const attack of phase.attacks) assert.ok(attack.cadence > 0 && attack.range > 0 && attack.damage > 0 && attack.accuracy > 0 && attack.accuracy <= 1, attack.id);
    }
  }
  assert.equal(HALE.phases[2].attacks.length, 0, 'le vieil homme n\'attaque pas');
  assert.deepEqual(Object.keys(HALE.choice.options).sort(), ['argos', 'cold', 'finish']);
});

test('Kost, phase 1: her thermal sight sees the camouflaged hunter at short range only', () => {
  const sight = KOST.phases[0].sight;
  assert.equal(B.islesBossSeesV1(sight, sight.cloakedRange - 1, true, false), true);
  assert.equal(B.islesBossSeesV1(sight, sight.cloakedRange + 1, true, false), false);
  assert.equal(B.islesBossSeesV1(sight, sight.cloakedMovingRange - 1, true, true), true, 'en mouvement, un peu plus loin');
  assert.equal(B.islesBossSeesV1(sight, sight.range - 1, false, false), true, 'sans camouflage, de loin');
  assert.equal(B.islesBossSeesV1(sight, 2, false, false, false), false, 'un mur cache le chasseur');
  // In the fight: camouflaged and still far away, no shot; close, she fires.
  const far = run(fresh(), 40, {hunter: hunterAt(sight.cloakedMovingRange + 6), cloaked: true});
  assert.ok(!far.events.some(event => event.type === 'attack') && !far.state.sees);
  const near = run(fresh(), 40, {hunter: hunterAt(sight.cloakedRange - 2), cloaked: true});
  assert.ok(near.state.sees && near.events.some(event => event.type === 'spotted'));
  assert.ok(near.events.filter(event => event.type === 'attack').every(event => event.attack === 'fusil'));
  assert.ok(near.events.some(event => event.type === 'attack'));
});

test('Kost: phases by health; phase 2 closes the doors and gases the room; the gas hurts on the floor, not up high, then stops', () => {
  let state = run(fresh(), 1).state;
  assert.deepEqual([state.phase, state.status], [0, 'fighting']);
  // Just above the threshold of phase 2: still phase 1.
  const above = KOST.health * (1 - KOST.phases[0].until.health) - 1;
  state = run(state, 1, {hits: [body(above)]}).state;
  assert.equal(state.phase, 0);
  const into = run(state, 1, {hits: [body(2)]});
  state = into.state;
  assert.equal(state.phase, 1);
  assert.ok(into.events.some(event => event.type === 'doors' && event.closed) && into.events.some(event => event.type === 'gas' && event.on));
  const gas = KOST.phases[1].gas, seconds = 4, steps = seconds / DT;
  // On the floor of the room, far from Kost (no shot reaches): the gas hurts dps a second.
  const floor = run(state, steps, {hunter: hunterAt(0, gas.radius - 1), cloaked: true});
  assert.ok(!floor.events.some(event => event.type === 'attack'));
  assert.ok(Math.abs(floor.damage - gas.dps * seconds) < 1e-9, 'le gaz blesse : ' + floor.damage);
  // On a pedestal (1 m above the floor, over the safe height) or in a shelter of the world: no harm.
  assert.ok(gas.safeHeight <= 1);
  assert.equal(run(state, steps, {hunter: hunterAt(0, gas.radius - 1, 1), cloaked: true}).damage, 0);
  assert.equal(run(state, steps, {hunter: hunterAt(0, gas.radius - 1), cloaked: true, sheltered: true}).damage, 0);
  assert.equal(run(state, steps, {hunter: hunterAt(0, gas.radius + 5), cloaked: true}).damage, 0, 'hors du nuage');
  // A shelter of the data protects too.
  const shelter = {...gas, shelters: [{offset: [5, 5], radius: 2}]};
  assert.equal(B.islesBossGasHurtsV1(shelter, ORIGIN, hunterAt(5, 5)), false);
  assert.equal(B.islesBossGasHurtsV1(shelter, ORIGIN, hunterAt(-5, 5)), true);
  // The phase is bounded: after its seconds the gas stops, the doors open, phase 3 (knife) starts.
  const limit = KOST.phases[1].until.seconds / DT;
  const end = run(state, limit + 1, {hunter: hunterAt(0, gas.radius - 1), cloaked: true});
  assert.equal(end.state.phase, 2);
  assert.ok(end.events.some(event => event.type === 'gas' && !event.on) && end.events.some(event => event.type === 'doors' && !event.closed));
  assert.ok(!end.state.gas && !end.state.doorsClosed);
  const after = run(end.state, steps, {hunter: hunterAt(0, gas.radius - 1), cloaked: true});
  assert.equal(after.damage, 0, 'le gaz a cessé');
  // Phase 2 also ends early under the health threshold of phase 3.
  const early = run(state, 1, {hits: [body(KOST.health * (KOST.phases[0].until.health - KOST.phases[1].until.health))]});
  assert.equal(early.state.phase, 2);
});

test('Kost, phase 3: the knife strikes only at arm\'s length; killed, she gives her trophy and honour', () => {
  let state = run(fresh(), 1, {hits: [body(KOST.health * 0.75)]}).state;
  assert.equal(state.phase, 2);
  const knife = KOST.phases[2].attacks[0];
  // Out of the knife's reach she comes closer before striking.
  const out = run(state, 40, {hunter: hunterAt(8)});
  const strikes = out.events.filter(event => event.type === 'attack');
  assert.ok(strikes.length > 0 && strikes.every(event => event.attack === 'couteau'));
  assert.ok(Math.hypot(out.state.x - hunterAt(8).x, out.state.z - hunterAt(8).z) <= knife.range);
  state = out.state;
  const dead = run(state, 1, {hits: [body(KOST.health)]});
  const defeated = dead.events.find(event => event.type === 'defeated');
  assert.deepEqual([dead.state.status, defeated.honor, defeated.trophy.label], ['defeated', KOST.defeat.honor, 'Kost']);
  assert.deepEqual(run(dead.state, 4).events, [], 'le combat est fini');
});

test('Hale, phase 1: the stolen mask sees through the camouflage; blows to the body are held; the shoulder gun destroyed brings phase 2', () => {
  let state = run(fresh('hale'), 1).state;
  const sight = HALE.phases[0].sight;
  assert.ok(B.islesBossSeesV1(sight, sight.range - 1, true, false), 'il voit le camouflage de loin');
  const shots = run(state, 40, {hunter: hunterAt(40), cloaked: true});
  assert.ok(shots.state.sees && shots.events.some(event => event.type === 'attack' && event.attack === 'canon-epaule'));
  // The body: the armour takes the blows, the health stays above the hold.
  state = run(state, 1, {hits: [body(HALE.health * 10)]}).state;
  assert.deepEqual([state.phase, state.health], [0, HALE.phases[0].holdHealth * HALE.health]);
  // The gun: aimed blows, plasma or blade.
  const gun = HALE.parts[0].health;
  state = run(state, 1, {hits: [{damage: gun - 1, weapon: 'plasma', target: 'shoulderGun'}]}).state;
  assert.equal(state.phase, 0);
  const broken = run(state, 1, {hits: [{damage: 1, weapon: 'blade', target: 'shoulderGun'}]});
  assert.equal(broken.state.phase, 1);
  assert.ok(broken.events.some(event => event.type === 'partDestroyed' && event.part === 'shoulderGun'));
  // Phase 2: human weapons only.
  const human = run(broken.state, 40, {hunter: hunterAt(8)}).events.filter(event => event.type === 'attack');
  assert.ok(human.length && human.every(event => ['fusil-a-pompe', 'fusil'].includes(event.attack)));
});

/** Hale brought to his third phase. */
function oldMan() {
  let state = run(fresh('hale'), 1).state;
  state = run(state, 1, {hits: [{damage: HALE.parts[0].health, weapon: 'plasma', target: 'shoulderGun'}]}).state;
  const out = run(state, 1, {hits: [body(HALE.health * 10)]});
  return out;
}

test('Hale, phase 3: the old man never attacks nor dies of blows; he waits for the choice', () => {
  const {state, events} = oldMan();
  assert.deepEqual([state.phase, state.status], [2, 'awaitingChoice']);
  const awaited = events.find(event => event.type === 'choiceAwaited');
  assert.deepEqual(awaited.options.map(option => option.id).sort(), ['argos', 'cold', 'finish']);
  assert.ok(events.some(event => event.type === 'line' && event.text.includes('collection')));
  const quiet = run(state, 80, {hunter: hunterAt(3)});
  assert.ok(!quiet.events.some(event => event.type === 'attack') && quiet.damage === 0 && quiet.state.status === 'awaitingChoice');
});

test('the three choices and their effects; a blow finishes him, walking away leaves him to the cold', () => {
  const {state} = oldMan(), reward = HALE.choice.reward;
  const finish = B.islesBossChoiceV1(R, state, 'finish');
  assert.equal(finish.state.status, 'resolved');
  assert.deepEqual([finish.effects.honor, finish.effects.reputation, finish.effects.fault, finish.effects.badBlood], [-100, -3, true, false]);
  // Bible, « Les infractions » : une proie sans défense mène au jugement du conseil, pas à l'exil immédiat.
  assert.ok(finish.effects.flags.includes('tribunal'));
  assert.ok(finish.effects.codex.includes(reward.codex[0]) && finish.effects.trophies.some(item => item.kind === 'hale-mask'));
  const cold = B.islesBossChoiceV1(R, state, 'cold');
  assert.deepEqual([cold.effects.honor, cold.effects.reputation, cold.effects.fault, cold.effects.badBlood], [0, 0, false, false]);
  assert.ok(cold.effects.line.text.includes('Tu me dois'));
  const argos = B.islesBossChoiceV1(R, state, 'argos');
  assert.ok(!argos.effects.fault && argos.effects.flags.includes('cordonDown') && argos.effects.flags.includes('ironhookEarly') && argos.effects.flags.includes('weaponRecovered'));
  // No choice outside the waiting, nor twice.
  assert.equal(B.islesBossChoiceV1(R, fresh('hale'), 'argos').effects, null);
  assert.equal(B.islesBossChoiceV1(R, argos.state, 'finish').effects, null);
  // In the fight: a blow is the choice to finish; walking away is the cold.
  const blow = B.stepIslesBossV1(R, state, input({hunter: hunterAt(1), hits: [{damage: 5, weapon: 'blade'}]}), DT);
  assert.deepEqual([blow.state.choice, blow.events.find(event => event.type === 'choice').effects.fault], ['finish', true]);
  assert.equal(B.stepIslesBossV1(R, state, input({hunter: hunterAt(HALE.choice.leaveMeters - 1)}), DT).state.status, 'awaitingChoice');
  const left = B.stepIslesBossV1(R, state, input({hunter: hunterAt(HALE.choice.leaveMeters + 1)}), DT);
  assert.deepEqual([left.state.choice, left.events.find(event => event.type === 'choice').choice], ['cold', 'cold']);
});

test('determinism: the same seed and inputs give the same fight; another seed other shots', () => {
  const script = i => ({hunter: hunterAt(12 + (i % 5)), cloaked: i % 3 === 0, moving: i % 2 === 0, hits: i % 7 === 0 ? [body(15)] : []});
  const a = run(fresh('kost', 7), 200, script), b = run(fresh('kost', 7), 200, script), c = run(fresh('kost', 8), 200, script);
  assert.deepEqual(a, b);
  const hits = out => out.events.filter(event => event.type === 'attack').map(event => event.hit).join();
  assert.notEqual(hits(a), hits(c));
});

test('the leash: the boss never follows the hunter out of its arena', () => {
  const out = run(fresh('kost'), 200, {hunter: hunterAt(KOST.leash + 40)});
  assert.ok(Math.hypot(out.state.x - ORIGIN.x, out.state.z - ORIGIN.z) <= KOST.leash + 1e-9);
  const walls = run(fresh('kost'), 40, {hunter: hunterAt(20), canStand: () => false}).state;
  assert.deepEqual([walls.x, walls.z], [ORIGIN.x, ORIGIN.z]);
});

test('the heat gauge: it falls in the cold of the glacier, faster in a blizzard, rises by a source, and hurts when empty', async () => {
  let heat = B.createIslesHeatV1(HEAT);
  assert.equal(heat.heat, HEAT.start);
  assert.ok(B.islesHeatExposedV1(HEAT, 'frost-isle', '13.3', false));
  assert.ok(!B.islesHeatExposedV1(HEAT, 'frost-isle', '13.3', true), 'à l\'intérieur');
  assert.ok(!B.islesHeatExposedV1(HEAT, 'calder', '13.3', false) && !B.islesHeatExposedV1(HEAT, 'frost-isle', '13.2', false));
  assert.ok(B.islesHeatBlizzardV1(HEAT, 'blizzard') && !B.islesHeatBlizzardV1(HEAT, 'clair'));
  const step = (state, more, n = 1) => { let damage = 0; const events = []; for (let i = 0; i < n; i++) { const out = B.stepIslesHeatV1(HEAT, state, {exposed: true, blizzard: false, nearSource: false, dt: 1, ...more}); state = out.state; damage += out.damage; events.push(...out.events); } return {state, damage, events}; };
  assert.equal(step(heat, {}).state.heat, HEAT.start - HEAT.lossPerSecond);
  assert.equal(step(heat, {blizzard: true}).state.heat, HEAT.start - HEAT.lossPerSecond - HEAT.blizzardLossPerSecond);
  const toEmpty = Math.ceil(HEAT.start / (HEAT.lossPerSecond + HEAT.blizzardLossPerSecond));
  const empty = step(heat, {blizzard: true}, toEmpty + 10);
  assert.equal(empty.state.heat, 0);
  assert.deepEqual(empty.events.map(event => event.type), ['heatLow', 'heatEmpty']);
  const emptyFor = toEmpty + 10 - HEAT.start / (HEAT.lossPerSecond + HEAT.blizzardLossPerSecond);
  assert.ok(Math.abs(empty.damage - HEAT.damagePerSecond * emptyFor) < 1e-9, 'dégâts seulement une fois vide : ' + empty.damage);
  // By a source: it rises, no harm, the warning goes.
  const warm = step(empty.state, {nearSource: true}, 10);
  assert.deepEqual([warm.state.heat, warm.damage], [Math.min(HEAT.max, HEAT.gainPerSecond * 10), 0]);
  assert.ok(warm.events.some(event => event.type === 'heatBack'));
  // Indoors with an empty gauge: no harm.
  assert.equal(step(empty.state, {exposed: false}, 5).damage, 0);
  const sources = B.islesHeatSourcesV1(HEAT, zone => zone === '13.3' ? {x: 0, z: 0} : zone === '13.2' ? {x: 1000, z: 0} : null);
  assert.equal(sources.length, HEAT.sources.length);
  const glacier = HEAT.sources.find(source => source.zone === '13.3');
  assert.ok(B.islesHeatNearSourceV1(sources, glacier.offset[0], glacier.offset[1]) && !B.islesHeatNearSourceV1(sources, 500, 500));
  // Hale's helicopter stands parked at the glacier source, with a model the runtime knows (islesModelsV1).
  const parked = sources.find(source => source.model);
  assert.equal(parked?.model, 'helicoptere-militaire');
  assert.deepEqual([parked.x, parked.z], glacier.offset);
  const models = JSON.parse(await readFile(new URL('../app/game/data/islesModelsV1.json', import.meta.url), 'utf8'));
  const known = models.models ?? models;
  assert.ok(known[parked.model], 'modèle connu : ' + parked.model);
  assert.ok(sources.filter(source => !source.model).every(source => source.facing === 0));
});
