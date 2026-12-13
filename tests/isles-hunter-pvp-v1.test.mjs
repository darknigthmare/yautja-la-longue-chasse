import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterPvpV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const P = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterPvpV1.json', 'utf8'));
const badBlood = JSON.parse(await readFile('app/game/data/islesHunterBadBloodStatusV1.json', 'utf8'));
const D = rules.duel, HEALTH = 100, BLOW = 20;
const OFF = {friendlyFire: false}, ON = {friendlyFire: true};
const hunter = (id, more = {}) => ({id, badBlood: false, sanctuary: false, health: HEALTH, ...more});
const hit = (state, settings, attacker, target, more = {}) => P.resolveIslesHunterHitV1(state, rules, settings, {attacker, target, damage: BLOW, timeSeconds: 10, ...more});
const fresh = () => P.createIslesHunterPvpV1();
/** A duel between a and b, fought since `at`. */
function fighting(at = 0) {
  const asked = P.challengeIslesHunterDuelV1(fresh(), rules, {from: 'a', to: 'b', fromBadBlood: false, toBadBlood: false, distance: D.startMeters, timeSeconds: at});
  assert.ok(asked.accepted);
  const answered = P.answerIslesHunterDuelV1(asked.state, rules, {from: 'b', to: 'a', accept: true, distance: D.startMeters, timeSeconds: at});
  assert.ok(answered.started);
  return answered.state;
}

test('the data keeps the common ground by default and names a fault of the code', () => {
  assert.equal(rules.settings.friendlyFire, false);
  assert.ok(badBlood.faults[rules.friendlyFire.killFault], 'la faute du tir ami existe dans le code');
  assert.ok(rules.friendlyFire.damageFactor > 0 && rules.friendlyFire.damageFactor <= 1);
});

test('on the common ground, hunters of the clan do not hurt each other', () => {
  const state = fresh(), out = hit(state, OFF, hunter('a'), hunter('b'));
  assert.equal(out.damage, 0);
  assert.equal(out.reason, 'common-ground');
  assert.equal(out.state, state, 'un coup refusé ne change rien');
});

test('friendly fire is a setting of the room, held by its eldest', () => {
  assert.deepEqual(P.normalizeIslesHunterRoomCombatV1(undefined, rules), {friendlyFire: rules.settings.friendlyFire});
  assert.deepEqual(P.normalizeIslesHunterRoomCombatV1({friendlyFire: true}, rules), ON);
  assert.deepEqual(P.normalizeIslesHunterRoomCombatV1({friendlyFire: 'yes'}, rules), {friendlyFire: rules.settings.friendlyFire});
  assert.deepEqual(P.setIslesHunterRoomCombatV1(OFF, {from: 'b', eldest: 'a', friendlyFire: true}), OFF, 'un compagnon ne change pas la règle');
  assert.deepEqual(P.setIslesHunterRoomCombatV1(OFF, {from: 'a', eldest: 'a', friendlyFire: true}), ON);
  assert.deepEqual(P.setIslesHunterRoomCombatV1(OFF, {from: 'a', eldest: null, friendlyFire: true}), OFF);
  assert.notEqual(P.islesHunterRoomCombatLabelV1(ON), P.islesHunterRoomCombatLabelV1(OFF));
});

test('with friendly fire, a share of the damage passes and killing a hunter is a fault', () => {
  const out = hit(fresh(), ON, hunter('a'), hunter('b'));
  assert.equal(out.reason, 'friendly-fire');
  assert.equal(out.damage, BLOW * rules.friendlyFire.damageFactor);
  assert.equal(out.killed, false);
  assert.equal(out.fault, null);
  const fatal = hit(fresh(), ON, hunter('a'), hunter('b', {health: 1}));
  assert.ok(fatal.killed);
  assert.equal(fatal.damage, 1, 'jamais plus que la vie restante');
  assert.equal(fatal.fault, rules.friendlyFire.killFault);
  assert.equal(fatal.honor, 0);
});

test('a hunter of the clan strikes a Bad Blood freely, who may only strike back those who struck him', () => {
  const exile = hunter('x', {badBlood: true});
  const unprovoked = hit(fresh(), OFF, exile, hunter('a'));
  assert.equal(unprovoked.damage, 0);
  assert.equal(unprovoked.reason, 'not-engaged');
  const hunted = hit(fresh(), OFF, hunter('a'), exile);
  assert.equal(hunted.reason, 'bad-blood-hunt');
  assert.equal(hunted.damage, BLOW * rules.badBloodHunt.damageFactor);
  const back = hit(hunted.state, OFF, exile, hunter('a'), {timeSeconds: 11});
  assert.equal(back.reason, 'retaliation');
  assert.ok(back.damage > 0);
  assert.equal(hit(hunted.state, OFF, exile, hunter('b'), {timeSeconds: 11}).reason, 'not-engaged', 'un autre chasseur n’est pas engagé');
  assert.equal(hit(hunted.state, OFF, exile, hunter('a'), {timeSeconds: 10 + rules.badBloodHunt.engageSeconds}).reason, 'not-engaged', 'l’engagement s’éteint');
  const felled = hit(fresh(), OFF, hunter('a'), hunter('x', {badBlood: true, health: 5}));
  assert.ok(felled.killed && felled.bounty);
  assert.equal(felled.fault, null, 'la traque d’un Bad Blood n’est pas une faute');
  const selfDefence = hit(hunted.state, OFF, exile, hunter('a', {health: 1}), {timeSeconds: 11});
  assert.ok(selfDefence.killed);
  assert.equal(selfDefence.fault, null);
});

test('a sanctuary, a hunter just come back and a blow out of bounds let nothing pass', () => {
  assert.equal(hit(fresh(), ON, hunter('a'), hunter('b', {sanctuary: true})).reason, 'sanctuary');
  assert.equal(hit(fresh(), ON, hunter('a', {sanctuary: true}), hunter('b')).reason, 'sanctuary');
  const back = P.noteIslesHunterRespawnV1(fresh(), rules, 'b', 10);
  assert.equal(hit(back, ON, hunter('a'), hunter('b'), {timeSeconds: 10 + rules.protection.respawnSeconds - 0.1}).reason, 'protected');
  assert.equal(hit(back, ON, hunter('a'), hunter('b'), {timeSeconds: 10 + rules.protection.respawnSeconds}).reason, 'friendly-fire');
  for (const wrong of [{damage: 0}, {damage: -5}, {damage: NaN}, {damage: Infinity}]) assert.equal(hit(fresh(), ON, hunter('a'), hunter('b'), wrong).reason, 'invalid');
  assert.equal(hit(fresh(), ON, hunter('a'), hunter('a')).reason, 'invalid');
  assert.equal(hit(fresh(), ON, hunter('a'), hunter('b', {health: 0})).reason, 'invalid');
  assert.equal(hit(fresh(), ON, hunter('a', {health: 0}), hunter('b')).reason, 'invalid', 'un mort ne frappe pas');
  const capped = hit(fresh(), ON, hunter('a'), hunter('b', {health: 1e6}), {damage: rules.hit.maxDamage * 10});
  assert.equal(capped.damage, rules.hit.maxDamage * rules.friendlyFire.damageFactor);
  const first = hit(fresh(), ON, hunter('a'), hunter('b'));
  assert.equal(hit(first.state, ON, hunter('a'), hunter('b'), {timeSeconds: 10 + rules.hit.minIntervalSeconds / 2}).reason, 'rate');
});

test('a duel is asked, accepted, fought whole, and closed to the others', () => {
  const far = P.challengeIslesHunterDuelV1(fresh(), rules, {from: 'a', to: 'b', fromBadBlood: false, toBadBlood: false, distance: D.startMeters + 1, timeSeconds: 0});
  assert.equal(far.accepted, false);
  assert.equal(P.challengeIslesHunterDuelV1(fresh(), rules, {from: 'a', to: 'a', fromBadBlood: false, toBadBlood: false, distance: 0, timeSeconds: 0}).accepted, false);
  assert.equal(P.challengeIslesHunterDuelV1(fresh(), rules, {from: 'a', to: 'b', fromBadBlood: false, toBadBlood: true, distance: 1, timeSeconds: 0}).accepted, false, 'aucun duel avec un Bad Blood');
  const asked = P.challengeIslesHunterDuelV1(fresh(), rules, {from: 'a', to: 'b', fromBadBlood: false, toBadBlood: false, distance: 1, timeSeconds: 0});
  assert.equal(hit(asked.state, OFF, hunter('a'), hunter('b')).reason, 'common-ground', 'un défi sans réponse n’ouvre rien');
  assert.equal(P.challengeIslesHunterDuelV1(asked.state, rules, {from: 'c', to: 'b', fromBadBlood: false, toBadBlood: false, distance: 1, timeSeconds: 1}).accepted, false);
  assert.equal(P.answerIslesHunterDuelV1(asked.state, rules, {from: 'a', to: 'b', accept: true, distance: 1, timeSeconds: 1}).started, false, 'seul le défié répond');
  const refused = P.answerIslesHunterDuelV1(asked.state, rules, {from: 'b', to: 'a', accept: false, distance: 1, timeSeconds: 1});
  assert.equal(refused.started, false);
  assert.equal(refused.state.duels.length, 0);
  assert.equal(P.answerIslesHunterDuelV1(asked.state, rules, {from: 'b', to: 'a', accept: true, distance: 1, timeSeconds: D.challengeSeconds + 1}).started, false, 'trop tard');

  const state = fighting();
  const blow = hit(state, OFF, hunter('a'), hunter('b'));
  assert.equal(blow.reason, 'duel');
  assert.equal(blow.damage, BLOW * D.damageFactor);
  assert.equal(hit(state, OFF, hunter('b'), hunter('a')).reason, 'duel');
  assert.equal(hit(state, ON, hunter('c'), hunter('a')).reason, 'duel-closed');
  assert.equal(hit(state, ON, hunter('a'), hunter('c')).reason, 'duel-closed');
  const won = hit(state, OFF, hunter('a'), hunter('b', {health: 5}));
  assert.ok(won.killed);
  assert.equal(won.fault, null, 'un duel sanctionné n’est pas une faute');
  assert.equal(won.honor, D.winnerHonor);
  assert.equal(won.state.duels.length, 0);
  assert.equal(P.challengeIslesHunterDuelV1(won.state, rules, {from: 'b', to: 'a', fromBadBlood: false, toBadBlood: false, distance: 1, timeSeconds: 10 + D.cooldownSeconds - 1}).accepted, false);
  assert.ok(P.challengeIslesHunterDuelV1(won.state, rules, {from: 'b', to: 'a', fromBadBlood: false, toBadBlood: false, distance: 1, timeSeconds: 10 + D.cooldownSeconds}).accepted);
});

test('a duellist who kneels ends the duel: the other wins and may not strike him any more', () => {
  const state = fighting();
  const out = P.yieldIslesHunterDuelV1(state, rules, {id: 'b', timeSeconds: 30});
  assert.equal(out.winner, 'a');
  assert.equal(out.honor, D.winnerHonor);
  assert.equal(hit(out.state, OFF, hunter('a'), hunter('b'), {timeSeconds: 31}).reason, 'common-ground');
  assert.equal(P.yieldIslesHunterDuelV1(fresh(), rules, {id: 'b', timeSeconds: 30}).winner, null);
});

test('challenges expire, and a duel is broken by distance, by time or by a departure', () => {
  const asked = P.challengeIslesHunterDuelV1(fresh(), rules, {from: 'a', to: 'b', fromBadBlood: false, toBadBlood: false, distance: 1, timeSeconds: 0}).state;
  const here = {a: {x: 0, z: 0}, b: {x: 5, z: 0}}, present = ['a', 'b'];
  assert.equal(P.stepIslesHunterPvpV1(asked, rules, {timeSeconds: D.challengeSeconds, present, positions: here}).events.length, 0);
  const expired = P.stepIslesHunterPvpV1(asked, rules, {timeSeconds: D.challengeSeconds + 1, present, positions: here});
  assert.deepEqual(expired.events, [{type: 'duel-expired', a: 'a', b: 'b'}]);
  assert.equal(expired.state.duels.length, 0);

  const state = fighting();
  const calm = P.stepIslesHunterPvpV1(state, rules, {timeSeconds: 5, present, positions: here});
  assert.equal(calm.state, state, 'rien ne change tant que rien n’arrive');
  const apart = P.stepIslesHunterPvpV1(state, rules, {timeSeconds: 5, present, positions: {a: {x: 0, z: 0}, b: {x: D.leashMeters + 1, z: 0}}});
  assert.deepEqual(apart.events, [{type: 'duel-broken', a: 'a', b: 'b', why: 'leash'}]);
  assert.equal(P.stepIslesHunterPvpV1(state, rules, {timeSeconds: D.limitSeconds + 1, present, positions: here}).events[0].why, 'limit');
  const left = P.stepIslesHunterPvpV1(state, rules, {timeSeconds: 5, present: ['a'], positions: here});
  assert.equal(left.events[0].why, 'left');
  assert.equal(left.state.duels.length, 0);
});

test('messages of the channel are checked on arrival', () => {
  const parse = (event, payload) => P.islesHunterPvpParseV1(event, payload, rules);
  assert.deepEqual(parse('hunterHit', {from: 'a', to: 'b', damage: 12, weapon: 'blade', extra: 1}), {type: 'hunterHit', from: 'a', to: 'b', damage: 12, weapon: 'blade'});
  assert.equal(parse('hunterHit', {from: 'a', to: 'a', damage: 12, weapon: 'blade'}), null);
  assert.equal(parse('hunterHit', {from: 'a', to: 'b', damage: rules.hit.maxDamage + 1, weapon: 'blade'}), null);
  assert.equal(parse('hunterHit', {from: 'a', to: 'b', damage: 12, weapon: 'nuke'}), null);
  assert.equal(parse('hunterHit', {from: 'a', to: 'b', damage: '12', weapon: 'blade'}), null);
  assert.deepEqual(parse('duel', {from: 'a', to: 'b', action: 'yield'}), {type: 'duel', from: 'a', to: 'b', action: 'yield'});
  assert.equal(parse('duel', {from: 'a', to: 'b', action: 'cheat'}), null);
  assert.deepEqual(parse('roomCombat', {from: 'a', friendlyFire: true}), {type: 'roomCombat', from: 'a', friendlyFire: true});
  assert.equal(parse('roomCombat', {from: 'a', friendlyFire: 1}), null);
  assert.deepEqual(parse('standing', {from: 'a', badBlood: true}), {type: 'standing', from: 'a', badBlood: true});
  assert.equal(parse('standing', {from: 'x'.repeat(65), badBlood: true}), null);
  assert.equal(parse('state', {from: 'a'}), null);
  assert.equal(parse('hunterHit', null), null);
});
