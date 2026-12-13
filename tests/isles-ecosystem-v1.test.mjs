import assert from 'node:assert/strict';
import test from 'node:test';
import {F, living, eco, look, rules, YEAR, SEASON, dayOf} from './isles-ecosystem-helpers.mjs';

const OLD = Object.keys(living.species), NEW = Object.keys(eco.species), ALL = Object.keys(rules.species);
const SHAPES = ['bird', 'serpent', 'seal', 'flat', 'small', 'horse', 'cattle'];
const NOON = 12, MIDNIGHT = 0;
/** First day of the year on which a group is in `phase`, or -1. */
const dayIn = (species, phase, key = 'g') => { for (let d = 0; d < YEAR * 4; d++) if (F.islesEcosystemBreedingV1(rules, species, d, key).phase === phase) return d; return -1; };

test('about 160 real species, the new ones added beside the 77 of the living world', () => {
  assert.equal(OLD.length, 77);
  assert.ok(NEW.length >= 80, 'au moins 80 espèces nouvelles');
  assert.ok(ALL.length >= 155 && ALL.length <= 170, 'environ 160 espèces : ' + ALL.length);
  for (const id of NEW) assert.ok(!OLD.includes(id), id + ' n’existe pas déjà');
  assert.deepEqual(F.islesEcosystemValidateV1(rules), []);
});

test('every way of life is there: sea, air, small and large on land, eaters of meat and of plants', () => {
  const profiles = ALL.map(id => rules.profiles[id]);
  const count = test => profiles.filter(test).length;
  assert.ok(count(p => p.aquatic) >= 20, 'marins');
  assert.ok(count(p => p.flies) >= 30, 'aériens');
  assert.ok(count(p => !p.aquatic && !p.flies && p.mass < 15) >= 30, 'petits terrestres');
  assert.ok(count(p => !p.aquatic && !p.flies && p.mass >= 100) >= 25, 'grands terrestres');
  assert.ok(count(p => p.trophic === 'carnivore') >= 30 && count(p => p.trophic === 'herbivore') >= 30);
  assert.ok(count(p => p.trophic === 'charognard') >= 2 && count(p => p.resources.includes('charogne')) >= 10, 'charognards');
});

test('the new species use the format of the living world and spawn through islesFaunaV1 unchanged', () => {
  const keys = new Set(OLD.flatMap(id => Object.keys(living.species[id])));
  for (const id of NEW) {
    const s = eco.species[id];
    for (const key of Object.keys(s)) assert.ok(keys.has(key), id + '.' + key);
    for (const key of ['label', 'class', 'honor', 'health', 'damage', 'speed', 'temper', 'group', 'active']) assert.ok(s[key] !== undefined, id + '.' + key);
    assert.ok(F.islesFaunaProfileV1(id, s).habitat, id);
  }
  const before = JSON.stringify(living), merged = F.islesEcosystemFaunaRulesV1(living, rules);
  assert.equal(JSON.stringify(living), before, 'les données du monde vivant ne sont pas modifiées');
  assert.equal(Object.keys(merged.species).length, ALL.length);
  for (const island of Object.keys(living.islands)) {
    assert.deepEqual(merged.islands[island].fauna.slice(0, living.islands[island].fauna.length), living.islands[island].fauna);
    for (const id of eco.islands[island].fauna) assert.ok(merged.islands[island].fauna.includes(id));
  }
  for (const [id, list] of Object.entries(living.predation.preys)) assert.deepEqual(merged.predation.preys[id].slice(0, list.length), list);
  assert.ok(merged.predation.preys.leopard.includes('gazelle') && merged.predation.preys.orque.includes('phoque'));
  assert.equal(merged.predation.preys.aigle, undefined, 'un rapace n’est pas piloté par la poursuite au sol');
  assert.equal(merged.roadTypes, living.roadTypes);
});

test('each species is at its place: its island gives it something to eat', () => {
  for (const island of Object.values(rules.islands)) {
    const web = F.islesEcosystemFoodWebV1(rules, island.id);
    for (const id of island.fauna) assert.ok(web.eats[id].length > 0, id + ' sur ' + island.id);
  }
  assert.ok(rules.islands['frost-isle'].fauna.includes('narval') && !rules.islands.tallgrass.fauna.includes('narval'));
  assert.ok(rules.islands.tallgrass.fauna.includes('elephant') && rules.islands.verdant.fauna.includes('paresseux'));
});

test('the food chain is complete: plants, grazers, hunters, scavengers', () => {
  const web = F.islesEcosystemFoodWebV1(rules, 'tallgrass');
  assert.ok(web.eats.gnou.includes('@herbe') && web.eatenBy.gnou.includes('lion') && web.eatenBy.gnou.includes('lycaon'));
  assert.ok(web.eats.vautour.includes('@charogne') && web.eatenBy['@charogne'].includes('hyene'));
  assert.ok(web.eatenBy['@herbe'].length >= 5);
  const north = F.islesEcosystemFoodWebV1(rules, 'frost-isle');
  assert.ok(north.eats.hareng.includes('@plancton') && north.eatenBy.hareng.includes('morue') && north.eatenBy.morue.includes('phoque') && north.eatenBy.phoque.includes('orque'));
  // Every wild species that is not at the top is eaten by something somewhere, or ends as carrion.
  const eaten = new Set(Object.values(rules.profiles).flatMap(p => p.prey));
  assert.ok(ALL.filter(id => eaten.has(id)).length >= 80);
});

test('every new species has a dedicated simple shape, and a silhouette the scene already draws', () => {
  const merged = F.islesEcosystemLookRulesV1(look, rules);
  for (const id of NEW) {
    const form = F.islesEcosystemFormV1(rules, id);
    assert.ok(form && form.parts.length >= 3, id);
    for (const part of form.parts) { assert.ok(part.size.every(v => Number.isFinite(v) && v > 0), id); assert.ok(part.at.every(Number.isFinite), id); assert.match(part.color, /^#[0-9a-f]{6}$/); }
    assert.ok(Math.max(...form.parts.map(p => p.size[2])) <= form.length * 1.01, id);
    assert.ok(SHAPES.includes(merged.animals.species[id].shape), id);
    assert.ok(F.islesAnimalLookV1(id, id + ':1', merged).shape, id);
  }
  for (const id of Object.keys(look.animals.species)) assert.equal(merged.animals.species[id], look.animals.species[id]);
  const adult = F.islesEcosystemFormV1(rules, 'elephant'), calf = F.islesEcosystemFormV1(rules, 'elephant', 0.5);
  assert.ok(Math.abs(calf.length - adult.length / 2) < 1e-9 && calf.parts.length === adult.parts.length);
  assert.ok(adult.parts.length > F.islesEcosystemFormV1(rules, 'hippopotame').parts.length, 'la trompe et les oreilles');
  assert.equal(F.islesEcosystemFormV1(rules, 'lion'), null);
});

test('seasons turn over a year of game days and carry their name on each island', () => {
  assert.equal(F.islesEcosystemSeasonV1(rules, 0).name, 'printemps');
  assert.equal(F.islesEcosystemSeasonV1(rules, SEASON).name, 'été');
  assert.equal(F.islesEcosystemSeasonV1(rules, YEAR - 1).name, 'hiver');
  assert.equal(F.islesEcosystemSeasonV1(rules, YEAR).name, 'printemps');
  assert.equal(F.islesEcosystemSeasonV1(rules, YEAR * 3 + 1).year, 3);
  assert.equal(F.islesEcosystemSeasonLabelV1(rules, 'frost-isle', dayOf('hiver')), 'nuit polaire');
  assert.ok(F.islesEcosystemPlantGrowthV1(rules, 'hollowpine', dayOf('été') + SEASON / 2) > F.islesEcosystemPlantGrowthV1(rules, 'hollowpine', dayOf('hiver') + SEASON / 2));
});

test('migrants come and go with the seasons', () => {
  assert.equal(F.islesEcosystemPresenceV1(rules, 'baleine-a-bosse', 'frost-isle', dayOf('été')), 1);
  assert.equal(F.islesEcosystemPresenceV1(rules, 'baleine-a-bosse', 'frost-isle', dayOf('hiver')), 0);
  assert.equal(F.islesEcosystemPresenceV1(rules, 'baleine-a-bosse', 'halcyon-cay', dayOf('hiver')), 1);
  assert.equal(F.islesEcosystemPresenceV1(rules, 'oie', 'saltmarsh', dayOf('été')), 0);
  assert.equal(F.islesEcosystemPresenceV1(rules, 'lion', 'tallgrass', dayOf('hiver')), 1);
  const away = F.islesEcosystemActivityV1(rules, 'hirondelle', {islandId: 'calder', hour: NOON, day: dayOf('hiver')});
  assert.equal(away.behaviour, 'migration'); assert.equal(away.present, false); assert.ok(away.text.length > 0);
});

test('each species keeps its hours, and the weather and the winter change what it does', () => {
  const at = (species, islandId, hour, day, more = {}) => F.islesEcosystemActivityV1(rules, species, {islandId, hour, day, ...more});
  const summer = dayOf('été') + 6, winter = dayOf('hiver') + 6;
  assert.equal(at('loup', 'hollowpine', NOON, summer).behaviour, 'repos');
  assert.equal(at('loup', 'hollowpine', MIDNIGHT, summer).active, true);
  assert.equal(at('aigle', 'hollowpine', MIDNIGHT, summer).active, false);
  assert.equal(at('cerf', 'hollowpine', 6, summer).active, true);
  assert.equal(at('ours-brun', 'hollowpine', 6, winter).behaviour, 'hibernation');
  assert.equal(at('ours-polaire', 'frost-isle', NOON, winter).active, true, 'l’ours polaire ne dort pas l’hiver');
  assert.notEqual(at('vipere', 'solana', NOON, winter).behaviour, 'hibernation', 'pas d’hiver froid à Solana');
  assert.equal(at('aigle', 'hollowpine', NOON, summer, {weatherType: 'orage'}).behaviour, 'abri');
  assert.ok(at('grenouille', 'saltmarsh', MIDNIGHT, summer, {weatherType: 'pluie'}).level > at('grenouille', 'saltmarsh', MIDNIGHT, summer, {weatherType: 'clair'}).level);
  assert.ok(at('gnou', 'tallgrass', NOON, summer, {weatherType: 'canicule'}).level < 1);
  // A hungry hunter goes out of its hours.
  assert.equal(at('loup', 'hollowpine', NOON, summer, {hoursSinceMeal: 40}).active, true);
});

test('breeding is a visible cycle: courtship, gestation, young at the den, young that follow', () => {
  const seen = [];
  for (let d = dayOf('automne'); d < dayOf('automne') + YEAR; d++) { const phase = F.islesEcosystemBreedingV1(rules, 'cerf', d).phase; if (seen[seen.length - 1] !== phase) seen.push(phase); }
  assert.deepEqual(seen.slice(0, 4), ['parade', 'gestation', 'petits', 'croissance']);
  assert.equal(F.islesEcosystemBreedingV1(rules, 'cerf', dayOf('automne')).phase, 'parade', 'le brame à l’automne');
  const born = dayIn('cerf', 'petits');
  assert.equal(F.islesEcosystemSeasonV1(rules, born).name, 'printemps', 'les faons naissent au printemps');
  const early = F.islesEcosystemBreedingV1(rules, 'cerf', born), late = F.islesEcosystemBreedingV1(rules, 'cerf', dayIn('cerf', 'croissance') + 8);
  assert.ok(early.hasYoung && late.hasYoung && late.youngScale > early.youngScale && late.youngScale < 1);
  assert.equal(F.islesEcosystemBreedingV1(rules, 'loup', dayIn('loup', 'petits')).youngAtDen, true);
  assert.equal(F.islesEcosystemBreedingV1(rules, 'loup', dayIn('loup', 'petits')).den, 'tanière');
  // A species that breeds all year gives each group its own date; an elephant calves every few years.
  const phases = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(key => F.islesEcosystemBreedingV1(rules, 'gazelle', 5, key).phase));
  assert.ok(phases.size >= 2);
  assert.ok(dayIn('elephant', 'petits', 'h1') >= 0);
  for (const id of ALL) assert.ok(dayIn(id, 'parade') >= 0 && dayIn(id, 'petits') >= 0 || rules.profiles[id].breed.care === 0, id);
});

test('young and mothers are members of the group, and killing them costs honour', () => {
  const day = dayIn('cerf', 'croissance') + 2, roles = [0, 1, 2, 3, 4, 5, 6, 7].map(i => F.islesEcosystemMemberV1(rules, 'cerf', '3:4:0', i, 8, day));
  assert.ok(roles.some(r => r.role === 'jeune') && roles.some(r => r.role === 'mère') && roles.some(r => r.role === 'adulte'));
  assert.equal(roles[7].role, 'jeune'); assert.ok(roles[7].scale < 1 && roles[7].label.includes('jeune'));
  assert.deepEqual(roles, [0, 1, 2, 3, 4, 5, 6, 7].map(i => F.islesEcosystemMemberV1(rules, 'cerf', '3:4:0', i, 8, day)));
  assert.ok([0, 1, 2, 3, 4, 5, 6, 7].every(i => F.islesEcosystemMemberV1(rules, 'cerf', '3:4:0', i, 8, dayOf('automne')).role === 'adulte'), 'pas de faon pendant le brame');
  const young = F.islesEcosystemKillHonorV1(rules, 'cerf', 'jeune'), mother = F.islesEcosystemKillHonorV1(rules, 'cerf', 'mère');
  assert.equal(young.honor, eco.honor.young); assert.equal(mother.honor, eco.honor.mother); assert.ok(mother.honor < young.honor && young.honor < 0);
  assert.ok(young.text.length > 0 && mother.text.length > 0);
  assert.equal(F.islesEcosystemKillHonorV1(rules, 'cerf', 'adulte'), null);
  assert.equal(F.islesEcosystemKillHonorV1(rules, 'lamantin', 'adulte').reason, 'protected');
  assert.ok(F.islesEcosystemKillHonorV1(rules, 'lamantin', 'mère').honor < mother.honor);
  assert.ok(Math.abs(F.islesEcosystemKillHonorV1(rules, 'rat', 'jeune').honor) < Math.abs(young.honor));
});

test('a predator goes through its hunting cycle between two meals', () => {
  const meal = rules.profiles.lion.hunt.mealHours;
  assert.equal(F.islesEcosystemHuntCycleV1(rules, 'lion', 1).phase, 'repu');
  assert.equal(F.islesEcosystemHuntCycleV1(rules, 'lion', 1).hunts, false);
  assert.equal(F.islesEcosystemHuntCycleV1(rules, 'lion', meal * 0.8).phase, 'quete');
  const hungry = F.islesEcosystemHuntCycleV1(rules, 'lion', meal * 1.5);
  assert.equal(hungry.phase, 'affame'); assert.ok(hungry.anyHour && hungry.rangeFactor > 1);
  assert.equal(F.islesEcosystemHuntCycleV1(rules, 'lion', meal * 5).phase, 'famine');
  assert.notEqual(rules.profiles.lion.hunt.mode, rules.profiles.guepard.hunt.mode);
  assert.ok(rules.profiles.crocodile.hunt.mealHours > rules.profiles.loup.hunt.mealHours);
});

test('animals answer people each in their way', () => {
  const react = (species, ctx) => F.islesEcosystemHumanReactionV1(rules, species, ctx).reaction;
  assert.equal(react('lapin', {distance: 10}), 'fuite');
  assert.equal(react('lapin', {distance: 200}), 'ignore');
  assert.equal(react('cerf', {distance: 85}), 'ignore'); assert.equal(react('cerf', {distance: 85, armed: true}), 'fuite');
  assert.equal(react('ours-brun', {distance: 30}), 'menace'); assert.equal(react('ours-brun', {distance: 30, hasYoung: true}), 'attaque');
  assert.equal(react('lion', {distance: 80}), 'ignore'); assert.equal(react('lion', {distance: 80, hunger: 'affame'}), 'attaque');
  assert.equal(react('buffle', {distance: 20}), 'menace'); assert.equal(react('buffle', {distance: 20, hurt: true}), 'attaque');
  assert.equal(react('rat', {distance: 5}), 'ecart');
  assert.equal(react('chien-de-berger', {distance: 40}), 'alerte');
  assert.equal(react('vache', {distance: 5}), 'fuite'); assert.equal(react('vache', {distance: 30}), 'ignore');
  assert.equal(react('ours-noir', {distance: 100, hunger: 'famine'}), 'pillage');
  assert.equal(react('baleine-a-bosse', {distance: 5}), 'ignore');
  for (const stance of ['élevage', 'domestique', 'commensal', 'ravageur', 'attaque', 'fuite', 'défense', 'indifférent']) assert.ok(ALL.some(id => rules.profiles[id].humans.stance === stance), stance);
});

test('herds, packs, schools, pairs and loners take their shape', () => {
  assert.equal(F.islesEcosystemGroupV1(rules, 'loup').kind, 'meute');
  assert.equal(F.islesEcosystemGroupV1(rules, 'hareng').kind, 'banc');
  assert.equal(F.islesEcosystemGroupV1(rules, 'gnou').kind, 'harde');
  assert.equal(F.islesEcosystemGroupV1(rules, 'cygne').kind, 'couple');
  assert.equal(F.islesEcosystemGroupV1(rules, 'jaguar').kind, 'solitaire');
  assert.ok(F.islesEcosystemGroupV1(rules, 'loup').territory > F.islesEcosystemGroupV1(rules, 'lapin').territory);
  const school = F.islesEcosystemFormationV1(rules, 'hareng', 12, 'k', 0.3), herd = F.islesEcosystemFormationV1(rules, 'gnou', 12, 'k', 2), pack = F.islesEcosystemFormationV1(rules, 'loup', 5, 'k', 1.5);
  assert.equal(school.length, 12);
  assert.ok(school.some(p => p.y !== 0) && herd.every(p => p.y === 0));
  const reach = list => Math.max(...list.map(p => Math.hypot(p.x, p.z)));
  assert.ok(reach(school) < reach(herd));
  assert.ok(herd[0].sentinel && !herd[1].sentinel && pack.every(p => !p.sentinel));
  assert.ok(pack[0].x < 0 && pack[4].x > 0, 'la meute s’ouvre en croissant');
  assert.deepEqual(herd, F.islesEcosystemFormationV1(rules, 'gnou', 12, 'k', 2));
  assert.deepEqual(F.islesEcosystemFormationV1(rules, 'jaguar', 1, 'k'), [{x: 0, y: 0, z: 0, sentinel: false}]);
});
