import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {api, copy, demo, destination, dt, eventsOf, jd, land, place, play, scene, specimen, tuning, world} from './spee-exo-fixture.mjs';

const {analyseExoAnimal, exoHuntBody, exoSpecies, exoNiche, exoProtection, exoSurveyProgress, fileExoSurvey,
  validExoHuntState, newExoHuntState, readExoHuntState, encodeExoHuntState} = api;
const campaign = Object.values(JSON.parse(readFileSync(new URL('../app/game/spee/data/exoCampaignBeasts.json', import.meta.url), 'utf8')).beasts).map(b => b.name);
const niches = Object.keys(tuning.bestiary.species);

test('espèces stables, prononçables et accessibles aux graines des deux rôles, même après sortie du cache stellaire', () => {
  const worlds = [world, destination(demo, 'moon'), destination('system-nivalis'),
    ...Array.from({length: 12}, (_, i) => destination('sys-' + i.toString(16).padStart(12, '0')))];
  const first = niches.map(n => exoSpecies(world, n));
  const climates = new Set(), names = new Set();
  for (const w of worlds) {
    const local = new Set();
    for (const niche of niches) {
      const a = specimen(w, niche);
      const {card, protection} = analyseExoAnimal(w, a);
      assert.deepEqual(card, exoSpecies(w, niche));
      assert.deepEqual(card, analyseExoAnimal(w, {...a, age: 312, energy: .4}).card);
      assert.equal(exoNiche(w, a), niche);
      assert.equal(protection, a.hunter ? 'worthy' : 'helpless');
      assert.equal(card.biome, exoHuntBody(w).biome);
      assert.ok(/^\p{Lu}\p{Ll}{4,10}$/u.test(card.name) || campaign.includes(card.name), card.name);
      assert.ok(card.lengthCm > 0 && card.hp > 0 && Number.isFinite(card.thermalDeltaK));
      assert.equal(card.huntValue > 0, a.hunter);
      assert.ok(card.diet && card.temperament && card.attack && card.weakSpot.includes('·'));
      local.add(card.name); names.add(card.name); climates.add(card.biome);
    }
    assert.equal(local.size, niches.length);
  }
  assert.ok(names.size > worlds.length * 3 && climates.size > 1);
  assert.deepEqual(niches.map(n => exoSpecies(world, n)), first);
  assert.notDeepEqual(first, niches.map(n => exoSpecies(worlds[1], n)));
  assert.equal(analyseExoAnimal(world, {...specimen(world, 'alpha'), energy: 0}), undefined);
});

test('seuls les mondes interstellaires de surface sont admis, aucun alias terrestre ou solaire', () => {
  const station = destination(demo, 'station');
  for (const w of [station, {system: 'sol', body: 'earth'}, {...world, body: 'earth'},
    {system: 'system-nivalis', body: world.body}, {...world, body: world.body + '-faux'}]) {
    assert.equal(exoHuntBody(w), undefined);
    assert.equal(exoSpecies(w, 'stalker'), undefined);
    assert.equal(fileExoSurvey([], w, 'stalker', jd).status, 'invalid');
    assert.equal(exoSurveyProgress([], w).total, 0);
  }
});

test('analyse dirigée réelle, prime de première fiche puis de relevé complet, reprise et nouvelle lune', () => {
  let hunt = api.createExoHunt();
  hunt.save.charge = 13;
  for (const [i, niche] of niches.entries()) {
    const {log} = scene(niche, {distance: 8});
    const before = copy(hunt);
    const turn = play({hunt, log}, {action: 'scan', cloak: true});
    assert.deepEqual(hunt, before);
    const [event] = eventsOf(turn, 'scan');
    const last = i === niches.length - 1;
    assert.equal(event.card.niche, niche);
    assert.equal(event.bonus, tuning.survey.first + (last ? tuning.survey.complete : 0));
    assert.equal(event.completed, last);
    assert.ok(turn.hunt.save.charge > before.save.charge);
    const progress = exoSurveyProgress(turn.hunt.save.catalogue, world);
    assert.equal(progress.cards.length, i + 1);
    assert.equal(progress.total, niches.length);
    assert.equal(progress.complete, last);
    const again = play(turn, {action: 'scan', cloak: true, jd: jd + 4});
    assert.equal(eventsOf(again, 'scan')[0].bonus, 0);
    assert.deepEqual(again.hunt.save.catalogue, turn.hunt.save.catalogue);
    const raw = encodeExoHuntState(again.hunt.save, null);
    const read = readExoHuntState(raw);
    assert.equal(read.status, 'ok');
    hunt = api.createExoHunt(read.state);
  }
  const moon = destination(demo, 'moon');
  const here = exoSurveyProgress(hunt.save.catalogue, world);
  assert.equal(here.points, tuning.survey.first * niches.length + tuning.survey.complete);
  assert.equal(exoSurveyProgress(hunt.save.catalogue, moon).cards.length, 0);
  const away = play({hunt, log: scene('grazer', {world: moon}).log}, {action: 'scan'});
  assert.equal(eventsOf(away, 'scan')[0].bonus, tuning.survey.first);
  assert.equal(away.hunt.save.catalogue.length, 2);
  assert.deepEqual(exoSurveyProgress(away.hunt.save.catalogue, world), here);
  assert.equal(away.hunt.save.honor, 0);
});

test('lecture du masque : statut individuel, portée, cap, masque retiré, obstacle de la navette', () => {
  for (const protection of ['pregnant', 'nursing', 'helpless', 'worthy']) {
    const s = scene('stalker', {protection});
    assert.equal(exoProtection(world, s.a), protection);
    const [event] = eventsOf(play(s, {action: 'scan'}), 'scan');
    assert.equal(event.protection, protection);
  }
  const behind = scene('alpha', {bearing: Math.PI});
  const tooFar = scene('stalker', {distance: tuning.survey.range + 2});
  const blocked = scene('alpha', {distance: 16});
  blocked.log.exo.ship = {...api.travel(blocked.log.exo, 0, 9, exoHuntBody(world).radius), heading: 0};
  for (const s of [behind, tooFar, blocked, scene(), scene('runner', {edit: {age: api.MATURITY - 1}})]) {
    assert.deepEqual(play(s, {action: 'scan'}).hunt.save.catalogue, []);
  }
  assert.deepEqual(play(scene('stalker'), {action: 'scan', maskOn: false}).hunt.save.catalogue, []);
});

test('la faiblesse analysée augmente les dégâts du bon côté, pas ceux d’un autre angle', () => {
  const card = exoSpecies(world, 'alpha');
  function shot(known, delta) {
    const side = {front: 0, back: Math.PI, flank: Math.PI / 2}[card.weakSide];
    const s = scene('alpha', {heading: api.wrap(Math.PI + side + delta), distance: 8});
    if (known) s.hunt.save.catalogue = fileExoSurvey([], world, 'alpha', jd).catalogue;
    return eventsOf(play(s, {action: 'plasma'}), 'wound')[0];
  }
  assert.equal(shot(false, 0).weak, false);
  assert.equal(shot(true, Math.PI / 2).damage, tuning.plasma.damage);
  assert.equal(shot(true, 0).damage, Math.round(tuning.plasma.damage * tuning.aim.weakFactor));
});

test('forage profond confirmé : un seul soin par monde, ni sur G manqué ni sur un trou superficiel', () => {
  const s = land();
  s.log.biosphere.regions = [];
  const start = s.hunt.save.kits;
  for (let i = 0; i < 3; i++) {
    assert.ok(api.exoCommand(s.log, 'dig'));
    const turn = play(s, {action: 'core'}, dt);
    s.hunt = turn.hunt;
    assert.equal(s.hunt.save.kits, start + (i === 2 ? tuning.survey.coreKits : 0));
  }
  assert.ok(exoSurveyProgress(s.hunt.save.catalogue, world).core);
  const restored = readExoHuntState(encodeExoHuntState(s.hunt.save, null));
  assert.equal(restored.status, 'ok');
  s.hunt = api.createExoHunt({...restored.state, kits: 0});
  assert.equal(play(s, {action: 'core'}).hunt.save.kits, 0);
  assert.ok(api.validSpace(s.log));
});

test('livre plein : conserver les primes anciennes, compléter le monde connu, refuser les doublons et les champs libres', () => {
  let catalogue = [];
  for (let i = 0; i < tuning.limits.worlds; i++) {
    const w = destination('sys-' + i.toString(16).padStart(12, '0'));
    catalogue = fileExoSurvey(catalogue, w, 'runner', jd).catalogue;
  }
  const state = {...newExoHuntState(), catalogue};
  assert.ok(validExoHuntState(state));
  const full = fileExoSurvey(catalogue, world, 'grazer', jd);
  assert.equal(full.status, 'full');
  assert.equal(full.bonus, 0);
  assert.equal(full.catalogue, catalogue);
  const old = catalogue[0];
  assert.equal(fileExoSurvey(catalogue, old, 'runner', jd).bonus, 0);
  assert.equal(fileExoSurvey(catalogue, old, 'alpha', jd).bonus, tuning.survey.first);
  for (const bad of [[...catalogue, old], [old, old], [{...old, body: 'earth'}], [{...old, core: 'yes'}],
    [{...old, sightings: [...old.sightings, ...old.sightings]}], [{...old, sightings: [{niche: '__proto__', jd}]}],
    [{...old, sightings: [{niche: 'runner', jd: Infinity}]}], [{...old, name: 'test'}], [null]]) {
    assert.equal(validExoHuntState({...state, catalogue: bad}), false);
  }
});

test('une visée entre deux adultes ne scanne que le plus proche', () => {
  const s = scene('runner', {distance: 9});
  place(s.log, 'stalker', {distance: 3});
  const scan = eventsOf(play(s, {action: 'scan'}), 'scan');
  assert.equal(scan.length, 1);
  assert.equal(scan[0].card.niche, 'stalker');
});
