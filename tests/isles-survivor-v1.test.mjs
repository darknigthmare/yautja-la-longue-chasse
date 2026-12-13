/** The Isles · survivors of the Chasse inversée (islesSurvivorV1): survivor level, walkie-talkies, and the radio the
 * Yautja can listen to and jam. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesSurvivorV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesSurvivorV1.json', 'utf8'));
const T = rules.talkie, I = rules.intercept, J = rules.jam;
/** Seeded source in [0, 1). */
const seeded = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const QUIET = {secondsAlive: 0, piecesFound: 0, piecesDelivered: 0, revives: 0, hunterHits: 0, calledExtraction: false, result: 'dead', teammatesEscaped: 0};
const team = () => S.createSurvivorRadioV1([{id: 'a'}, {id: 'b'}, {id: 'c', level: 20}], rules);

test('levels: each one costs more than the last, up to the last level', () => {
  assert.equal(S.survivorLevelXpV1(1, rules), 0);
  let before = 0, step = 0;
  for (let level = 2; level <= rules.level.max; level++) {
    const need = S.survivorLevelXpV1(level, rules);
    assert.ok(need - before > step, 'niveau ' + level);
    step = need - before; before = need;
  }
  assert.deepEqual(S.survivorLevelV1(0, rules), {level: 1, title: 'Recrue', into: 0, next: rules.level.base, progress: 0});
  const half = S.survivorLevelV1(rules.level.base / 2, rules);
  assert.equal(half.level, 1); assert.equal(half.progress, 0.5);
  assert.equal(S.survivorLevelV1(rules.level.base, rules).level, 2);
  const top = S.survivorLevelV1(1e9, rules);
  assert.equal(top.level, rules.level.max); assert.equal(top.next, null); assert.equal(top.progress, 1); assert.equal(top.title, 'Rescapé des Îles');
});

test('a match gives experience line by line; an escape is worth more than holding, which is worth more than dying', () => {
  const X = rules.level.xp;
  assert.deepEqual(S.survivorMatchXpV1(QUIET, rules), {total: X.match, lines: [{label: 'Partie jouée', xp: X.match}]});
  const full = S.survivorMatchXpV1({secondsAlive: 610, piecesFound: 2, piecesDelivered: 1, revives: 1, hunterHits: 100, calledExtraction: true, result: 'escaped', teammatesEscaped: 3}, rules);
  assert.equal(full.total, X.match + 10 * X.perMinuteAlive + 2 * X.pieceFound + X.pieceDelivered + X.revive + X.hunterHitCap + X.call + X.escaped + 3 * X.teammateEscaped);
  assert.ok(full.lines.some(line => line.label === 'Évadé'));
  const xp = result => S.survivorMatchXpV1({...QUIET, result}, rules).total;
  assert.ok(xp('escaped') > xp('held') && xp('held') > xp('dead'));
  assert.equal(S.survivorMatchXpV1({...QUIET, piecesFound: -3, revives: NaN}, rules).total, X.match, 'des nombres faux ne donnent rien');
});

test('a profile grows match after match, says what it unlocks, and stops at the last level', () => {
  let profile = S.survivorProfileV1({xp: 'x', matches: -2});
  assert.deepEqual(profile, S.SURVIVOR_NEW_PROFILE_V1);
  const good = {secondsAlive: 900, piecesFound: 3, piecesDelivered: 3, revives: 2, hunterHits: 20, calledExtraction: true, result: 'escaped', teammatesEscaped: 4};
  const once = S.survivorApplyMatchV1(profile, good, rules);
  assert.equal(once.from, 1); assert.ok(once.to >= 2); assert.equal(once.gained, once.lines.reduce((sum, line) => sum + line.xp, 0));
  assert.deepEqual(once.unlocked.map(u => u.id), rules.level.unlocks.filter(u => u.level <= once.to).map(u => u.id));
  assert.deepEqual(profile, S.SURVIVOR_NEW_PROFILE_V1, 'le profil d’entrée n’est pas modifié');
  const seen = [];
  for (let i = 0; i < 400; i++) { const r = S.survivorApplyMatchV1(profile, good, rules); profile = r.profile; seen.push(...r.unlocked.map(u => u.id)); }
  assert.equal(S.survivorLevelV1(profile.xp, rules).level, rules.level.max);
  assert.equal(profile.xp, S.survivorLevelXpV1(rules.level.max, rules)); assert.equal(profile.matches, 400); assert.equal(profile.escapes, 400);
  assert.deepEqual(seen, rules.level.unlocks.map(u => u.id), 'chaque récompense une fois, dans l’ordre');
  assert.equal(S.survivorApplyMatchV1(profile, good, rules).gained, 0);
});

test('levels improve the talkie: range, battery, channels', () => {
  assert.deepEqual(S.survivorPerksV1(1, rules), {talkieRange: 1, battery: 1, channels: T.channels, unlocked: []});
  const top = S.survivorPerksV1(rules.level.max, rules);
  assert.equal(top.talkieRange, 1.4); assert.equal(top.battery, 2); assert.equal(top.channels, T.channels + 2);
  const radio = team();
  assert.equal(radio.talkies.a.rangeMeters, T.rangeMeters); assert.equal(radio.talkies.c.rangeMeters, T.rangeMeters * 1.4);
  assert.equal(radio.talkies.c.battery, T.batterySeconds * 2);
  assert.equal(S.survivorTalkieSetV1(radio, 'a', {channel: 3}), false, 'canal pas encore gagné');
  assert.equal(S.survivorTalkieSetV1(radio, 'c', {channel: 4}), true);
  assert.equal(S.survivorTalkieSetV1(radio, 'zz', {on: false}), false);
});

test('talkies: a closed list, a pace, a battery, a channel and a range', () => {
  const radio = team(), at = {x: 0, z: 0}, random = seeded(1);
  assert.deepEqual(S.survivorTransmitV1(radio, 'a', 'texte libre', at, 0, rules), {ok: false, reason: 'inconnu'});
  const sent = S.survivorTransmitV1(radio, 'a', 'piece', at, 10, rules);
  assert.equal(sent.ok, true); assert.equal(radio.talkies.a.battery, T.batterySeconds - T.transmitSeconds);
  assert.deepEqual(S.survivorTransmitV1(radio, 'a', 'ok', at, 10 + T.minIntervalSeconds - 0.1, rules), {ok: false, reason: 'trop tôt'});
  const tx = sent.transmission;
  // Whole inside the clear part of the range, garbled further, nothing beyond.
  const near = S.survivorHearV1(radio, tx, {id: 'b', x: T.rangeMeters * T.clearFraction - 1, z: 0}, 10, rules, random);
  assert.deepEqual(near, {clarity: 1, text: 'J’ai trouvé une pièce.'});
  const far = S.survivorHearV1(radio, tx, {id: 'b', x: T.rangeMeters * 0.9, z: 0}, 10, rules, random);
  assert.ok(far.clarity > 0 && far.clarity < 1); assert.ok(far.text.includes('·')); assert.equal(far.text.length, near.text.length);
  assert.equal(S.survivorHearV1(radio, tx, {id: 'b', x: T.rangeMeters + 1, z: 0}, 10, rules, random), null);
  assert.equal(S.survivorHearV1(radio, tx, {id: 'a', x: 0, z: 0}, 10, rules, random), null, 'on ne s’entend pas soi-même');
  S.survivorTalkieSetV1(radio, 'b', {channel: 2});
  assert.equal(S.survivorHearV1(radio, tx, {id: 'b', x: 5, z: 0}, 10, rules, random), null, 'autre canal');
  S.survivorTalkieSetV1(radio, 'b', {channel: 1, on: false});
  assert.equal(S.survivorHearV1(radio, tx, {id: 'b', x: 5, z: 0}, 10, rules, random), null, 'éteint');
  assert.deepEqual(S.survivorTransmitV1(radio, 'b', 'ok', at, 20, rules), {ok: false, reason: 'éteint'});
  // The battery runs out.
  let now = 20, count = 1;
  while (S.survivorTransmitV1(radio, 'a', 'ok', at, now, rules).ok) { now += T.minIntervalSeconds; count++; }
  assert.equal(count, Math.floor(T.batterySeconds / T.transmitSeconds));
  assert.deepEqual(S.survivorTransmitV1(radio, 'a', 'ok', at, now + 5, rules), {ok: false, reason: 'batterie vide'});
  assert.equal(S.survivorTalkieViewV1(radio, 'a', at, now, rules).label, 'Batterie vide');
  S.stepSurvivorRadioV1(radio, now + T.keepSeconds + 1, rules);
  assert.deepEqual(radio.air, []);
});

test('garbling is deterministic and keeps more letters when the signal is clearer', () => {
  const text = 'Tous à l’extraction.', lost = (clarity, seed) => [...S.survivorGarbleV1(text, clarity, seeded(seed))].filter(c => c === '·').length;
  assert.equal(S.survivorGarbleV1(text, 1, seeded(1)), text);
  assert.equal(S.survivorGarbleV1(text, 0.5, seeded(4)), S.survivorGarbleV1(text, 0.5, seeded(4)));
  assert.ok(lost(0.2, 4) > lost(0.8, 4));
  assert.equal(lost(0, 4), [...text].filter(c => c !== ' ').length);
  assert.equal(S.survivorClarityV1(10, 0, 0.5), 0);
});

test('the Yautja listens: a clear signal gives the place, a weak one a direction that wanders; scanning the channel doubles the reach', () => {
  const radio = team(), tx = S.survivorTransmitV1(radio, 'a', 'hunter', {x: 0, z: 30}, 5, rules).transmission;
  const close = S.survivorInterceptV1(radio, tx, {x: 0, z: 30 - I.rangeMeters * I.clearFraction + 1, scanning: null}, 5, rules, seeded(2));
  assert.equal(close.clarity, 1); assert.equal(close.text, 'Il est sur moi !'); assert.deepEqual(close.located, {x: 0, z: 30}); assert.equal(close.bearing, 0);
  assert.equal(close.seconds, I.revealSeconds);
  const weak = S.survivorInterceptV1(radio, tx, {x: 0, z: 30 - I.rangeMeters * 0.9, scanning: null}, 5, rules, seeded(2));
  assert.ok(weak.clarity < 1 && weak.located === null && weak.text.includes('·'));
  assert.ok(Math.abs(weak.bearing) <= (1 - weak.clarity) * I.bearingErrorDegrees * Math.PI / 180 && weak.bearing !== 0);
  const beyond = {x: 0, z: 30 - I.rangeMeters * 1.5};
  assert.equal(S.survivorInterceptV1(radio, tx, {...beyond, scanning: null}, 5, rules, seeded(2)), null, 'hors de portée du masque passif');
  assert.equal(S.survivorInterceptV1(radio, tx, {...beyond, scanning: 2}, 5, rules, seeded(2)), null, 'mauvais canal');
  assert.ok(S.survivorInterceptV1(radio, tx, {...beyond, scanning: 1}, 5, rules, seeded(2)), 'le bon canal porte deux fois plus loin');
  const east = S.survivorInterceptV1(radio, {...tx, x: 10, z: 0}, {x: 0, z: 0, scanning: null}, 5, rules, seeded(2));
  assert.ok(Math.abs(east.bearing - Math.PI / 2) < 1e-9, 'relèvement comme les orientations du jeu : atan2(dx, dz)');
});

test('the Yautja jams: talkies inside the radius are mute and deaf, the mask hears nothing meanwhile, then a cooldown', () => {
  const radio = team(), hunter = {x: 0, z: 0, cloakEnergy: 100}, random = seeded(3);
  assert.deepEqual(S.survivorJamV1(radio, {...hunter, cloakEnergy: J.cloakEnergyCost - 1}, 0, rules), {ok: false, cloakEnergy: J.cloakEnergyCost - 1, readyIn: 0});
  const jam = S.survivorJamV1(radio, hunter, 100, rules);
  assert.deepEqual(jam, {ok: true, cloakEnergy: 100 - J.cloakEnergyCost, readyIn: J.seconds + J.cooldownSeconds});
  assert.deepEqual(S.survivorTransmitV1(radio, 'a', 'help', {x: J.radiusMeters - 1, z: 0}, 101, rules), {ok: false, reason: 'brouillé'});
  assert.match(S.survivorTalkieViewV1(radio, 'a', {x: 1, z: 0}, 101, rules).label, /brouillé/);
  const outside = S.survivorTransmitV1(radio, 'b', 'help', {x: J.radiusMeters + 5, z: 0}, 101, rules);
  assert.equal(outside.ok, true, 'hors du rayon, le talkie émet');
  assert.equal(S.survivorHearV1(radio, outside.transmission, {id: 'a', x: 10, z: 0}, 101, rules, random), null, 'dans le rayon, on ne reçoit rien');
  assert.ok(S.survivorHearV1(radio, outside.transmission, {id: 'c', x: J.radiusMeters + 10, z: 0}, 101, rules, random));
  assert.equal(S.survivorInterceptV1(radio, outside.transmission, {x: 0, z: 0, scanning: 1}, 101, rules, random), null, 'le brouillage rend aussi le masque sourd');
  assert.equal(S.survivorJamV1(radio, hunter, 100 + J.seconds + 1, rules).ok, false, 'recharge');
  S.stepSurvivorRadioV1(radio, 100 + J.seconds, rules);
  assert.equal(radio.jam, null);
  assert.equal(S.survivorTransmitV1(radio, 'a', 'help', {x: 1, z: 0}, 100 + J.seconds + 1, rules).ok, true);
  assert.equal(S.survivorJamV1(radio, hunter, 100 + J.seconds + J.cooldownSeconds, rules).ok, true);
});
