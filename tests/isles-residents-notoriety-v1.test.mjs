import assert from 'node:assert/strict';
import test from 'node:test';
import {F, R, people, clone} from './isles-residents-v1.helper.mjs';

const N = R.notoriety, ALERT_MAX = people.alert.max, WORLD = {alertMax: ALERT_MAX, islands: people.islands};
const CITY = 'calder', NEIGHBOUR = 'eastbank', REMOTE = 'frost-isle';
const MANY = 40;
const witness = (state, kind, island = CITY, minute = 0) => F.islesNotorietyWitnessV1(state, R, island, {kind, minute}, WORLD);
/** The state after the same event repeated. */
const repeat = (state, kind, times, island = CITY) => { for (let i = 0; i < times; i++) state = witness(state, kind, island, i).state; return state; };
const scoreOf = (state, island = CITY) => F.islesNotorietyOfV1(state, island).score;

test('les données de la notoriété sont cohérentes', () => {
  assert.equal(N.tiers[0].from, 0);
  N.tiers.forEach((tier, index) => {
    assert.ok(tier.id && tier.label && Array.isArray(N.rumors[tier.id]) && N.rumors[tier.id].length > 0, tier.id + ' a ses rumeurs');
    if (index === 0) return;
    const before = N.tiers[index - 1];
    assert.ok(tier.from > before.from && tier.from <= N.max, tier.id);
    // Plus l'île sait, plus elle se défend.
    assert.ok(tier.effects.reportSecondsFactor <= before.effects.reportSecondsFactor, tier.id + ' : appels plus rapides');
    assert.ok(tier.effects.alertDecayFactor >= before.effects.alertDecayFactor, tier.id + ' : alerte plus tenace');
    assert.ok(tier.effects.alertFloor >= before.effects.alertFloor && tier.effects.alertFloor < ALERT_MAX, tier.id);
    assert.ok(tier.effects.serviceDelayFactor <= before.effects.serviceDelayFactor, tier.id + ' : secours plus prompts');
    assert.ok(tier.effects.nightOutFactor <= before.effects.nightOutFactor, tier.id + ' : rues plus vides la nuit');
  });
  for (const tier of N.tiers) {
    for (const id of Object.keys(tier.effects.reactionBias)) assert.ok(R.reactions.kinds[id], tier.id + ' : réaction ' + id);
    for (const type of Object.keys(tier.effects.patrols)) assert.ok(people.types[type], tier.id + ' : patrouille ' + type);
    for (const rumor of N.rumors[tier.id]) {
      assert.ok(rumor.text.length > 10 && typeof rumor.vrai === 'boolean');
      if (rumor.fact) assert.ok(N.facts[rumor.fact], 'fait ' + rumor.fact);
    }
  }
  for (const [id, event] of Object.entries(N.events)) {
    assert.ok(event.label && event.gain > 0, id);
    if (event.fact) assert.ok(N.facts[event.fact], id + ' : fait ' + event.fact);
    if (event.forget) assert.ok(N.facts[event.forget], id);
    if (event.child) assert.ok(R.children.consequences[id], id + ' a sa conséquence');
  }
  for (const id of Object.keys(R.children.consequences)) assert.ok(N.events[id]?.child, id + ' est un événement de notoriété');
  assert.ok(N.tiers.some(tier => tier.id === N.spread.fromTier));
  assert.ok(Object.values(people.islands).some(island => island.responder === N.isolatedResponder));
  for (const id of Object.keys(N.codeKnown.reactionBias)) assert.ok(R.reactions.kinds[id], id);
});

test('un témoin fait monter la notoriété de son île et d’elle seule', () => {
  const start = F.createIslesNotorietyV1();
  const {state, outcome} = witness(start, 'apercu');
  assert.deepEqual([outcome.gain, outcome.score, outcome.tier, outcome.factLearned], [N.events.apercu.gain, N.events.apercu.gain, 'inconnu', 'silhouette']);
  assert.deepEqual([outcome.honor, outcome.alertLevel, outcome.panic], [0, 0, false]);
  assert.equal(scoreOf(state, NEIGHBOUR), 0);
  assert.deepEqual(start, F.createIslesNotorietyV1(), 'l’état de départ n’est pas modifié');
  assert.equal(witness(state, 'apercu').outcome.factLearned, null, 'un fait ne s’apprend qu’une fois');
  const unknown = witness(state, 'evenement-inconnu');
  assert.equal(unknown.state, state);
  assert.equal(unknown.outcome.gain, 0);
  assert.deepEqual(clone(state), state, 'données simples, sauvegardables telles quelles');
  assert.deepEqual(witness(start, 'apercu'), {state, outcome}, 'même état, même événement, même résultat');
});

test('les preuves et les morts font franchir les paliers, jusqu’à la traque', () => {
  let state = F.createIslesNotorietyV1();
  const reached = ['inconnu'];
  for (let i = 0; i < MANY; i++) {
    const {state: next, outcome} = witness(state, 'video', CITY, i);
    assert.equal(outcome.tierChanged, outcome.tier !== reached[reached.length - 1]);
    if (outcome.tierChanged) reached.push(outcome.tier);
    state = next;
  }
  assert.deepEqual(reached, N.tiers.map(tier => tier.id), 'tous les paliers dans l’ordre');
  const island = F.islesNotorietyOfV1(state, CITY);
  assert.deepEqual([island.score, island.peak, island.evidence, island.events], [N.max, N.max, MANY, MANY], 'le score est plafonné');
  assert.equal(F.islesNotorietyTierV1(R, 0).id, 'inconnu');
  assert.equal(F.islesNotorietyTierV1(R, N.tiers[2].from).id, N.tiers[2].id);
  assert.equal(F.islesNotorietyTierV1(R, N.tiers[2].from - 0.01).id, N.tiers[1].id);
});

test('une île célèbre fait parler d’elle ailleurs, moins sur les îles isolées', () => {
  const legend = N.tiers.find(tier => tier.id === N.spread.fromTier).from;
  let state = F.createIslesNotorietyV1();
  while (scoreOf(state) + N.events.video.gain < legend) state = witness(state, 'video').state;
  assert.equal(scoreOf(state, NEIGHBOUR), 0, 'sous le palier, rien ne sort de l’île');
  state = repeat(state, 'video', 4);
  const near = scoreOf(state, NEIGHBOUR), remote = scoreOf(state, REMOTE);
  assert.ok(near > 0 && remote > 0 && remote < near, near + ' / ' + remote);
  assert.ok(near < scoreOf(state), 'jamais plus connue ailleurs que chez elle');
  assert.deepEqual(F.islesNotorietyOfV1(state, NEIGHBOUR).facts, [], 'les faits ne voyagent pas sans témoin');
  const alone = F.islesNotorietyWitnessV1(state, R, CITY, {kind: 'video'}, {alertMax: ALERT_MAX}).state;
  assert.equal(scoreOf(alone, NEIGHBOUR), near, 'sans liste d’îles, rien ne se propage');
});

test('le temps fait oublier, mais pas les preuves filmées', () => {
  const sightings = repeat(F.createIslesNotorietyV1(), 'apercu', 10), score = scoreOf(sightings);
  const later = F.stepIslesNotorietyV1(sightings, R, 3);
  assert.equal(scoreOf(later), score - 3 * N.decayPerDay);
  assert.equal(later.day, 3);
  assert.equal(F.stepIslesNotorietyV1(later, R, 3), later, 'le même jour ne compte pas deux fois');
  assert.equal(F.stepIslesNotorietyV1(later, R, 1), later, 'on ne remonte pas le temps');
  assert.equal(scoreOf(F.stepIslesNotorietyV1(later, R, 400)), 0);
  assert.equal(F.islesNotorietyOfV1(F.stepIslesNotorietyV1(later, R, 400), CITY).peak, score, 'le sommet atteint reste en mémoire');
  const filmed = repeat(F.createIslesNotorietyV1(), 'video', 3);
  assert.equal(scoreOf(F.stepIslesNotorietyV1(filmed, R, 400)), 3 * N.evidenceFloor, 'une vidéo ne s’oublie pas');
});

test('un enfant effrayé coûte l’honneur et porte l’alerte au maximum', () => {
  const first = witness(F.createIslesNotorietyV1(), 'enfant-effraye', CITY, 10), cost = R.children.consequences['enfant-effraye'];
  assert.deepEqual([first.outcome.honor, first.outcome.alertLevel, first.outcome.panic, first.outcome.panicMeters], [cost.honor, ALERT_MAX, true, cost.panicMeters]);
  assert.ok(first.outcome.honor < 0 && first.outcome.gain === N.events['enfant-effraye'].gain);
  // Dans la foulée : l'honneur n'est pas repris, l'alerte et la panique si.
  const again = witness(first.state, 'enfant-effraye', CITY, 10 + N.childCooldownMinutes / 2);
  assert.deepEqual([again.outcome.honor, again.outcome.alertLevel, again.outcome.panic], [0, ALERT_MAX, true]);
  const afterwards = witness(again.state, 'enfant-effraye', CITY, 10 + N.childCooldownMinutes);
  assert.equal(afterwards.outcome.honor, cost.honor);
  const kill = witness(F.createIslesNotorietyV1(), 'adulte-tue-devant-enfant'), worse = R.children.consequences['adulte-tue-devant-enfant'];
  assert.deepEqual([kill.outcome.honor, kill.outcome.alertLevel, kill.outcome.panic], [worse.honor, ALERT_MAX, true]);
  assert.ok(kill.outcome.honor < cost.honor && kill.outcome.gain > first.outcome.gain);
  // Une île sans service entend la même alerte : la limite vaut partout.
  assert.equal(witness(F.createIslesNotorietyV1(), 'enfant-effraye', REMOTE).outcome.alertLevel, ALERT_MAX);
});

test('l’île comprend le code du chasseur, et l’oublie au premier innocent tué', () => {
  const armed = witness(F.createIslesNotorietyV1(), 'arme-tue');
  assert.equal(armed.outcome.factLearned, 'code');
  assert.equal(F.islesNotorietyOfV1(armed.state, CITY).armedKills, 1);
  const calm = F.islesNotorietyEffectsV1(armed.state, R, CITY), tier = F.islesNotorietyTierV1(R, scoreOf(armed.state));
  for (const [id, factor] of Object.entries(N.codeKnown.reactionBias)) assert.equal(calm.reactionBias[id], (tier.effects.reactionBias[id] ?? 1) * factor, id);
  assert.deepEqual(F.islesNotorietyKnowledgeV1(armed.state, R, CITY), [N.facts.code]);
  const fault = witness(armed.state, 'civil-tue');
  assert.ok(!F.islesNotorietyOfV1(fault.state, CITY).facts.includes('code'));
  assert.equal(F.islesNotorietyOfV1(fault.state, CITY).civilKills, 1);
  assert.equal(witness(fault.state, 'arme-tue').outcome.factLearned, null, 'la confiance ne revient pas');
  assert.deepEqual(F.islesNotorietyEffectsV1(fault.state, R, CITY).reactionBias, F.islesNotorietyTierV1(R, scoreOf(fault.state)).effects.reactionBias);
  assert.deepEqual(F.islesNotorietyKnowledgeV1(F.createIslesNotorietyV1(), R, CITY), []);
});

test('la notoriété change l’île : appels plus rapides, alerte plus tenace, plancher d’alerte, couvre-feu', () => {
  const quiet = F.islesNotorietyEffectsV1(F.createIslesNotorietyV1(), R, CITY), hunted = F.islesNotorietyEffectsV1(repeat(F.createIslesNotorietyV1(), 'video', MANY), R, CITY);
  assert.deepEqual([quiet.tier, quiet.alertFloor, quiet.curfew, quiet.score], ['inconnu', 0, false, 0]);
  assert.deepEqual([hunted.tier, hunted.curfew, hunted.score], [N.tiers[N.tiers.length - 1].id, true, N.max]);
  assert.ok(hunted.alertFloor > 0 && hunted.label.length > 0 && hunted.facts.includes('image'));
  assert.ok(Object.keys(hunted.patrols).length > 0);
  const before = clone(people), bent = F.islesNotorietyPeopleRulesV1(people, hunted);
  assert.equal(bent.perception.reportSeconds, people.perception.reportSeconds * hunted.reportSecondsFactor);
  assert.equal(bent.alert.decaySeconds, people.alert.decaySeconds * hunted.alertDecayFactor);
  assert.ok(bent.perception.reportSeconds < people.perception.reportSeconds && bent.alert.decaySeconds > people.alert.decaySeconds);
  assert.equal(bent.types, people.types, 'le reste des règles est partagé');
  assert.deepEqual(people, before, 'les règles d’origine ne sont pas modifiées');
  hunted.patrols.policier = 99; hunted.reactionBias.fuir = 99;
  assert.notEqual(N.tiers[N.tiers.length - 1].effects.patrols.policier, 99, 'les données ne sont pas partagées avec l’appelant');
});

test('les rumeurs courent selon ce que l’île sait', () => {
  const nothing = F.islesNotorietyRumorsV1(F.createIslesNotorietyV1(), R, CITY, 'Calder', 5);
  assert.deepEqual(nothing, [{text: N.rumors.inconnu[0].text.replace('{ile}', 'Calder'), vrai: true}]);
  const state = repeat(repeat(F.createIslesNotorietyV1(), 'video', 6), 'tir-plasma', 1);
  const rumors = F.islesNotorietyRumorsV1(state, R, CITY, 'Calder', 4, 7);
  assert.equal(rumors.length, 4);
  assert.deepEqual(F.islesNotorietyRumorsV1(state, R, CITY, 'Calder', 4, 7), rumors);
  for (const rumor of rumors) assert.ok(!rumor.text.includes('{ile}') && typeof rumor.vrai === 'boolean', rumor.text);
  const all = F.islesNotorietyRumorsV1(state, R, CITY, 'Calder', 100), known = F.islesNotorietyOfV1(state, CITY).facts;
  assert.ok(all.some(rumor => !rumor.vrai) && all.some(rumor => rumor.vrai), 'du vrai et du déformé');
  const tier = F.islesNotorietyTierV1(R, scoreOf(state));
  const allowed = N.tiers.filter(item => item.from <= tier.from).flatMap(item => N.rumors[item.id]).filter(rumor => !rumor.fact || known.includes(rumor.fact));
  assert.equal(all.length, allowed.length, 'toutes les rumeurs ouvertes, et elles seules');
  assert.ok(!all.some(rumor => rumor.text === N.rumors.legende.find(item => item.fact === 'trophees').text.replace('{ile}', 'Calder')), 'pas de rumeur de crânes sans crâne emporté');
  const other = F.islesNotorietyRumorsV1(state, R, CITY, 'Calder', 2, 8);
  assert.equal(other.length, 2);
});
