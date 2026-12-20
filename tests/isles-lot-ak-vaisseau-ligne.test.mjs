// Lot AK (Story ISLES-LOT-AK) · la ligne d'extraction suit le vaisseau, et la touche du vaisseau fait ce que la ligne dit.
// Constat du lot AI : vaisseau posé, la ligne disait encore « Y : appeler le vaisseau » ; et Y, vaisseau posé, répondait
// « Le vaisseau est déjà en route. » alors que le journal annonce « Y pour monter à bord ».
// Doc : docs/campagne/ISLES_LOT_AK_GAMEPLAY_20261220.md. Les textes attendus sont lus dans le JSON, jamais recopiés.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignPlayV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesLevelDesignPlayV1'), TRAVEL = json('islesHunterTravelV1'), TEXTES = RULES.extraction.vaisseau;
const BOARD = TRAVEL.call.boardMeters;
const HERE = {perchoir: null, traversee: null, alarme: null, extraction: {id: 'sortie', label: 'Bateau privé', cible: {genre: 'vaisseau'}}};
const UN = [{id: 'verdant-chutes', name: 'Grotte des chutes'}], DEUX = [...UN, {id: 'autre', name: 'Autre repaire'}];
const ship = (phase, over = {}) => ({phase, secondes: 0, metres: null, aPorteeMetres: BOARD, destinations: UN, ...over});
const line = vaisseau => F.islesLevelDesignPlayLineV1(RULES, HERE, {maskWorn: false, alert: 0, maxAlert: TRAVEL.call.maxAlert, strikeReady: false, lairName: id => id, vaisseau});
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));

test('sans vaisseau en route, la ligne propose toujours de l’appeler', () => {
  for (const vaisseau of [undefined, ship('idle')]) assert.ok(line(vaisseau).endsWith(RULES.extraction.touche + ' : appeler le vaisseau'), line(vaisseau));
});

test('vaisseau appelé : la ligne donne le temps qui reste, plus l’appel', () => {
  const text = line(ship('called', {secondes: 31.2}));
  assert.ok(text.endsWith(fill(TEXTES.appele, {secondes: 32})), text);
  assert.ok(!text.includes('appeler le vaisseau'), text);
});

test('vaisseau posé à portée, un seul repaire : la ligne dit la touche et le repaire', () => {
  const text = line(ship('landed', {metres: BOARD}));
  assert.ok(text.endsWith(fill(TEXTES.poseUn, {touche: RULES.extraction.touche, repaire: UN[0].name})), text);
  assert.ok(!text.includes('appeler le vaisseau'), text);
});

test('vaisseau posé à portée, plusieurs repaires : la ligne renvoie au panneau', () => {
  assert.ok(line(ship('landed', {metres: 2, destinations: DEUX})).endsWith(TEXTES.posePlusieurs));
});

test('vaisseau posé plus loin que la portée d’embarquement : la ligne dit la distance', () => {
  const text = line(ship('landed', {metres: BOARD + 0.6}));
  assert.ok(text.endsWith(fill(TEXTES.poseLoin, {metres: Math.round(BOARD + 0.6)})), text);
});

test('en vol : la ligne ne propose rien d’autre', () => {
  assert.ok(line(ship('flying', {secondes: 12})).endsWith(TEXTES.vol));
});

test('la ligne d’alarme passe toujours avant, vaisseau posé ou non', () => {
  const here = {...HERE, alarme: {id: 'a', label: 'Sirène', cran: 1, dedans: true, distance: 3}};
  const text = F.islesLevelDesignPlayLineV1(RULES, here, {maskWorn: true, alert: 0, maxAlert: 0, strikeReady: false, lairName: id => id, vaisseau: ship('landed', {metres: 1})});
  assert.ok(text.startsWith('Bio-mask · alarme'), text);
});

test('touche du vaisseau : appel quand il est loin, embarquement quand il est posé', () => {
  const key = vaisseau => F.islesLevelDesignPlayShipKeyV1(RULES, vaisseau);
  assert.deepEqual(key(undefined), {commande: {type: RULES.extraction.commande}, texte: null});
  assert.deepEqual(key(ship('idle')), {commande: {type: RULES.extraction.commande}, texte: null});
  // Called or flying: the existing command keeps its own refusal.
  assert.deepEqual(key(ship('called', {secondes: 10})), {commande: {type: RULES.extraction.commande}, texte: null});
  assert.deepEqual(key(ship('flying')), {commande: {type: RULES.extraction.commande}, texte: null});
  // Landed, one lair: boarding, near or far (the existing boarding rule refuses beyond `boardMeters` with its own line).
  assert.deepEqual(key(ship('landed', {metres: 2})), {commande: {type: 'board', lair: UN[0].id}, texte: null});
  assert.deepEqual(key(ship('landed', {metres: 400})), {commande: {type: 'board', lair: UN[0].id}, texte: null});
  // Landed, several lairs: the key chooses nothing for the hunter.
  assert.deepEqual(key(ship('landed', {metres: 2, destinations: DEUX})), {commande: null, texte: TEXTES.journalPlusieurs});
  // Landed, no lair left (never the case after an accepted call): the existing command answers.
  assert.deepEqual(key(ship('landed', {metres: 2, destinations: []})), {commande: {type: RULES.extraction.commande}, texte: null});
});

test('les textes du vaisseau sont écrits, sans nom de franchise', () => {
  for (const key of ['appele', 'poseUn', 'posePlusieurs', 'poseLoin', 'vol', 'journalPlusieurs']) assert.ok(typeof TEXTES[key] === 'string' && TEXTES[key].length > 3, key);
  assert.ok(!/predator|prédator/i.test(JSON.stringify(TEXTES)));
});
