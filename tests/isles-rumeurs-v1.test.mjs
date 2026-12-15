// IA2 « filmer et partager » of The Isles (after lot F): a civilian who films the hunter feeds a rumour of its island; the
// rumour draws curious people, journalists (both unarmed, never worthy) and bounty hunters (armed, worthy prey), then fades.
// Children never film, are never visitors and are never drawn toward the danger.
// Story: ISLES-RUMEURS
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesRumeursV1";
export * from "./app/game/isles/islesCivilsMemoireV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const living = await json('app/game/data/islesLivingWorldV1.json');
const R = await json('app/game/data/islesResidentsV1.json');
const D = F.ISLES_RUMEURS_V1, DAY = 1440, FILM = R.reactions.filming, STEP = 0.5;
const rules = F.islesRumeursPeopleRulesV1(living.people, D);
const types = rules.types;
const ISLAND = 'verdant', ZONE = 'z1';
const placeAt = x => (x < 5000 ? {islandId: ISLAND, zoneId: ZONE} : {islandId: 'ailleurs', zoneId: 'z9'});
const FILMS = Object.entries(R.reactions.kinds).filter(([, kind]) => kind.films).map(([id]) => id);

/** A person as the step of the rumours reads it (fixture factory). */
const person = (id, more = {}) => ({id, type: 'citadin', x: 100, z: 100, dead: false, armed: false, seeing: true, civilMode: 'alerter', civilReaction: FILMS[0], ...more});
/** Runs the step of the rumours for `seconds`, with `people(i)` giving the people of each step. */
function film(state, seconds, people, minute0 = 600) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const out = F.stepIslesRumeursV1(state, D, R, {dt: STEP, minute: minute0 + i * STEP / 60, people: people(i), types, placeAt});
    state = out.state; events.push(...out.events);
  }
  return {state, events};
}
const WHOLE = FILM.evidenceSeconds + FILM.uploadSeconds + 2;

test('les données : trois visiteurs, curieux et journalistes désarmés, chasseurs de primes armés ; paliers croissants ; pas de réseau nommé', () => {
  assert.deepEqual(Object.keys(D.visitors.kinds).sort(), ['chasseur-de-primes', 'curieux', 'journaliste']);
  assert.ok(FILMS.length, 'une réaction filme dans islesResidentsV1.json');
  for (let i = 1; i < D.tiers.length; i++) assert.ok(D.tiers[i].from > D.tiers[i - 1].from);
  for (const tier of D.tiers) for (const kind of Object.keys(tier.visitors)) assert.ok(D.visitors.kinds[kind], kind);
  assert.equal(D.visitors.kinds.curieux.armed, false); assert.equal(D.visitors.kinds.journaliste.armed, false);
  assert.equal(D.visitors.kinds['chasseur-de-primes'].armed, true);
  const text = JSON.stringify(D);
  assert.doesNotMatch(text, /tiktok|youtube|instagram|facebook|twitter|snapchat|réseaux? sociaux/i, 'un yautja ne perçoit que des signaux');
  assert.match(D.hint.text, /signal capté/);
});

test('les types des visiteurs : jamais des enfants ; curieux et journalistes non dignes ; chasseurs de primes dignes ; règles d’origine intactes', () => {
  const before = JSON.stringify(living.people);
  const curious = types[F.islesRumeurTypeV1('curieux')], press = types[F.islesRumeurTypeV1('journaliste')], hunter = types[F.islesRumeurTypeV1('chasseur-de-primes')];
  for (const type of [curious, press, hunter]) { assert.ok(type); assert.ok(!type.child && !type.minor && !type.dog); }
  for (const type of [curious, press]) { assert.equal(type.armed, false); assert.ok(!type.provoked); assert.ok(!type.honor); assert.ok(!type.damage); }
  assert.equal(hunter.armed, true); assert.ok(hunter.honor > 0); assert.ok(hunter.damage > 0);
  assert.equal(hunter.label, 'chasseur de primes');
  assert.equal(JSON.stringify(living.people), before, 'les règles d’origine ne changent pas');
  assert.equal(F.islesRumeurKindOfTypeV1(F.islesRumeurTypeV1('journaliste')), 'journaliste');
  assert.equal(F.islesRumeurKindOfTypeV1('citadin'), null);
  // A base that is a child, or an armed visitor made from an unarmed base, is refused.
  const odd = {...D, visitors: {...D.visitors, kinds: {curieux: {...D.visitors.kinds.curieux, base: 'enfant'},
    'chasseur-de-primes': {...D.visitors.kinds['chasseur-de-primes'], base: 'touriste'}}}};
  const refused = F.islesRumeursPeopleRulesV1(living.people, odd).types;
  assert.equal(refused[F.islesRumeurTypeV1('curieux')], undefined);
  assert.equal(refused[F.islesRumeurTypeV1('chasseur-de-primes')], undefined);
});

test('filmer : une vidéo tenue puis gardée nourrit la rumeur de l’île filmée, une seule fois par personne, de façon déterministe', () => {
  const a = film(F.createIslesRumeursV1(), WHOLE, () => [person('p1')]);
  const b = film(F.createIslesRumeursV1(), WHOLE, () => [person('p1')]);
  assert.deepEqual(a, b, 'même monde, même rumeur');
  const videos = a.events.filter(event => event.type === 'video');
  assert.equal(videos.length, 1);
  assert.equal(videos[0].islandId, ISLAND); assert.equal(videos[0].zoneId, ZONE); assert.equal(videos[0].by, 'p1');
  assert.ok(F.islesRumeurStrengthV1(a.state, D, ISLAND, 700) > 0);
  // The same person, filming on: no second video.
  const again = film(a.state, WHOLE, () => [person('p1')], 700);
  assert.equal(again.events.filter(event => event.type === 'video').length, 0);
  // Too short a film is no proof.
  const short = film(F.createIslesRumeursV1(), FILM.evidenceSeconds - 1, i => [person('p2', {seeing: i * STEP < FILM.evidenceSeconds - 1})]);
  const after = film(short.state, FILM.uploadSeconds + 2, () => [person('p2', {civilMode: 'fuir', seeing: false})], 700);
  assert.equal(after.events.length, 0);
});

test('filmer : ni un enfant, ni une personne armée, ni celui qui appelle sans filmer ; un mort ne partage rien, un passant parti partage', () => {
  const none = more => film(F.createIslesRumeursV1(), WHOLE, () => [person('x', more)]).events.length;
  assert.equal(none({type: 'enfant'}), 0, 'un enfant ne filme pas');
  assert.equal(none({type: 'lyceen'}), 0, 'un lycéen ne filme pas');
  assert.equal(none({type: 'policier', armed: true}), 0);
  assert.equal(none({civilReaction: 'appeler'}), 0);
  assert.equal(none({civilMode: 'fuir'}), 0);
  assert.equal(none({seeing: false}), 0, 'il faut voir le chasseur');
  const held = FILM.evidenceSeconds + 1, until = Math.round(held / STEP);
  const killed = film(F.createIslesRumeursV1(), WHOLE, i => [person('k', i < until ? {} : {dead: true, civilMode: 'fuir'})]);
  assert.equal(killed.events.length, 0, 'mort avant l’envoi : pas de vidéo');
  const gone = film(F.createIslesRumeursV1(), WHOLE, i => (i < until ? [person('g')] : []));
  assert.equal(gone.events.length, 1, 'parti avec son téléphone, il envoie la vidéo');
});

test('la rumeur s’estompe : linéaire, puis oubliée ; un journaliste pèse plus', () => {
  const s = film(F.createIslesRumeursV1(), WHOLE, () => [person('p1')]).state;
  const now = F.islesRumeurStrengthV1(s, D, ISLAND, 610);
  const later = F.islesRumeurStrengthV1(s, D, ISLAND, 610 + DAY / 2);
  assert.ok(Math.abs(now - later - D.rumor.decayPerDay / 2) < 1e-6);
  const end = 610 + DAY * (now / D.rumor.decayPerDay + 0.1);
  assert.equal(F.islesRumeurStrengthV1(s, D, ISLAND, end), 0);
  const forgotten = F.stepIslesRumeursV1(s, D, R, {dt: STEP, minute: end, people: [], types, placeAt}).state;
  assert.equal(forgotten.islands[ISLAND], undefined);
  const press = film(F.createIslesRumeursV1(), WHOLE, () => [person('j', {type: F.islesRumeurTypeV1('journaliste')})]).events[0];
  assert.ok(press.gain > D.rumor.gainPerVideo);
  // Many videos: the rumour never passes its maximum.
  let state = F.createIslesRumeursV1();
  for (let n = 0; n < 8; n++) state = film(state, WHOLE, () => [person('m' + n)], 600 + n).state;
  assert.ok(F.islesRumeurStrengthV1(state, D, ISLAND, 610) <= D.rumor.max);
  assert.equal(F.islesRumeurTierV1(D, F.islesRumeurStrengthV1(state, D, ISLAND, 610)).id, D.tiers[D.tiers.length - 1].id);
});

/** A rumour of a given strength on the island, its focus at (100, 100). */
const rumour = (strength, minute = 600) => ({...F.createIslesRumeursV1(), islands: {[ISLAND]: {strength, minute, videoMinute: minute, videos: 1, zoneId: ZONE, x: 100, z: 100, sent: 0, last: {}}}});
function visit(state, {minutes = 120, hunter = {x: 110, z: 100}, present = () => ({})} = {}) {
  const spawns = [];
  for (let m = 0; m <= minutes; m++) {
    const out = F.islesRumeurVisitorsDueV1(state, D, {islandId: ISLAND, minute: 600 + m, hunter, present: present(spawns), seed: 42});
    state = out.state; spawns.push(...out.spawns);
  }
  return {state, spawns};
}

test('les visiteurs : selon la force, près du lieu filmé, loin du chasseur, plafonnés, jamais des enfants, déterministes', () => {
  const loud = visit(rumour(D.rumor.max));
  assert.deepEqual(loud, visit(rumour(D.rumor.max)), 'même graine, mêmes visiteurs');
  const kinds = new Set(loud.spawns.map(spawn => spawn.kind));
  assert.deepEqual([...kinds].sort(), ['chasseur-de-primes', 'curieux', 'journaliste']);
  assert.equal(new Set(loud.spawns.map(spawn => spawn.id)).size, loud.spawns.length, 'des identifiants uniques');
  for (const spawn of loud.spawns) {
    const type = types[spawn.type];
    assert.ok(type && !type.child && !type.minor, 'jamais un enfant');
    assert.equal(spawn.type, F.islesRumeurTypeV1(spawn.kind));
    assert.ok(Math.hypot(spawn.x - 110, spawn.z - 100) >= D.visitors.minHunterMeters - 1e-6, 'loin du chasseur');
    assert.ok(Math.hypot(spawn.x - 100, spawn.z - 100) <= D.visitors.spawnMeters[1] + 1e-6, 'près du lieu filmé');
  }
  // Those already there count: the cap of the tier holds.
  const top = D.tiers[D.tiers.length - 1].visitors;
  const capped = visit(rumour(D.rumor.max), {present: spawns => Object.fromEntries(Object.keys(top).map(kind => [kind, spawns.filter(s => s.kind === kind).length]))});
  for (const [kind, rule] of Object.entries(top)) assert.ok(capped.spawns.filter(s => s.kind === kind).length <= rule.max, kind);
  // A faint rumour draws only the curious; a hunter far away, or an island in silence, draws nobody.
  const faint = visit(rumour(D.tiers[1].from + 1, 600), {minutes: 30});
  assert.ok(faint.spawns.length > 0 && faint.spawns.every(spawn => spawn.kind === 'curieux'));
  assert.equal(visit(rumour(D.rumor.max), {hunter: {x: 100 + D.visitors.arriveMeters + 50, z: 100}}).spawns.length, 0);
  assert.equal(visit(rumour(D.tiers[1].from - 1)).spawns.length, 0);
  assert.equal(visit(F.createIslesRumeursV1()).spawns.length, 0);
});

test('l’indice du Bio-masque : discret, rien en silence, le nom de l’île et la force sinon', () => {
  assert.equal(F.islesRumeurSignalTextV1(F.createIslesRumeursV1(), D, ISLAND, 'Verdant', 600), null);
  assert.equal(F.islesRumeurSignalTextV1(rumour(D.tiers[1].from - 1), D, ISLAND, 'Verdant', 600), null);
  const text = F.islesRumeurSignalTextV1(rumour(D.rumor.max), D, ISLAND, 'Verdant', 600);
  assert.match(text, /signal capté/); assert.match(text, /Verdant/); assert.match(text, new RegExp(D.tiers[D.tiers.length - 1].force));
});

test('la sauvegarde : champ facultatif, ancien profil valide, données invalides écartées', () => {
  const old = F.migrateIslesProfileV1({version: 1});
  assert.equal('rumeursV1' in old, false);
  const saved = F.islesRumeursSaveV1(rumour(50));
  assert.equal('filming' in saved, false, 'les films en cours ne sont pas gardés');
  const kept = F.migrateIslesProfileV1(JSON.parse(JSON.stringify({version: 1, rumeursV1: saved})));
  assert.deepEqual(kept.rumeursV1, saved);
  assert.deepEqual(F.islesRumeursFromSaveV1(kept.rumeursV1).islands, saved.islands);
  assert.equal(F.migrateIslesProfileV1({version: 1, rumeursV1: 'x'}).rumeursV1, undefined);
  assert.equal(F.migrateIslesRumeursV1({islands: {a: {strength: 'fort'}}}), null);
  assert.equal(F.migrateIslesRumeursV1({islands: {}}), null);
});

// The people step: the reaction id kept with the mode (lot F did not keep it), which the rumours read.
const sourceArch = await json('app/game/data/islesArchipelagoV1.json');
const peopleWorld = F.createArchipelagoWorldV1(sourceArch, 900, living);
test('dans le pas des PNJ : la réaction gardée appartient au mode choisi', () => {
  const world = peopleWorld, TILE = world.map.tileMeters, NOON = {hour: 12, day: 0}, CLEAR = living.weatherTypes.clair;
  const hunter = (x, z) => ({x, y: Math.max(0, world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE)).height), z, cloaked: false, moving: false});
  const site = world.sites.find(item => living.people.islands[world.placeAt(item.x, item.z)?.islandId]?.responder === 'police' && item.stamp === 'city') ?? world.sites[0];
  const C = F.ISLES_CIVILS_MEMOIRE_V1, base = C.memory.tiers[0].effects;
  const civil = {...rules, civilsV1: {data: C, residents: R, effects: {...base, modeBias: {alerter: 1, fuir: 0, 'se-cacher': 0, figer: 0}}}};
  let state = F.createIslesPeopleV1(sourceArch.seed);
  for (let i = 0; i < 10; i++) state = F.stepIslesPeopleV1(state, rules, world, {...hunter(site.x, site.z), cloaked: true}, NOON, CLEAR, 0.1).state;
  const adult = state.people.find(p => !types[p.type]?.armed && !types[p.type]?.minor && !types[p.type]?.dog && !p.aboard);
  assert.ok(adult, 'un civil près de ' + site.id);
  const at = hunter(adult.x + Math.sin(adult.yaw) * 8, adult.z + Math.cos(adult.yaw) * 8);
  let reacted = null;
  for (let i = 0; i < 20 && !reacted; i++) {
    state = F.stepIslesPeopleV1(state, civil, world, at, NOON, CLEAR, 0.1).state;
    reacted = state.people.find(p => p.civilMode && p.civilReaction) ?? null;
  }
  assert.ok(reacted, 'un civil réagit');
  assert.equal(F.islesCivilModeOfV1(C, reacted.civilReaction), reacted.civilMode);
  for (const p of state.people) if (types[p.type]?.minor) assert.equal(p.civilReaction, undefined, 'un enfant ne choisit rien');
});
