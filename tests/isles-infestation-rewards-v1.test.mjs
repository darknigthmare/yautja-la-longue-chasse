import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRewardsV1";
export {createIslesTrophyStateV1, recordIslesKillV1} from "./app/game/isles/islesTrophyV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).rewards;
const H = R.honor, EASY = R.difficultyOrder[0], MIDDLE = R.difficultyOrder[1], HARD = R.difficultyOrder.at(-1);
const kill = (more = {}) => ({type: 'kill', formId: 'forme-sanglier', caste: 'guard', rarity: 'common', ...more});
const QUEEN = kill({formId: 'reine-mere', caste: 'queen', queen: true});
const TWIN = kill({formId: 'sang-jumeau', caste: 'guard', rarity: 'boss', bornOfYautja: true});
const ledgerOf = deeds => deeds.reduce((ledger, deed) => W.recordInfestationDeedV1(ledger, R, deed), W.createInfestationLedgerV1());
const repeat = (deed, times) => Array.from({length: times}, () => deed);

test('les règles exportées sont celles du fichier de données', () => {
  assert.deepEqual(W.ISLES_INFESTATION_REWARD_RULES_V1, R);
});

test('honneur d’une mise à mort : caste × rareté ; les formes rares ont leur ligne', () => {
  assert.deepEqual(W.infestationDeedHonorV1(R, kill()), {line: 'kills', honor: H.kill.caste.guard * H.kill.rarity.common});
  assert.deepEqual(W.infestationDeedHonorV1(R, kill({rarity: 'rare'})), {line: 'rare', honor: H.kill.caste.guard * H.kill.rarity.rare});
  assert.deepEqual(W.infestationDeedHonorV1(R, kill({caste: 'caste-inconnue', rarity: undefined})), {line: 'kills', honor: H.kill.caste.default * H.kill.rarity.default});
  assert.ok(W.infestationDeedHonorV1(R, kill({caste: 'parasite'})).honor < W.infestationDeedHonorV1(R, kill({caste: 'larva'})).honor);
});

test('honneur : une reine vaut plus que tout le reste, moins pendant la mue ; le né d’un Yautja au-dessus', () => {
  const queen = W.infestationDeedHonorV1(R, QUEEN), moult = W.infestationDeedHonorV1(R, {...QUEEN, moulting: true}), twin = W.infestationDeedHonorV1(R, TWIN);
  assert.deepEqual(queen, {line: 'queen', honor: H.queen}); assert.deepEqual(moult, {line: 'queen-moult', honor: H.queenDuringMoult});
  assert.deepEqual(twin, {line: 'born-of-yautja', honor: H.bornOfYautja});
  assert.ok(twin.honor > queen.honor && queen.honor > moult.honor);
  assert.ok(moult.honor > W.infestationDeedHonorV1(R, kill({rarity: 'rare'})).honor);
});

test('honneur : achever un hôte ne coûte ni ne rapporte ; l’extraire au médikit rapporte gros, selon l’hôte', () => {
  assert.deepEqual(W.infestationDeedHonorV1(R, {type: 'host', method: 'mercy', host: 'human'}), {line: 'mercy', honor: 0});
  const animal = W.infestationDeedHonorV1(R, {type: 'host', method: 'extraction', host: 'animal'}).honor, human = W.infestationDeedHonorV1(R, {type: 'host', method: 'extraction', host: 'human'}).honor;
  const yautja = W.infestationDeedHonorV1(R, {type: 'host', method: 'extraction', host: 'yautja'}).honor;
  assert.ok(animal > 0 && human > animal && yautja > human);
  assert.ok(human > H.kill.caste.guard, 'plus qu’une mise à mort ordinaire');
  assert.equal(W.infestationDeedHonorV1(R, {type: 'host', method: 'extraction', host: 'hote-inconnu'}).honor, H.host.extraction.default);
});

test('honneur : une ruche détruite tôt rapporte davantage, la ruche mère aussi', () => {
  const at = (ageSeconds, mother = false) => W.infestationDeedHonorV1(R, {type: 'hive', mother, ageSeconds});
  assert.deepEqual(at(0), {line: 'hive-early', honor: H.hive.base + H.hive.earlyBonus});
  assert.deepEqual(at(H.hive.earlySeconds / 2), {line: 'hive-early', honor: H.hive.base + H.hive.earlyBonus / 2});
  assert.deepEqual(at(H.hive.earlySeconds), {line: 'hive', honor: H.hive.base});
  assert.deepEqual(at(H.hive.earlySeconds * 10), {line: 'hive', honor: H.hive.base});
  assert.deepEqual(at(NaN), {line: 'hive', honor: H.hive.base});
  assert.equal(at(0, true).honor - at(0).honor, H.hive.mother);
  let last = Infinity;
  for (let age = 0; age <= H.hive.earlySeconds * 1.5; age += H.hive.earlySeconds / 10) { const honor = at(age).honor; assert.ok(honor <= last); last = honor; }
});

test('registre et bilan : lignes, victoire, difficulté, total arrondi', () => {
  const deeds = [...repeat(kill(), 4), kill({rarity: 'rare', formId: 'forme-jaguar'}), QUEEN, {type: 'egg'}, {type: 'egg'}, {type: 'nest'},
    {type: 'host', method: 'mercy', host: 'human'}, {type: 'host', method: 'extraction', host: 'human'}, {type: 'hive', mother: true, ageSeconds: 0}];
  const ledger = ledgerOf(deeds);
  assert.deepEqual(ledger.forms, {'forme-sanglier': 4, 'forme-jaguar': 1, 'reine-mere': 1});
  const expected = deeds.reduce((sum, deed) => sum + W.infestationDeedHonorV1(R, deed).honor, 0);
  const lost = W.infestationHonorReportV1(R, ledger, {victory: false, difficulty: MIDDLE});
  assert.equal(lost.subtotal, expected); assert.equal(lost.total, Math.round(expected * H.difficulty[MIDDLE]));
  assert.ok(!lost.lines.some(line => line.id === 'victory'));
  assert.deepEqual(lost.lines.find(line => line.id === 'kills'), {id: 'kills', label: R.labels.kills, count: 4, honor: 4 * H.kill.caste.guard});
  assert.deepEqual(lost.lines.find(line => line.id === 'mercy'), {id: 'mercy', label: R.labels.mercy, count: 1, honor: 0}, 'la délivrance figure au bilan, sans perte');
  const won = W.infestationHonorReportV1(R, ledger, {victory: true, difficulty: HARD});
  assert.equal(won.subtotal, expected + H.victory); assert.equal(won.multiplier, H.difficulty[HARD]);
  assert.equal(won.total, Math.round((expected + H.victory) * H.difficulty[HARD]));
  assert.ok(won.total > W.infestationHonorReportV1(R, ledger, {victory: true, difficulty: EASY}).total);
  assert.equal(W.infestationHonorReportV1(R, ledger, {victory: true, difficulty: 'difficulte-inconnue'}).multiplier, H.difficulty.default);
  assert.ok(won.lines.every(line => line.label && Number.isInteger(line.honor)));
  const empty = W.infestationHonorReportV1(R, W.createInfestationLedgerV1(), {victory: false, difficulty: MIDDLE});
  assert.deepEqual(empty, {lines: [], subtotal: 0, multiplier: H.difficulty[MIDDLE], total: 0});
});

test('registre : l’entrée n’est pas modifiée ; la sauvegarde est relue, une valeur douteuse refusée', () => {
  const empty = W.createInfestationLedgerV1();
  const one = W.recordInfestationDeedV1(empty, R, kill());
  assert.deepEqual(empty, W.createInfestationLedgerV1());
  assert.deepEqual(W.normalizeInfestationLedgerV1(JSON.parse(JSON.stringify(one))), one);
  for (const bad of [null, [], {version: 2, lines: {}, forms: {}}, {version: 1, lines: {inconnue: {count: 1, honor: 1}}, forms: {}},
    {version: 1, lines: {kills: {count: -1, honor: 1}}, forms: {}}, {version: 1, lines: {kills: {count: 1, honor: NaN}}, forms: {}}, {version: 1, lines: {}, forms: {a: 1.5}}])
    assert.equal(W.normalizeInfestationLedgerV1(bad), null);
});

test('trophées : un crâne par forme, accepté par les trophées du mode ; salle du vaisseau', () => {
  const skull = W.infestationTrophyKillV1(R, kill(), 'Fouisseur', 'Verdant');
  assert.deepEqual(skull, {kind: R.trophy.kindPrefix + 'forme-sanglier', label: 'Crâne — Fouisseur', honor: H.kill.caste.guard, place: 'Verdant'});
  const crest = W.infestationTrophyKillV1(R, QUEEN, 'Reine mère', 'Calder'), twin = W.infestationTrophyKillV1(R, TWIN, 'Sang jumeau', 'Calder');
  assert.equal(crest.label, 'Crête de reine — Reine mère'); assert.equal(crest.honor, R.trophy.queenHonor);
  assert.equal(twin.honor, R.trophy.bornOfYautjaHonor); assert.match(twin.label, /Sang jumeau/);
  // The trophies of the mode keep it: its honour is positive.
  const state = W.recordIslesKillV1(W.createIslesTrophyStateV1(), 'corps-1', skull);
  assert.deepEqual(state.kills['corps-1'], skull);
  const taken = (source, takenAtSeconds) => ({id: 't' + takenAtSeconds, ...source, takenAtSeconds});
  const hall = W.infestationTrophyHallV1(R, [taken(skull, 30), taken(crest, 50), taken(skull, 10), taken({kind: 'jaguar', label: 'Jaguar', honor: 20, place: 'Verdant'}, 5),
    taken({kind: R.trophy.kindPrefix, label: 'vide', honor: 1, place: ''}, 6)]);
  assert.deepEqual(hall, [{formId: 'reine-mere', label: crest.label, count: 1, honor: crest.honor, firstTakenAtSeconds: 50},
    {formId: 'forme-sanglier', label: skull.label, count: 2, honor: skull.honor, firstTakenAtSeconds: 10}]);
  assert.deepEqual(W.infestationTrophyHallV1(R, []), []);
});

test('cosmétiques : marques de sang, pièces d’armure et masques, chacun avec son seuil', () => {
  const slots = new Set(R.cosmetics.map(cosmetic => cosmetic.slot));
  assert.deepEqual([...slots].sort(), ['armor', 'blood-mark', 'mask']);
  assert.equal(new Set(R.cosmetics.map(cosmetic => cosmetic.id)).size, R.cosmetics.length);
  const fresh = W.infestationCosmeticsV1(R, W.createInfestationCareerV1());
  assert.equal(fresh.length, R.cosmetics.length);
  for (const view of fresh) { assert.equal(view.unlocked, false); assert.equal(view.have, 0); assert.ok(view.need > 0 && view.label && view.description); }
});

test('carrière : la fin d’une chasse donne les cosmétiques gagnés, une seule fois', () => {
  const first = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, ledgerOf([QUEEN, kill()]), {victory: true, difficulty: EASY});
  assert.deepEqual(first.unlocked.map(cosmetic => cosmetic.id), ['mark-semis', 'mark-queen']);
  assert.equal(first.career.runs, 1); assert.equal(first.career.queens, 1); assert.equal(first.career.kills, 2); assert.deepEqual(first.career.victories, {[EASY]: 1});
  assert.equal(first.report.total, Math.round((H.queen + H.kill.caste.guard + H.victory) * H.difficulty[EASY]));
  const second = W.closeInfestationRunV1(first.career, R, ledgerOf([QUEEN]), {victory: true, difficulty: EASY});
  assert.deepEqual(second.unlocked, [], 'rien de nouveau');
  assert.deepEqual(second.career.cosmetics, ['mark-semis', 'mark-queen']);
  const lost = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, ledgerOf([kill()]), {victory: false, difficulty: HARD});
  assert.deepEqual(lost.unlocked, []); assert.deepEqual(lost.career.victories, {}); assert.equal(lost.career.runs, 1);
});

test('carrière : une victoire en difficulté haute vaut pour les masques des difficultés moindres', () => {
  const hard = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, W.createInfestationLedgerV1(), {victory: true, difficulty: HARD});
  assert.ok(hard.unlocked.some(cosmetic => cosmetic.id === 'mask-follower') && hard.unlocked.some(cosmetic => cosmetic.id === 'mask-closed-hive'));
  const middle = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, W.createInfestationLedgerV1(), {victory: true, difficulty: MIDDLE});
  assert.ok(middle.unlocked.some(cosmetic => cosmetic.id === 'mask-follower') && !middle.unlocked.some(cosmetic => cosmetic.id === 'mask-closed-hive'));
  const easy = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, W.createInfestationLedgerV1(), {victory: true, difficulty: EASY});
  assert.deepEqual(easy.unlocked.map(cosmetic => cosmetic.id), ['mark-semis']);
  assert.equal(W.infestationCareerStatV1(R, hard.career, 'victories'), 1);
  assert.equal(W.infestationCareerStatV1(R, hard.career, 'victories', EASY), 1);
  assert.equal(W.infestationCareerStatV1(R, easy.career, 'victories', HARD), 0);
});

test('carrière : chaque cosmétique peut être gagné par les faits qu’il nomme', () => {
  const deeds = [...repeat(QUEEN, 7), ...repeat(kill({rarity: 'rare'}), 10), ...repeat({type: 'host', method: 'extraction', host: 'human'}, 10),
    ...repeat({type: 'hive', mother: false, ageSeconds: 0}, 3), TWIN];
  const done = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, ledgerOf(deeds), {victory: true, difficulty: HARD});
  assert.deepEqual(done.unlocked.map(cosmetic => cosmetic.id).sort(), R.cosmetics.map(cosmetic => cosmetic.id).sort());
  assert.ok(W.infestationCosmeticsV1(R, done.career).every(view => view.unlocked && view.have === view.need));
  // Late hives do not count as early ones; a mercy is a delivery but not an extraction.
  const late = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, ledgerOf([...repeat({type: 'hive', mother: false, ageSeconds: H.hive.earlySeconds}, 3),
    ...repeat({type: 'host', method: 'mercy', host: 'human'}, 10)]), {victory: false, difficulty: HARD});
  assert.equal(late.career.hivesEarly, 0); assert.equal(late.career.hostsExtracted, 0); assert.equal(late.career.hostsDelivered, 10);
  assert.deepEqual(late.unlocked, []);
});

test('carrière : la sauvegarde est relue, une valeur douteuse refusée', () => {
  const career = W.closeInfestationRunV1(W.createInfestationCareerV1(), R, ledgerOf([QUEEN]), {victory: true, difficulty: MIDDLE}).career;
  assert.deepEqual(W.normalizeInfestationCareerV1(JSON.parse(JSON.stringify(career))), career);
  for (const bad of [null, {}, {...career, version: 2}, {...career, queens: -1}, {...career, kills: 1.5}, {...career, victories: {a: 'x'}}, {...career, cosmetics: ['a', 'a']}, {...career, cosmetics: [3]}])
    assert.equal(W.normalizeInfestationCareerV1(bad), null);
});

const CATALOG = [
  {formId: 'forme-sanglier', label: 'Fouisseur', host: 'Sanglier', caste: 'Garde', movement: 'Charge en ligne droite', attacks: 'Défenses, queue', senses: 'Odorat, de nuit', group: 'Harde', weakness: 'Flancs'},
  {formId: 'forme-jaguar', label: 'Rôdeur', host: 'Jaguar', caste: 'Éclaireur'},
];
const T = R.bestiary;

test('bestiaire : une forme jamais rencontrée reste inconnue', () => {
  const view = W.infestationBestiaryViewV1(R, W.createInfestationBestiaryV1(), CATALOG);
  assert.equal(view.known, 0); assert.equal(view.completion, 0);
  for (const entry of view.entries) { assert.equal(entry.tier, -1); assert.equal(entry.label, T.unknown); assert.deepEqual(entry.fields, {}); assert.equal(entry.next, T.tiers[0].at); }
  assert.deepEqual(W.infestationBestiaryViewV1(R, W.createInfestationBestiaryV1(), []), {entries: [], known: 0, completion: 0});
});

test('bestiaire : voir, pister, tuer, prendre le crâne révèlent la fiche par paliers', () => {
  let book = W.createInfestationBestiaryV1();
  const learn = fact => { book = W.recordInfestationBestiaryV1(book, R, 'forme-sanglier', fact, 120); return W.infestationBestiaryViewV1(R, book, CATALOG).entries[0]; };
  let entry = learn('seen');
  assert.equal(entry.tier, 0); assert.equal(entry.label, 'Fouisseur'); assert.deepEqual(Object.keys(entry.fields), ['label']);
  assert.equal(entry.points, T.points.seen); assert.equal(entry.next, T.tiers[1].at - T.points.seen);
  entry = learn('killed');
  assert.equal(entry.tier, 1); assert.equal(entry.fields.host, 'Sanglier'); assert.equal(entry.fields.caste, 'Garde'); assert.equal(entry.fields.attacks, undefined);
  learn('tracked'); entry = learn('killed');
  assert.equal(entry.tier, 2); assert.equal(entry.fields.attacks, 'Défenses, queue'); assert.equal(entry.fields.weakness, undefined);
  learn('trophy'); entry = learn('killed');
  assert.equal(entry.tier, T.tiers.length - 1); assert.equal(entry.fields.weakness, 'Flancs'); assert.equal(entry.next, null);
  assert.equal(book.forms['forme-sanglier'].firstAt, 120);
  const view = W.infestationBestiaryViewV1(R, book, CATALOG);
  assert.equal(view.known, 1); assert.equal(view.completion, 0.5);
  assert.equal(view.entries[1].label, T.unknown);
});

test('bestiaire : le savoir est borné (revoir cent fois la même forme n’apprend rien) ; tuer vaut rencontre', () => {
  let book = W.createInfestationBestiaryV1();
  for (let i = 0; i < 100; i++) book = W.recordInfestationBestiaryV1(book, R, 'forme-jaguar', 'seen', i);
  assert.equal(W.infestationBestiaryPointsV1(R, book, 'forme-jaguar'), T.points.seen * T.caps.seen);
  const capped = W.recordInfestationBestiaryV1(book, R, 'forme-jaguar', 'seen', 500);
  assert.equal(capped, book, 'même objet : rien à sauvegarder');
  const killed = W.recordInfestationBestiaryV1(W.createInfestationBestiaryV1(), R, 'forme-jaguar', 'killed', 9);
  assert.equal(killed.forms['forme-jaguar'].seen, 1);
  const max = Object.keys(T.points).reduce((sum, fact) => sum + T.points[fact] * T.caps[fact], 0);
  assert.ok(max >= T.tiers.at(-1).at, 'le dernier palier est atteignable');
  for (let i = 1; i < T.tiers.length; i++) assert.ok(T.tiers[i].at > T.tiers[i - 1].at);
  assert.equal(W.recordInfestationBestiaryV1(book, R, '', 'seen', 0), book);
  assert.equal(W.recordInfestationBestiaryV1(book, R, 'forme-jaguar', 'fait-inconnu', 0), book);
  assert.equal(W.infestationBestiaryPointsV1(R, book, 'jamais-vue'), 0);
});

test('bestiaire : la sauvegarde est relue, une valeur douteuse refusée', () => {
  const book = W.recordInfestationBestiaryV1(W.createInfestationBestiaryV1(), R, 'forme-jaguar', 'killed', 42);
  assert.deepEqual(W.normalizeInfestationBestiaryV1(JSON.parse(JSON.stringify(book))), book);
  for (const bad of [null, {version: 1}, {version: 2, forms: {}}, {version: 1, forms: {a: {seen: 1}}}, {version: 1, forms: {a: {seen: -1, tracked: 0, killed: 0, trophy: 0, firstAt: 0}}},
    {version: 1, forms: {a: {seen: 1, tracked: 0, killed: 0, trophy: 0, firstAt: NaN}}}])
    assert.equal(W.normalizeInfestationBestiaryV1(bad), null);
});
