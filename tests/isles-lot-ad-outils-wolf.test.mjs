// Lot AD · les deux outils de Wolf (seringue de traçage, liquide dissolvant) répondaient « pas encore disponible dans les
// Îles » (islesEquipmentV268.ts). Ils suivent maintenant le chemin des autres équipements : une charge, une recharge, un
// reçu. La seringue calibre le Bio-masque sur l'espèce d'une trace fraîche et donne sa piste ; le dissolvant fait
// disparaître une dépouille dont le trophée est réglé, pour que personne ne la trouve.
// Doc : docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md, § 4.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesWolfToolsV1";
export * from "./app/game/isles/islesEquipmentV268";
export {islesPeopleDissolveBodyV1, islesPeopleViewV1} from "./app/game/isles/islesPeopleV1";
export {FIELD_GADGET_RULES_V1, FIELD_GADGET_SCAN_RANGE_V1, FIELD_GADGET_SAMPLE_SECONDS_V1} from "./app/game/systems/fieldGadgetsV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const RULES = JSON.parse(readFileSync('app/game/data/islesWolfToolsV1.json', 'utf8'));
const PX = W.ISLES_HUNT_PIXELS_PER_METRE_V268, DT = 1 / 60, HERE = {x: 10, y: 0, z: 10}, SYRINGE = 'wolf-trace-syringe', CLEANER = 'wolf-cleaner';
const track = (id, species, meters, extra = {}) => ({id, kind: 'empreinte', species, animalId: 'a' + id, x: HERE.x + meters, z: HERE.z, heading: 0, bornHours: 0, lifeHours: 10, wear: 0, ...extra});
const body = (id, meters, extra = {}) => ({id, x: HERE.x + meters, z: HERE.z, dead: true, ...extra});
const kit = () => ({armorId: 'hunter', weaponIds: ['plasma-caster', 'wristblades'], gearIds: [SYRINGE, CLEANER]});
const input = (extra = {}) => ({dt: DT, actor: {...HERE, facing: 0, grounded: true, running: false}, loadout: kit(), targets: [], clear: () => true, health: 100, maxHealth: 200, ...extra});
const wait = (state, seconds) => { for (let t = 0; t < seconds; t += DT) W.stepIslesEquipmentV268(state, input()); };

test('la donnée reprend les distances et les durées des outils de Wolf du jeu principal, en mètres', () => {
  assert.equal(RULES.contactMeters, W.FIELD_GADGET_RULES_V1[SYRINGE].contactPx / PX);
  assert.equal(RULES.sample.scanMeters, W.FIELD_GADGET_SCAN_RANGE_V1 / PX);
  assert.equal(RULES.sample.seconds, W.FIELD_GADGET_SAMPLE_SECONDS_V1);
  assert.ok(RULES.sample.noiseMeters < RULES.clean.noiseMeters, 'dissoudre s’entend plus que prélever');
  for (const text of Object.values(RULES.text)) assert.ok(typeof text === 'string' && text.length > 0);
});

test('seringue : la trace fraîche la plus proche au contact ; ni trace effacée, ni signe sans animal, ni trace hors de portée', () => {
  const near = track(1, 'cerf', RULES.contactMeters / 2), far = track(2, 'loup', RULES.contactMeters + 0.1);
  assert.deepEqual(W.islesWolfSampleTargetV1(RULES, HERE, [far, near]), {id: 1, species: 'cerf'});
  assert.equal(W.islesWolfSampleTargetV1(RULES, HERE, [far]), null);
  assert.equal(W.islesWolfSampleTargetV1(RULES, HERE, [{...near, wear: near.lifeHours}]), null, 'une trace effacée ne se prélève pas');
  assert.equal(W.islesWolfSampleTargetV1(RULES, HERE, [{...near, species: ''}]), null);
  assert.deepEqual(W.islesWolfSampleTargetV1(RULES, {x: 0, z: 0}, [{...track(3, 'ours', 0), x: RULES.contactMeters, z: 0}]), {id: 3, species: 'ours'}, 'à la limite du contact');
});

test('dissolvant : une dépouille au contact, trophée réglé ; jamais un vivant, ni une dépouille dont le trophée attend', () => {
  const trophies = {kills: {garde: {kind: 'garde', label: 'Garde', honor: 20, place: ''}}, taken: []};
  const guard = body('garde', 1), civil = body('civil', 1.5);
  assert.deepEqual(W.islesWolfCleanTargetV1(RULES, HERE, [guard, civil], trophies), {id: 'civil'}, 'le trophée du garde attend : la dépouille sans trophée passe');
  assert.deepEqual(W.islesWolfCleanTargetV1(RULES, HERE, [guard], trophies), {blocked: 'trophy'});
  assert.deepEqual(W.islesWolfCleanTargetV1(RULES, HERE, [guard], {...trophies, taken: ['garde']}), {id: 'garde'}, 'trophée pris : la dépouille se dissout');
  assert.equal(W.islesWolfCleanTargetV1(RULES, HERE, [{...civil, dead: false}], trophies), null, 'un vivant n’est jamais touché');
  assert.equal(W.islesWolfCleanTargetV1(RULES, HERE, [body('loin', RULES.contactMeters + 0.1)], trophies), null);
});

test('calibrage : une espèce, pour `sample.seconds` ; la piste de cette espèce seulement, dans la portée du masque', () => {
  let state = W.createIslesWolfV1();
  assert.equal(W.islesWolfSpeciesV1(state, 0), null);
  state = W.islesWolfSampledV1(RULES, state, 'cerf', 100);
  assert.equal(W.islesWolfSpeciesV1(state, 100 + RULES.sample.seconds - 1), 'cerf');
  assert.equal(W.islesWolfSpeciesV1(state, 100 + RULES.sample.seconds), null, 'le calibrage expire');
  const tracks = [track(1, 'cerf', 3), track(2, 'cerf', 8, {animalId: 'a1'}), track(3, 'loup', 1), track(4, 'cerf', RULES.sample.scanMeters + 5, {animalId: 'autre'})];
  const trail = W.islesWolfTrailV1(RULES, state, tracks, HERE, 110);
  assert.deepEqual([trail.species, trail.next.id, Math.round(trail.meters)], ['cerf', 2, 8], 'la piste va vers la trace la plus récente du même animal');
  assert.equal(W.islesWolfTrailV1(RULES, state, tracks.slice(2), HERE, 110), null, 'le loup tout proche n’est pas la signature ; le cerf lointain est hors de portée');
  assert.equal(W.islesWolfTrailV1(RULES, state, tracks, HERE, 100 + RULES.sample.seconds), null);
  const text = W.islesWolfTrailTextV1(RULES, trail, 'Cerf', 110, state);
  assert.ok(text.includes('Cerf') && text.includes('8 m') && /\d+ s/.test(text), text);
});

test('équipement : sans cible, l’outil dit quoi faire et garde sa charge ; avec une cible, il en use une, se recharge et rend un reçu', () => {
  const state = W.createIslesEquipmentV268(kit()), charges = {...state.charges};
  assert.ok(charges[SYRINGE] > 0 && charges[CLEANER] > 0);
  let out = W.stepIslesEquipmentV268(state, input({gear: 0, wolf: {sample: null, clean: null}}));
  assert.deepEqual([state.charges[SYRINGE], out.wolf, state.message], [charges[SYRINGE], undefined, RULES.text.noTrace]);
  out = W.stepIslesEquipmentV268(state, input({gear: 1, wolf: {sample: null, clean: {blocked: 'trophy'}}}));
  assert.deepEqual([state.charges[CLEANER], out.wolf, state.message], [charges[CLEANER], undefined, RULES.text.trophyFirst]);
  out = W.stepIslesEquipmentV268(state, input({gear: 1, wolf: {sample: null, clean: null}}));
  assert.equal(state.message, RULES.text.noBody);
  out = W.stepIslesEquipmentV268(state, input({gear: 0, wolf: {sample: {id: 7, species: 'cerf'}, clean: null}}));
  assert.deepEqual(out.wolf, {sampled: {id: 7, species: 'cerf'}});
  assert.deepEqual([state.charges[SYRINGE], out.acceptedGear, out.noise], [charges[SYRINGE] - 1, [SYRINGE], RULES.sample.noiseMeters]);
  assert.ok(out.events.includes('scan'));
  // En recharge : rien, même avec une cible.
  out = W.stepIslesEquipmentV268(state, input({gear: 0, wolf: {sample: {id: 8, species: 'loup'}, clean: null}}));
  assert.deepEqual([state.charges[SYRINGE], out.wolf], [charges[SYRINGE] - 1, undefined]);
  wait(state, state.gearStats[SYRINGE].cooldownSeconds + 1);
  out = W.stepIslesEquipmentV268(state, input({gear: 1, wolf: {sample: null, clean: {id: 'civil'}}}));
  assert.deepEqual(out.wolf, {cleaned: {id: 'civil'}});
  assert.deepEqual([state.charges[CLEANER], out.acceptedGear, out.noise], [charges[CLEANER] - 1, [CLEANER], RULES.clean.noiseMeters]);
  // Une scène qui ne dit rien des traces (les autres modes) garde l'ancien message et la charge.
  const other = W.createIslesEquipmentV268(kit());
  out = W.stepIslesEquipmentV268(other, input({gear: 0}));
  assert.deepEqual([other.charges[SYRINGE], out.wolf, out.acceptedGear], [charges[SYRINGE], undefined, undefined]);
  assert.ok(other.message.includes('Charge conservée'));
});

test('équipement : une charge vide ou un duel qui interdit le tir ne dissolvent rien', () => {
  const state = W.createIslesEquipmentV268(kit());
  state.charges[CLEANER] = 0;
  let out = W.stepIslesEquipmentV268(state, input({gear: 1, wolf: {sample: null, clean: {id: 'civil'}}}));
  assert.equal(out.wolf, undefined);
  const charges = state.charges[SYRINGE];
  out = W.stepIslesEquipmentV268(state, input({gear: 0, rangedLocked: true, wolf: {sample: {id: 1, species: 'cerf'}, clean: null}}));
  assert.deepEqual([out.wolf, state.charges[SYRINGE]], [undefined, charges]);
});

test('une dépouille dissoute n’est plus vue : elle sort de la vue du monde et des corps que les gens remarquent', () => {
  const person = (id, dead) => ({id, type: 'garde', label: 'Garde', model: 'garde', armed: true, x: 0, y: 0, z: 0, yaw: 0, state: 'idle', dead, health: dead ? 0 : 10, maxHealth: 10, seeing: false, serial: dead ? 1 : 0});
  const state = {people: [person('mort', true), person('vivant', false)], seconds: 0};
  const after = W.islesPeopleDissolveBodyV1(state, 'mort');
  assert.notEqual(after, state);
  assert.deepEqual(W.islesPeopleViewV1(after).map(item => item.id), ['vivant']);
  assert.deepEqual(W.islesPeopleViewV1(state).map(item => item.id), ['mort', 'vivant'], 'l’état d’avant n’est pas touché');
  assert.equal(W.islesPeopleDissolveBodyV1(state, 'vivant'), state, 'un vivant ne se dissout pas');
  assert.equal(W.islesPeopleDissolveBodyV1(state, 'inconnu'), state);
});
