import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, destination, dt, eventsOf, jd, land, place, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {
  exoHuntBody, exoProtection, exoResidentId, recordExoTake, exoTrophies, exoTrophyTarget, stepExoHarvest,
  newExoHuntState, validExoHuntState, encodeExoHuntState, readExoHuntState, createExoHunt,
} = api;
const {trophy, clock, limits} = tuning;
const duel = {unseen: false, cloaked: false, challenged: true, distance: 2};
const terrain = api.makeTerrain(exoHuntBody(world));
const contact = t => ({system: t.system, body: t.body, lat: t.lat, lon: t.lon});

function register(s = scene('stalker'), state = newExoHuntState(), approach = duel, weapon = 'blade') {
  return recordExoTake(state, s.h, s.a, weapon, approach, jd);
}
function claim(save, at = contact(save.takes.at(-1))) {
  let taking = null, state = save, reward;
  for (let n = 0; n < trophy.holdTicks; n++) {
    const next = stepExoHarvest({...state, tick: state.tick + 1}, taking, {held: true, interrupted: false, at, jd: jd + 1});
    state = next.state; taking = next.taking; reward = next.trophy;
  }
  return {state, reward};
}

// A real plasma encounter, without injecting a fall or editing hit points.
function stalk(cloak) {
  const start = scene('stalker', {distance: 9});
  let s = start;
  for (let i = 0; i < clock.hz * 5; i++) {
    const a = animals(s.log)[0], e = s.log.exo;
    const {bearing, distance} = api.rangeTo(e, a, terrain.radius);
    e.heading = bearing;
    e.pitch = Math.atan2(terrain.sample(a) + tuning.aim.targetM - e.floor - tuning.aim.eyeM, distance);
    s = play(s, {action: i % tuning.plasma.cooldown ? undefined : 'plasma', cloak});
    if (eventsOf(s, 'fall').length) return {s, start};
  }
  assert.fail('Rencontre inachevée');
}

test('cycle complet : mort, preuve de traque, retour au contact, acquisition datée, ni seconde mort ni second prélèvement', () => {
  const {s, start} = stalk(true);
  assert.equal(animals(s.log).length, 0);
  assert.equal(s.log.biosphere.regions[0].kills, 1);
  assert.equal(s.hunt.save.honor, 0);
  assert.ok(api.validBiosphere(s.log.biosphere));
  const [fall] = s.hunt.save.takes;
  assert.equal(fall.style, 'stalk');
  assert.ok(fall.value > stalk(false).s.hunt.save.takes[0].value);
  assert.equal(exoTrophies(s.hunt.save).length, 0);
  assert.equal(fall.id, start.id);
  assert.equal(fall.jd, jd);
  assert.equal(fall.weapon, 'plasma');
  assert.equal(fall.niche, 'stalker');
  assert.equal(fall.body, world.body);
  assert.equal(fall.system, world.system);
  const disk = encodeExoHuntState(s.hunt.save, null);
  assert.ok(disk);
  // The SPEE snapshot might predate the sidecar: the same seed must be retired, not killed twice.
  const resumed = play({hunt: createExoHunt(readExoHuntState(disk).state), log: start.log}, {action: 'plasma'}, 1);
  assert.equal(eventsOf(resumed, 'fall').length, 0);
  assert.equal(resumed.log.biosphere.regions[0].kills, 0);
  assert.equal(animals(resumed.log).length, 0);
  assert.equal(resumed.hunt.save.takes.length, 1);
  const far = play(resumed, {harvest: true}, 3);
  assert.equal(far.hunt.taking, null);
  const e = far.log.exo;
  e.lat = fall.lat; e.lon = fall.lon; e.floor = terrain.sample(e);
  const before = play(far, {harvest: true, cloak: true}, (trophy.holdTicks - 1) * dt);
  assert.equal(before.hunt.taking.ticks, trophy.holdTicks - 1);
  assert.equal(before.hunt.cloaked, false);
  assert.equal(before.hunt.save.honor, 0);
  const end = play(before, {harvest: true, jd: jd + 1});
  const [taken] = exoTrophies(end.hunt.save);
  assert.equal(end.hunt.taking, null);
  assert.deepEqual(taken, {...fall, takenJd: jd + 1});
  assert.deepEqual(eventsOf(end, 'trophy')[0].trophy, taken);
  assert.equal(end.hunt.save.honor, taken.value);
  assert.ok(validExoHuntState(end.hunt.save));
  const disk2 = encodeExoHuntState(end.hunt.save, disk);
  assert.ok(disk2);
  const again = play({log: end.log, hunt: createExoHunt(readExoHuntState(disk2).state)}, {harvest: true}, 10);
  assert.equal(eventsOf(again, 'trophy').length, 0);
  assert.equal(again.hunt.save.honor, taken.value);
  assert.equal(exoTrophies(again.hunt.save).length, 1);
});

test('avancement lié à la prise : relâchement même entre deux pas, portée, monde, coup reçu, action ou sortie', () => {
  const s = scene();
  s.hunt = createExoHunt(register());
  const partial = play(s, {harvest: true}, 1.1);
  assert.ok(partial.hunt.taking.ticks > 0);
  const released = play(partial, {}, dt / 4);
  assert.equal(eventsOf(released, 'interrupted').length, 1);
  const restarted = play(released, {harvest: true}, dt * .75);
  assert.equal(restarted.hunt.taking.ticks, 1);
  const out = copy(partial);
  out.log.exo.lat += 1;
  assert.equal(play(out, {harvest: true}).hunt.taking, null);
  assert.equal(play(partial, {action: 'blade', harvest: true}).hunt.taking, null);
  assert.equal(play({hunt: partial.hunt, log: {}}, {harvest: true}).hunt.taking, null);
  assert.equal(exoTrophyTarget(partial.hunt.save, {...contact(partial.hunt.save.takes[0]), ...destination(world.system, 'moon')}), undefined);
  const threat = scene('alpha', {distance: 7});
  threat.hunt = createExoHunt(s.hunt.save);
  const hit = play(threat, {harvest: true}, trophy.holdTicks * dt);
  assert.equal(eventsOf(hit, 'hurt').length, 1);
  assert.equal(eventsOf(hit, 'interrupted').length, 1);
  assert.equal(hit.hunt.save.honor, 0);
  assert.equal(exoTrophies(hit.hunt.save).length, 0);
});

test('maintien continu sur le même corps, sans duplication du pas ni transfert de progression', () => {
  const first = scene('alpha');
  const second = scene('stalker', {distance: 7});
  const save = register(second, register(first));
  const input = {held: true, interrupted: false, at: contact(save.takes[0]), jd};
  const step = stepExoHarvest(save, null, input);
  assert.equal(step.taking.ticks, 1);
  assert.deepEqual(stepExoHarvest(save, step.taking, input), step);
  const next = {...save, tick: save.tick + 1};
  const moved = {...input, at: contact(save.takes[1])};
  assert.equal(stepExoHarvest(next, step.taking, moved).taking, null);
  assert.equal(stepExoHarvest(next, null, moved).taking.id, second.id);
  assert.equal(stepExoHarvest(next, step.taking, {...input, interrupted: true}).taking, null);
  assert.equal(stepExoHarvest({...next, tick: 50}, step.taking, input).taking.ticks, 1);
  assert.equal(register(first, save), save);
});

test('le code : proie, distance, arme, exposition et opposition réelle ; jeunes, mères, faibles et morts exclus', () => {
  const s = scene('alpha');
  const worth = (approach, weapon) => register(s, newExoHuntState(), approach, weapon).takes[0].value;
  const close = worth(duel, 'blade');
  assert.ok(close > worth(duel, 'plasma'));
  assert.ok(close > worth({...duel, cloaked: true}, 'blade'));
  assert.ok(close > worth({...duel, challenged: false}, 'blade'));
  assert.ok(worth(duel, 'plasma') > worth({...duel, distance: 12}, 'plasma'));
  assert.ok(close > register().takes[0].value);
  for (const protection of ['pregnant', 'nursing', 'helpless']) {
    const save = register(scene('alpha', {protection}));
    assert.equal(save.takes[0].style, protection);
    assert.equal(save.takes[0].value, 0);
    assert.equal(claim(save).reward, undefined);
    assert.equal(save.honor, 0);
    assert.ok(validExoHuntState(save));
  }
  assert.equal(register(scene('grazer')).takes[0].value, 0);
  for (const edit of [{age: 0}, {energy: 0}]) assert.deepEqual(register(scene('alpha', {edit})).takes, []);
  s.h.animals = [];
  assert.deepEqual(register(s).takes, []);
});

test('tuerie en série : les prises sans valeur comptent aussi ; cadence conservée au rechargement', () => {
  let save = register(scene('runner'));
  for (let i = 1; i < trophy.chainAt; i++) {
    const raw = encodeExoHuntState(save, null);
    save = register(scene('alpha', {index: i}), {...readExoHuntState(raw).state, tick: i * clock.hz});
  }
  assert.equal(save.takes.at(-1).style, 'massacre');
  assert.equal(save.takes.at(-1).value, 0);
  assert.ok(validExoHuntState(save));
  save.tick += trophy.windowSeconds * clock.hz;
  const fresh = register(scene('stalker'), save);
  assert.equal(fresh.takes.at(-1).style, 'duel');
  assert.ok(fresh.takes.at(-1).value > 0);
});

test('honneur plafonné, registre borné et saturé sans éjection ni renouvellement de prise', () => {
  let save = newExoHuntState();
  for (let i = 0; i < limits.takes; i++) {
    save.tick += clock.hz * trophy.windowSeconds;
    save = register(scene('alpha', {index: i}), save);
    if (save.honor < trophy.honorMax) save = claim(save).state;
  }
  assert.equal(save.honor, trophy.honorMax);
  assert.equal(save.takes.length, limits.takes);
  assert.equal(register(scene('stalker'), save), save);
  assert.ok(validExoHuntState(save));
  assert.ok(encodeExoHuntState(save, null).length <= limits.saveChars);
  assert.equal(validExoHuntState({...save, takes: [...save.takes, save.takes[0]]}), false);
});

test('vraie éviction puis régénération : la preuve et la fiche restent hors des huit régions', () => {
  const s = land();
  const {log} = s;
  const eligible = log.biosphere.regions.flatMap(h => h.animals.map(a => ({h, a})))
    .find(({a}) => a.hunter && a.seed < .0031 && exoProtection(world, a) === 'worthy');
  assert.ok(eligible);
  let save = register(eligible);
  const [take] = save.takes;
  save.catalogue = api.fileExoSurvey([], world, take.niche, jd).catalogue;
  save = claim(save).state;
  const raw = encodeExoHuntState(save, null);
  assert.ok(raw);
  const initial = {...log.exo};
  for (let i = 1; i <= 6 && log.biosphere.regions.includes(eligible.h); i++) {
    const p = api.travel(initial, 0, i * 2500, terrain.radius);
    Object.assign(log.exo, {lat: p.lat, lon: p.lon, floor: terrain.sample(p)});
    api.stepBiosphere(log, .125);
    assert.ok(log.biosphere.regions.length <= api.REGION_LIMIT && api.validBiosphere(log.biosphere));
  }
  assert.ok(!log.biosphere.regions.includes(eligible.h));
  log.exo = initial;
  api.stepBiosphere(log, .125);
  const alive = current => current.biosphere.regions.some(h => h.animals.some(a => exoResidentId(h, a.seed) === take.id));
  assert.ok(alive(log), 'la biosphère seule recrée le résident');
  const result = play({log, hunt: createExoHunt(readExoHuntState(raw).state)});
  assert.ok(!alive(result.log));
  assert.ok(alive(log));
  assert.ok(api.validSpace(result.log));
  assert.deepEqual(exoTrophies(result.hunt.save), exoTrophies(save));
  assert.equal(api.exoSurveyProgress(result.hunt.save.catalogue, world).cards[0].niche, take.niche);
  assert.equal(result.hunt.save.honor, save.honor);
});

test('état absent, reprise, refus non destructif des versions futures, du JSON tronqué et des forgeries', () => {
  for (const absent of [null, undefined]) assert.deepEqual(readExoHuntState(absent), {status: 'empty', state: newExoHuntState()});
  const s = scene('stalker');
  place(s.log, 'alpha');
  const save = claim(register(s)).state;
  save.health = 37; save.charge = 22; save.stamina = 9.25; save.kits = 1;
  const raw = encodeExoHuntState(save, null);
  assert.deepEqual(readExoHuntState(raw), {status: 'ok', state: save});
  assert.equal(encodeExoHuntState(newExoHuntState(), raw), null);
  const future = JSON.stringify({version: save.version + 1, unknown: {data: 'à conserver'}});
  assert.deepEqual(readExoHuntState(future), {status: 'future'});
  assert.equal(encodeExoHuntState(save, future), null);
  assert.equal(JSON.parse(future).unknown.data, 'à conserver');
  for (const bad of ['', 'null', '{', '[]', '{}', ' '.repeat(limits.saveChars + 1), '{"version":-1}']) {
    assert.deepEqual(readExoHuntState(bad), {status: 'invalid'});
    assert.equal(encodeExoHuntState(save, bad), null);
  }
  const [take] = save.takes;
  for (const patch of [{version: 1}, {version: 2}, {version: 4}, {version: 0}, {extra: 1}, {health: 0}, {health: Infinity}, {stamina: NaN},
    {stamp: 1}, {tick: -1}, {charge: -1}, {honor: save.honor + 1}, {kits: .5}, {takes: [take, take]},
    {takes: [null]}, {takes: []}, {takes: null}, {catalogue: {}}]) {
    assert.equal(validExoHuntState({...save, ...patch}), false);
    assert.equal(encodeExoHuntState({...save, ...patch}, null), null);
  }
  for (const patch of [{id: take.id + '0'}, {niche: 'fraude'}, {style: 'helpless'}, {id: 'a'}, {body: 'earth'},
    {tick: save.tick + 1}, {lat: 91}, {lon: -181}, {jd: 0}, {takenJd: Infinity}, {value: 9999}, {weapon: 'test'}]) {
    assert.equal(validExoHuntState({...save, takes: [{...take, ...patch}]}), false);
  }
});
