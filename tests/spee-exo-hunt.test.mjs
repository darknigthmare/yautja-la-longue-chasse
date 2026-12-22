import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, destination, dt, eventsOf, land, place, play, scene, ship, tuning, world} from './spee-exo-fixture.mjs';

const {blade, plasma, hunter, clock, mask, wound} = tuning;
const {exoHuntBody, exoResidentControl, validBiosphere, validExoHuntState, validExo, validSpace, rangeTo, travel} = api;
const radius = exoHuntBody(world).radius;
const bladeTicks = blade.startup + blade.active + blade.recovery;
function runUntil(start, type, max = 400) {
  let turn = start;
  for (let i = 0; i < max; i++) {
    turn = play(turn);
    if (eventsOf(turn, type).length) return turn;
  }
  assert.fail('Signal absent : ' + type);
}

test('une impulsion sous le pas fixe, un déroulé identique à 30, 60, 144 Hz et en trames inégales, entrées intactes', () => {
  const s = scene('stalker', {distance: 9});
  const before = copy(s);
  const campaign = durations => {
    const stream = [];
    let turn = s;
    for (const [i, seconds] of durations.entries()) {
      const prev = copy([turn.log, turn.hunt]);
      const next = play(turn, {action: i === 0 ? 'plasma' : undefined}, seconds);
      assert.deepEqual(copy([turn.log, turn.hunt]), prev);
      stream.push(...next.events);
      turn = next;
    }
    return {...turn, events: stream};
  };
  const single = campaign([4]);
  assert.equal(eventsOf(single, 'plasma').length, 1);
  assert.ok(eventsOf(single, 'charge').length && eventsOf(single, 'hurt').length);
  for (const hz of [30, 60, 144]) assert.deepEqual(campaign(Array(4 * hz).fill(1 / hz)), single);
  assert.deepEqual(campaign([.001, .012, .044, .946, .03, 1.245, 1.722]), single);
  assert.deepEqual(s, before);
  assert.ok(validBiosphere(single.log.biosphere));
  assert.ok(validExoHuntState(single.hunt.save));
});

test('simulation bornée, refus de temps non fini, du sol terrestre, du vol, de la cale et du sous-sol', () => {
  const s = scene('alpha');
  for (const seconds of [0, -1, NaN, Infinity]) assert.equal(play(s, {action: 'plasma'}, seconds).hunt, s.hunt);
  assert.equal(play(s, {action: 'plasma', jd: Infinity}).hunt, s.hunt);
  assert.equal(play(s, {wind: NaN}).hunt, s.hunt);
  const huge = play(scene(), {}, Number.MAX_VALUE);
  assert.equal(huge.hunt.save.tick, clock.maxSeconds * clock.hz);
  assert.equal(huge.hunt.save.health, hunter.health);
  const {log} = s;
  const earth = {...log, exo: {...log.exo, body: 'earth'}, interstellar: {...log.interstellar, target: 'earth', anchor: 'earth'}};
  for (const forbidden of [earth, {...log, interstellar: undefined}, {...log, interior: {}},
    ...[{onFoot: false}, {phase: 'flight'}, {ship: null}, {altitude: 1}, {underground: true}].map(edit =>
      ({...log, exo: {...log.exo, ...edit}}))]) {
    const result = play({hunt: s.hunt, log: forbidden}, {action: 'plasma', harvest: true}, 1);
    assert.equal(result.log, forbidden);
    assert.equal(result.hunt, s.hunt);
    assert.deepEqual(result.events, []);
    assert.equal(exoResidentControl(s.hunt, forbidden), undefined);
  }
});

test('lames : préparation, un seul contact dans la fenêtre active, récupération non annulable et coût en endurance', () => {
  const s = scene('stalker');
  const prep = play(s, {action: 'blade', cloak: true}, blade.startup * dt);
  assert.equal(prep.hunt.blade.phase, 'startup');
  assert.equal(prep.hunt.save.stamina, hunter.stamina - blade.cost);
  assert.equal(prep.hunt.actors[s.id], undefined);
  const active = play(prep, {cloak: true, action: 'blade'}, blade.active * dt);
  assert.equal(active.hunt.blade.phase, 'active');
  assert.equal(eventsOf(active, 'wound').length, 1);
  assert.equal(eventsOf(active, 'refused')[0].reason, 'busy');
  assert.ok(!active.hunt.cloaked);
  assert.equal(active.hunt.actors[s.id].hp, api.exoSpecies(world, 'stalker').hp - blade.damage);
  assert.equal(animals(active.log)[0].energy, s.a.energy, 'les réserves ne sont pas des points de vie');
  const recovery = play(active, {action: 'plasma'}, blade.recovery * dt);
  assert.equal(recovery.hunt.blade.phase, 'recovery');
  assert.equal(eventsOf(recovery, 'plasma').length, 0);
  assert.equal(eventsOf(recovery, 'wound').length, 0);
  assert.equal(play(recovery).hunt.blade, null);
  const tired = scene();
  tired.hunt.save.stamina = 0;
  assert.equal(eventsOf(play(tired, {action: 'blade'}), 'refused')[0].reason, 'stamina');
  assert.equal(eventsOf(play(tired, {action: 'dodge'}), 'refused')[0].reason, 'stamina');
  assert.equal(play(tired, {}, 10).hunt.save.stamina, hunter.stamina);
});

test('arc, portée, traversée de ±π, cible entrant tard dans la fenêtre et jamais de coup derrière soi', () => {
  for (const option of [{distance: blade.range + .3}, {bearing: Math.PI}, {bearing: (blade.halfArcDeg + 5) * Math.PI / 180}]) {
    const t = play(scene('grazer', option), {action: 'blade', cloak: true}, bladeTicks * dt);
    assert.equal(eventsOf(t, 'miss').length, 1);
    assert.equal(eventsOf(t, 'wound').length, 0);
  }
  const late = play(scene('stalker', {bearing: Math.PI - .05}), {action: 'blade', cloak: true}, (blade.startup + 1) * dt);
  assert.equal(eventsOf(late, 'wound').length, 0);
  late.log.exo.heading = -Math.PI + .05;
  assert.equal(eventsOf(play(late), 'wound').length, 1);
});

test('plasmacaster : la charge est celle du masque même en cas de raté, jamais celle du vol ; verrou et recharge', () => {
  const s = scene('alpha', {bearing: Math.PI, distance: 9});
  const first = play(s, {action: 'plasma'});
  assert.equal(first.hunt.save.charge, mask.charge - plasma.charge);
  assert.equal(eventsOf(first, 'miss').length, 1);
  assert.equal(first.log.interstellar.charge, s.log.interstellar.charge);
  assert.equal(eventsOf(play(first, {action: 'plasma'}), 'refused')[0].reason, 'busy');
  const low = scene();
  low.hunt.save.charge = plasma.charge - 1;
  assert.equal(eventsOf(play(low, {action: 'plasma'}), 'refused')[0].reason, 'charge');
  assert.equal(eventsOf(play(s, {action: 'plasma', maskOn: false}), 'refused')[0].reason, 'mask');
  assert.equal(play(low, {}, 30).hunt.save.charge, mask.charge);
  const far = play(scene('runner', {distance: plasma.range + 1}), {action: 'plasma'});
  assert.equal(eventsOf(far, 'wound').length, 0);
  const high = scene('grazer', {distance: 7});
  high.log.exo.pitch = 1;
  assert.equal(eventsOf(play(high, {action: 'plasma'}), 'wound').length, 0);
});

test('détection : camouflage optique mais ni silence ni absence d’odeur, alerte de forage, batterie vide', () => {
  const s = scene('stalker', {distance: 10});
  assert.equal(eventsOf(play(s), 'alert').length, 1);
  const hidden = play(s, {cloak: true, wind: Math.PI});
  assert.equal(eventsOf(hidden, 'alert').length, 0);
  assert.ok(hidden.hunt.cloaked && hidden.hunt.save.charge < mask.charge);
  assert.equal(eventsOf(play(s, {cloak: true, wind: 0}), 'alert').length, 1);
  s.log.exo.motion = 7.4;
  assert.equal(eventsOf(play(s, {cloak: true}), 'alert').length, 1);
  s.log.exo.motion = 0; s.log.exo.alert = 6;
  assert.equal(eventsOf(play(s, {cloak: true}), 'alert').length, 1);
  s.log.exo.alert = 0; s.hunt.save.charge = 0;
  const empty = play(s, {cloak: true});
  assert.equal(empty.hunt.cloaked, false);
  assert.equal(eventsOf(empty, 'alert').length, 1);
});

test('blessure, fuite suivie sur le globe et disparition bornée de la piste', () => {
  const s = scene('grazer', {origin: {lat: 89.99998, lon: 179.99}});
  const t = play(s, {action: 'blade', cloak: true}, 1.6);
  assert.equal(eventsOf(t, 'wound').length, 1);
  assert.equal(t.hunt.actors[s.id].mode, 'flee');
  assert.ok(rangeTo(t.log.exo, animals(t.log)[0], radius).distance > 5);
  assert.ok(t.hunt.tracks.length >= 3 && t.hunt.tracks.every(mark => mark.id === s.id));
  assert.ok(rangeTo(t.hunt.tracks[0], t.hunt.tracks.at(-1), radius).distance > 1);
  assert.ok(validBiosphere(t.log.biosphere));
  const later = play(t, {}, (wound.bleedTicks + wound.fadeTicks) * dt);
  assert.deepEqual(later.hunt.tracks, []);
  assert.ok(validBiosphere(later.log.biosphere));
});

test('les jeunes ne sont ni ennemis ni cibles ; une mort naturelle ne produit pas de prise ni de trace', () => {
  for (const edit of [{age: api.MATURITY - .01}, {energy: 0}]) {
    const s = scene('stalker', {edit});
    for (const action of ['blade', 'plasma', 'scan']) {
      const t = play(s, {action}, 3);
      assert.deepEqual(t.hunt.actors, {});
      assert.equal(eventsOf(t, 'wound').length, 0);
      assert.equal(t.hunt.save.takes.length, 0);
      assert.equal(t.hunt.tracks.length, 0);
      assert.equal(t.log.biosphere.regions[0].kills, 0);
      assert.ok(validBiosphere(t.log.biosphere));
    }
  }
});

test('encerclement, avertissement, charge non guidée ; esquive active, esquive latérale et une seule blessure par charge', () => {
  for (const role of ['stalker', 'alpha']) {
    const s = scene(role, {distance: 8});
    const tell = runUntil(s, 'tell');
    const a = animals(tell.log)[0];
    assert.ok(Math.abs(rangeTo(tell.log.exo, a, radius).bearing) > .2, 'la proie contourne réellement');
    const charged = runUntil(tell, 'charge');
    const hit = play(charged, {}, .8);
    assert.equal(eventsOf(hit, 'hurt').length, 1);
    assert.equal(hit.hunt.save.health, hunter.health - tuning.predators[role].damage);
    const dodge = play(charged, {action: 'dodge'}, .8);
    assert.equal(eventsOf(dodge, 'evaded').length, 1);
    assert.equal(dodge.hunt.save.health, hunter.health);
    assert.ok(dodge.hunt.save.stamina < hunter.stamina);
    const side = copy(tell);
    const heading = rangeTo(tell.log.exo, a, radius).bearing + Math.PI / 2;
    Object.assign(side.log.exo, ship(travel(tell.log.exo, heading, 4, radius)));
    const miss = play(side, {}, 1.8);
    assert.equal(eventsOf(miss, 'evaded').length, 1);
    assert.equal(miss.hunt.save.health, hunter.health);
  }
});

test('soin limité, interrompu par un mouvement ou un coup ; la défaite ne réapprovisionne pas', () => {
  let s = scene();
  s.hunt.save.health = 1;
  s.log.exo.motion = 1;
  const aborted = play(s, {action: 'heal'});
  assert.equal(eventsOf(aborted, 'healCancel').length, 1);
  assert.equal(aborted.hunt.save.kits, hunter.initialKits);
  s.log.exo.motion = 0;
  for (let i = 0; i < hunter.initialKits; i++) s = play(s, {action: 'heal'}, (hunter.healTicks + 1) * dt);
  assert.equal(s.hunt.save.kits, 0);
  assert.equal(s.hunt.save.health, Math.min(hunter.health, 1 + hunter.initialKits * hunter.heal));
  assert.equal(eventsOf(play(s, {action: 'heal'}), 'refused')[0].reason, 'kits');
  const threat = runUntil(scene('alpha'), 'charge');
  threat.hunt.save.health = 60;
  const hurt = play(threat, {action: 'heal'}, 1);
  assert.equal(eventsOf(hurt, 'healCancel').length, 1);
  assert.equal(hurt.hunt.save.health, 60 - tuning.predators.alpha.damage);
});

test('vraie navette : contrôle 8 Hz sans seconde fuite, sauvetage à bord, vol, état SPEE et archives intacts', () => {
  const s = land();
  s.log.biosphere.regions = [];
  const {id} = place(s.log, 'alpha', {distance: 6});
  s.hunt.save.kits = 0;
  const start = play(s, {action: 'scan'});
  const resident = log => log.biosphere.regions.flatMap(h => h.animals.filter(a => api.exoResidentId(h, a.seed) === id))[0];
  const before = copy(resident(start.log));
  api.stepBiosphere(start.log, .125, exoResidentControl(start.hunt, start.log));
  const after = resident(start.log);
  assert.equal(after.lat, before.lat);
  assert.equal(after.lon, before.lon);
  assert.ok(after.age > before.age && after.energy < before.energy);
  assert.ok(validSpace(start.log));
  const original = copy(start.log);
  const t = play(start, {}, 30);
  assert.ok(eventsOf(t, 'hurt').length > 1);
  assert.equal(eventsOf(t, 'defeat').length, 1);
  assert.equal(t.log.exo.phase, 'landed');
  assert.equal(t.log.exo.onFoot, false);
  assert.equal(t.log.exo.ship, null);
  assert.equal(t.log.exo.lat, start.log.exo.ship.lat);
  assert.equal(t.log.exo.lon, start.log.exo.ship.lon);
  assert.equal(t.hunt.save.health, hunter.rescueHealth);
  assert.equal(t.hunt.save.kits, 0);
  assert.deepEqual(t.hunt.save.catalogue, start.hunt.save.catalogue);
  assert.deepEqual(t.log.interstellar, start.log.interstellar);
  assert.deepEqual(copy(start.log), original);
  assert.ok(validExo(t.log) && validSpace(t.log) && validExoHuntState(t.hunt.save));
  assert.deepEqual(play(t, {action: 'plasma'}).events, []);
});

// Identical policy in all habitats: close approach, face the animal, one decision
// every 400 ms. No heal or scan. A shot is reserved for a fleeing wounded animal.
function fight(niche, index, dodge) {
  const w = destination('sys-' + (index + 100).toString(16).padStart(12, '0'));
  const terrain = api.makeTerrain(exoHuntBody(w));
  const r = terrain.radius;
  let s = scene(niche, {index, world: w, distance: 2.2});
  const {id} = s;
  for (let i = 0; i < 40 * clock.hz; i++) {
    const a = animals(s.log)[0];
    const actor = s.hunt.actors[id];
    const {distance, bearing} = rangeTo(s.log.exo, a, r);
    s.log.exo.heading = bearing;
    s.log.exo.pitch = Math.atan2(terrain.sample(a) + tuning.aim.targetM - s.log.exo.floor - tuning.aim.eyeM, distance);
    let action;
    if (i % 16 === 0) {
      if (dodge && actor?.mode === 'charge') action = 'dodge';
      else if (distance <= blade.range) action = 'blade';
      else if (actor?.mode === 'flee') action = 'plasma';
    }
    s = play(s, {action, cloak: i <= blade.startup});
    const won = eventsOf(s, 'fall').length > 0;
    if (won || eventsOf(s, 'defeat').length) {
      assert.ok(validBiosphere(s.log.biosphere) && validExoHuntState(s.hunt.save));
      return {won, seconds: (i + 1) * dt};
    }
  }
  return {won: false, seconds: 40, timeout: true};
}

test('équilibre mesuré : temps de combat et survie sur 24 mondes par profil, avec et sans esquive', t => {
  const metrics = {};
  for (const niche of ['grazer', 'stalker', 'alpha']) {
    metrics[niche] = [];
    for (const dodge of [false, true]) {
      const runs = Array.from({length: 24}, (_, i) => fight(niche, i, dodge));
      const wins = runs.filter(r => r.won).length;
      const mean = runs.reduce((sum, r) => sum + r.seconds, 0) / runs.length;
      const timeouts = runs.filter(r => r.timeout).length;
      t.diagnostic(`${niche}, esquive ${dodge} : ${wins}/${runs.length}, durée moyenne ${mean.toFixed(3)} s, hors délai ${timeouts}`);
      metrics[niche].push({wins, mean, timeouts});
    }
  }
  for (const entries of Object.values(metrics)) for (const row of entries) assert.equal(row.timeouts, 0);
  assert.equal(metrics.grazer[1].wins, 24);
  assert.ok(metrics.stalker[1].wins >= 18);
  assert.ok(metrics.alpha[1].wins > metrics.alpha[0].wins);
  assert.ok(metrics.grazer[1].mean < metrics.stalker[1].mean && metrics.stalker[1].mean < metrics.alpha[1].mean);
});

test('la lumière d’un feu tient les prédateurs à distance, sauf celui que le chasseur a blessé', () => {
  for (const niche of ['stalker', 'alpha']) {
    const s = scene(niche, {distance: 9}), fires = [{lat: s.log.exo.lat, lon: s.log.exo.lon}];
    let turn = s;
    for (let i = 0; i < 30 * clock.hz; i++) {
      turn = play(turn, {fires});
      assert.equal(eventsOf(turn, 'hurt').length + eventsOf(turn, 'tell').length, 0);
    }
    assert.equal(turn.hunt.save.health, hunter.health);
    assert.ok(rangeTo(turn.log.exo, animals(turn.log)[0], radius).distance > 12, niche);
    // The same wait in the dark is not safe.
    let dark = scene(niche, {distance: 9}), hurt = 0;
    for (let i = 0; i < 30 * clock.hz && !hurt; i++) { dark = play(dark); hurt += eventsOf(dark, 'hurt').length; }
    assert.ok(hurt, niche);
  }
  // A shot fired from the light ends the truce.
  const shot = scene('stalker', {distance: 9}), fires = [{lat: shot.log.exo.lat, lon: shot.log.exo.lon}];
  let turn = play(shot, {fires, action: 'plasma'}), told = 0;
  for (let i = 0; i < 40 * clock.hz && !told; i++) { turn = play(turn, {fires}); told += eventsOf(turn, 'tell').length; }
  assert.ok(told);
});
