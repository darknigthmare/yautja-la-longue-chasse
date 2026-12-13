import assert from 'node:assert/strict';
import test from 'node:test';
import {F, R, people, rosterOf, allRosters, clone} from './isles-residents-v1.helper.mjs';

const MOODS = ['idle', 'walk', 'flee', 'alert', 'combat', 'search'];
/** The reactions the owner asked for by name (answer 29). */
const ASKED = ['fuir', 'se-cacher', 'filmer', 'appeler', 'se-battre', 'se-figer'];
const CITY = '4.1', MID = 12, SALTS = 12, ALERT_MAX = people.alert.max;
const kinds = R.reactions.kinds, stimuli = Object.keys(R.reactions.stimuli);
const everybody = () => allRosters().flatMap(roster => roster.residents);
const subjectOf = (resident, more = {}) => ({...resident, canFight: F.islesResidentCanFightV1(people.types, resident.peopleType), ...more});
const react = (resident, stimulus, more) => F.islesResidentReactionV1(R, subjectOf(resident, more), stimulus);
const seen = (more = {}) => ({kind: 'chasseur-vu', distance: MID, ...more});

test('les réactions des données sont complètes et cohérentes', () => {
  for (const id of ASKED) assert.ok(kinds[id], 'réaction demandée : ' + id);
  assert.ok(Object.keys(kinds).length >= 12, 'au moins douze réactions');
  for (const [id, kind] of Object.entries(kinds)) {
    assert.ok(MOODS.includes(kind.mood), id + ' : état ' + kind.mood);
    assert.ok(kind.label && kind.seconds[0] <= kind.seconds[1] && kind.seconds[0] > 0, id);
    assert.ok(R.reactions.after[kind.then], id + ' : suite ' + kind.then);
    if (kind.report) assert.ok(kind.report.chance > 0 && kind.report.chance <= 1 && kind.report.delay[0] <= kind.report.delay[1], id);
    if (kind.needs) assert.ok(['arme', 'proche'].includes(kind.needs), id);
  }
  const known = record => { for (const id of Object.keys(record)) assert.ok(kinds[id], 'réaction ' + id); };
  for (const temperament of Object.values(R.reactions.temperaments)) known(temperament.weights);
  for (const stimulus of Object.values(R.reactions.stimuli)) known(stimulus.bias);
  const mods = R.reactions.modifiers;
  for (const bias of [mods.night, mods.crowd.bias, mods.near.bias, mods.far.bias, mods.childNear.bias, mods.armedNear.bias]) known(bias);
  for (const weights of [...Object.values(R.temperaments.byFamily), ...Object.values(R.temperaments.byOccupation), R.temperaments.parent]) {
    for (const id of Object.keys(weights)) assert.ok(R.reactions.temperaments[id], 'caractère ' + id);
  }
  // Les réactions d'un enfant : jamais se battre, jamais d'arme.
  known(R.children.reactions);
  for (const id of Object.keys(R.children.reactions)) assert.ok(kinds[id].mood !== 'combat' && kinds[id].needs !== 'arme', id);
  for (const id of R.children.frightStimuli) assert.ok(R.reactions.stimuli[id], 'stimulus ' + id);
  for (const consequence of Object.values(R.children.consequences)) assert.ok(consequence.honor < 0 && consequence.alert === 'max' && consequence.panic);
});

test('la même personne réagit de la même façon au même événement', () => {
  const resident = rosterOf(CITY).residents.find(item => !item.minor);
  assert.deepEqual(react(resident, seen({salt: 3})), react(resident, seen({salt: 3})));
  const picked = new Set(Array.from({length: 40}, (_, salt) => react(resident, seen({salt})).reaction));
  assert.ok(picked.size >= 2, 'd’un événement à l’autre la réaction peut changer');
});

test('les habitants d’une ville ne réagissent pas tous pareil', () => {
  const adults = rosterOf(CITY).residents.filter(item => !item.minor), counts = {};
  for (const resident of adults) { const {reaction} = react(resident, seen({salt: 1, crowd: 8})); counts[reaction] = (counts[reaction] ?? 0) + 1; }
  assert.ok(Object.keys(counts).length >= 7, 'au moins sept réactions différentes : ' + JSON.stringify(counts));
  for (const id of ['fuir', 'filmer', 'appeler', 'se-cacher']) assert.ok(counts[id] > 0, id + ' : ' + JSON.stringify(counts));
  assert.ok(Math.max(...Object.values(counts)) < adults.length * 0.6, 'aucune réaction n’écrase les autres');
});

test('chaque réaction a une durée, une suite et parfois un appel dans ses bornes', () => {
  let reports = 0, silent = 0;
  for (const resident of everybody().slice(0, 500)) for (const kind of stimuli) {
    const result = react(resident, {kind, distance: MID, salt: 2}), spec = kinds[result.reaction];
    assert.ok(result.seconds >= spec.seconds[0] && result.seconds <= spec.seconds[1], result.reaction);
    assert.deepEqual([result.label, result.mood, result.then, result.speedFactor], [spec.label, spec.mood, spec.then, spec.speedFactor]);
    assert.equal(result.thenLabel, R.reactions.after[spec.then].label);
    if (result.reportSeconds === null) silent++;
    else { reports++; assert.ok(spec.report && result.reportSeconds >= spec.report.delay[0] && result.reportSeconds <= spec.report.delay[1], result.reaction); }
  }
  assert.ok(reports > 200 && silent > 200, reports + ' appels, ' + silent + ' silences');
});

test('seuls ceux qui portent ou gardent une arme se battent', () => {
  let fights = 0;
  for (const resident of everybody()) for (let salt = 0; salt < SALTS; salt++) {
    const result = react(resident, seen({salt}));
    if (result.reaction !== 'se-battre') continue;
    fights++;
    const type = people.types[resident.peopleType];
    assert.ok(type.armed || type.provoked, resident.id + ' (' + resident.peopleType + ') se bat sans arme');
  }
  assert.ok(fights > 50, 'des gens armés se battent : ' + fights);
  assert.equal(F.islesResidentCanFightV1(people.types, 'citadin'), false);
  assert.equal(F.islesResidentCanFightV1(people.types, 'fermier'), true);
  assert.equal(F.islesResidentCanFightV1(people.types, 'policier'), true);
  assert.equal(F.islesResidentCanFightV1(people.types, 'enfant'), false);
});

test('on ne protège les siens que s’ils sont là, on ne filme pas de trop près', () => {
  const adults = everybody().filter(item => !item.minor);
  for (const resident of adults.slice(0, 300)) {
    assert.equal(F.islesResidentReactionWeightsV1(R, subjectOf(resident), seen()).proteger, 0);
    const close = F.islesResidentReactionWeightsV1(R, subjectOf(resident), seen({distance: R.reactions.filming.minMeters - 1}));
    assert.equal(close.filmer, 0);
    assert.equal(close.observer, 0);
  }
  const parent = adults.find(item => item.temperament === 'protecteur');
  assert.ok(F.islesResidentReactionWeightsV1(R, subjectOf(parent), seen({childNear: true})).proteger > 0);
  const shields = adults.filter(item => react(item, seen({childNear: true, salt: 5})).reaction === 'proteger').length;
  assert.ok(shields > adults.length * 0.1, 'des adultes font rempart devant un enfant : ' + shields);
});

test('la distance, la nuit, la foule et la notoriété déplacent les réactions', () => {
  const adults = everybody().filter(item => !item.minor);
  const share = (id, stimulus) => adults.filter(item => react(item, stimulus).reaction === id).length / adults.length;
  assert.ok(share('filmer', seen({distance: 25, salt: 4})) > share('filmer', seen({distance: 10, salt: 4})), 'on filme plus volontiers de loin');
  assert.ok(share('se-figer', seen({distance: 3, salt: 4})) > share('se-figer', seen({distance: 25, salt: 4})), 'on se fige de près');
  assert.ok(share('filmer', seen({night: true, salt: 4})) < share('filmer', seen({salt: 4})), 'on filme moins la nuit');
  assert.ok(share('nier', {kind: 'chasseur-camoufle', distance: MID, salt: 4}) > share('nier', seen({salt: 4})), 'l’air qui tremble laisse incrédule');
  assert.ok(share('se-rendre', {kind: 'arme-pointee', distance: MID, salt: 4}) > share('se-rendre', seen({salt: 4})), 'visé, on lève les mains');
  assert.ok(share('secourir', {kind: 'corps', distance: MID, salt: 4}) > 0, 'devant un corps, certains portent secours');
  assert.equal(share('secourir', seen({salt: 4})), 0);
  assert.equal(share('nier', seen({salt: 4, bias: {nier: 0}})), 0, 'une île qui sait ne nie plus');
  assert.ok(share('fuir', seen({salt: 4, bias: {fuir: 3}})) > share('fuir', seen({salt: 4})));
});

test('un mineur ne se bat jamais, même armé par erreur, et un enfant garde des réactions d’enfant', () => {
  const minors = everybody().filter(item => item.minor);
  assert.ok(minors.length > 200);
  const tampered = clone(R);
  tampered.children.reactions['se-battre'] = 1000;
  for (const temperament of Object.values(tampered.reactions.temperaments)) temperament.weights['se-battre'] = 1000;
  for (const resident of minors) for (const kind of stimuli) for (const rules of [R, tampered]) {
    const result = F.islesResidentReactionV1(rules, {...resident, canFight: true}, {kind, distance: MID, salt: resident.age, armedNear: true});
    assert.notEqual(result.mood, 'combat', resident.id + ' face à ' + kind);
    assert.notEqual(kinds[result.reaction].needs, 'arme', resident.id);
    if (resident.ageGroup === 'enfant') assert.ok(R.children.reactions[result.reaction] > 0, resident.id + ' : ' + result.reaction);
    const frightened = R.children.frightStimuli.includes(kind);
    assert.equal(result.childConsequence, frightened ? (kind === 'tue-devant' ? 'adulte-tue-devant-enfant' : 'enfant-effraye') : null, resident.id + ' face à ' + kind);
  }
  const adult = everybody().find(item => !item.minor);
  for (const kind of stimuli) assert.equal(react(adult, {kind, distance: MID}).childConsequence, null);
});

test('un enfant effrayé ou un adulte tué devant lui : panique, alerte maximale, honneur perdu', () => {
  const child = {minor: true, x: 100, z: 100}, adult = {minor: false, x: 101, z: 100};
  const fright = F.islesResidentsChildWitnessV1(R, [child, adult], {kind: 'chasseur-vu', x: 110, z: 100}, ALERT_MAX);
  assert.deepEqual([fright.kind, fright.alertLevel, fright.panic, fright.witnesses], ['enfant-effraye', ALERT_MAX, true, 1]);
  assert.equal(fright.honor, R.children.consequences['enfant-effraye'].honor);
  assert.ok(fright.honor < 0 && fright.panicMeters > 0 && fright.label.length > 0);
  const kill = F.islesResidentsChildWitnessV1(R, [child, {...child, x: 104}], {kind: 'tue-devant', x: 110, z: 100}, ALERT_MAX);
  assert.deepEqual([kill.kind, kill.alertLevel, kill.witnesses], ['adulte-tue-devant-enfant', ALERT_MAX, 2]);
  assert.ok(kill.honor < fright.honor, 'tuer devant un enfant coûte plus cher que lui faire peur');
  // Personne n'a rien vu : un enfant à l'intérieur, trop loin, ou seulement des adultes ; un simple cri n'effraie pas.
  const at = {kind: 'tue-devant', x: 110, z: 100};
  assert.equal(F.islesResidentsChildWitnessV1(R, [{...child, interior: true}], at, ALERT_MAX), null);
  assert.equal(F.islesResidentsChildWitnessV1(R, [{...child, x: 110 + R.children.sightMeters + 1}], at, ALERT_MAX), null);
  assert.equal(F.islesResidentsChildWitnessV1(R, [adult], at, ALERT_MAX), null);
  assert.equal(F.islesResidentsChildWitnessV1(R, [child], {kind: 'cri', x: 110, z: 100}, ALERT_MAX), null);
});

test('une vidéo ne devient une preuve que si l’on filme et garde son téléphone assez longtemps', () => {
  const {evidenceSeconds, uploadSeconds} = R.reactions.filming;
  assert.equal(F.islesResidentFilmIsEvidenceV1(R, evidenceSeconds, uploadSeconds), true);
  assert.equal(F.islesResidentFilmIsEvidenceV1(R, evidenceSeconds - 1, uploadSeconds), false);
  assert.equal(F.islesResidentFilmIsEvidenceV1(R, evidenceSeconds, uploadSeconds - 1), false);
});
