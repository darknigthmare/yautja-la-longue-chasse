import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterBadBloodStatusV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const B = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterBadBloodStatusV1.json', 'utf8'));
const free = JSON.parse(await readFile('app/game/data/islesFreeHuntV1.json', 'utf8'));
const G = rules.gravity, R = rules.redemption, E = rules.effects;
const PLACE = '9.4 Camp des braconniers';
const fault = (kind, more = {}) => ({kind, atSeconds: 100, place: PLACE, witnesses: 1, ...more});
const record = (state, kind, more) => B.recordIslesHunterFaultV1(state, rules, fault(kind, more));
/** A hunter declared Bad Blood by `badBloodAt` grave faults (an offence judged at once; the killing of an unarmed person is
 * graduated since lot I, tests/isles-honneur-gradue-v1.test.mjs). */
function exiled() {
  let state = B.createIslesHunterBadBloodV1();
  for (let i = 0; i < rules.badBloodAt; i++) state = record(state, 'unworthy-prey').state;
  return state;
}
const half = () => 0.5;

test('the data carries the offences of the code, none of which targets a child', () => {
  for (const [kind, spec] of Object.entries(rules.faults)) {
    assert.ok(G[spec.gravity], kind + ' a une gravité connue');
    if (spec.repeatGravity) assert.ok(G[spec.repeatGravity]);
    assert.doesNotMatch(kind + spec.label, /enfant|child/i);
  }
  assert.equal(G.judgement.honor, free.honor.fault, 'la faute grave coûte l’honneur de la chasse libre');
  assert.equal(rules.badBloodAt, 3, 'trois fautes (MODE_THE_ISLES, 14.2)');
});

test('a grave fault costs honour and a level of reputation, and counts towards the status', () => {
  const out = record(B.createIslesHunterBadBloodV1(), 'stolen-merit');
  assert.equal(out.verdict.gravity, 'judgement');
  assert.equal(out.verdict.honor, G.judgement.honor);
  assert.equal(out.verdict.reputationLevels, G.judgement.reputationLevels);
  assert.equal(out.state.count, 1);
  assert.equal(out.state.status, 'clan');
  assert.equal(out.verdict.declared, false);
  const profile = B.applyIslesHunterVerdictV1({honor: 50, reputationPenalty: 0, faults: 0, other: 'kept'}, rules, out.verdict);
  assert.deepEqual(profile, {honor: 0, reputationPenalty: 1, faults: 1, other: 'kept'}, 'l’honneur ne descend pas sous zéro');
});

test('three grave faults make a Bad Blood of the Isles, declared once', () => {
  let state = B.createIslesHunterBadBloodV1(), declared = 0;
  for (let i = 0; i < rules.badBloodAt; i++) {
    const out = record(state, 'unworthy-prey', {atSeconds: 100 + i});
    state = out.state; if (out.verdict.declared) declared++;
    assert.equal(B.isIslesHunterBadBloodV1(state), i === rules.badBloodAt - 1);
  }
  assert.equal(declared, 1);
  assert.equal(state.declaredAtSeconds, 100 + rules.badBloodAt - 1);
  const again = record(state, 'unarmed-kill');
  assert.equal(again.verdict.declared, false, 'déjà Bad Blood');
  assert.equal(again.state.status, 'bad-blood');
});

test('killing a Yautja outside a sanctioned duel is the immediate exile', () => {
  const out = record(B.createIslesHunterBadBloodV1(), 'hunter-kill');
  assert.equal(out.verdict.gravity, 'exile');
  assert.ok(out.verdict.declared);
  assert.equal(out.state.status, 'bad-blood');
  assert.match(out.verdict.message, /Bad Blood des Îles/);
});

test('a blame costs honour only, then becomes a grave fault when repeated', () => {
  let state = B.createIslesHunterBadBloodV1();
  const first = record(state, 'tech-left');
  assert.equal(first.verdict.gravity, 'blame');
  assert.equal(first.verdict.reputationLevels, 0);
  assert.equal(first.state.count, 0);
  state = first.state;
  for (let i = 1; i < rules.blameRepeatAt - 1; i++) state = record(state, 'tech-left').state;
  const repeated = record(state, 'tech-left');
  assert.equal(repeated.verdict.gravity, 'judgement');
  assert.equal(repeated.state.count, 1);
  assert.equal(record(first.state, 'brother-left').verdict.gravity, 'blame', 'une autre infraction garde son premier blâme');
});

test('an offence without witness nor trace is written down but not established', () => {
  const out = record(B.createIslesHunterBadBloodV1(), 'unarmed-kill', {witnesses: 0, traces: false});
  assert.equal(out.verdict.established, false);
  assert.equal(out.verdict.honor, 0);
  assert.equal(out.state.count, 0);
  assert.equal(out.state.record.length, 1);
  const profile = {honor: 500, reputationPenalty: 0, faults: 0};
  assert.equal(B.applyIslesHunterVerdictV1(profile, rules, out.verdict), profile);
  assert.ok(record(B.createIslesHunterBadBloodV1(), 'unarmed-kill', {witnesses: 0}).verdict.established, 'un corps laissé est une trace');
});

test('an unknown offence changes nothing, and the record is bounded', () => {
  const state = B.createIslesHunterBadBloodV1();
  const out = record(state, 'jaywalking');
  assert.equal(out.state, state);
  assert.equal(out.verdict, null);
  let long = state;
  for (let i = 0; i < rules.recordLimit + 5; i++) long = record(long, 'tech-left', {atSeconds: i}).state;
  assert.equal(long.record.length, rules.recordLimit);
  assert.equal(long.record.at(-1).atSeconds, rules.recordLimit + 4);
});

test('the status marks the hunter, closes the altar and stops the honour of the clan', () => {
  const clan = B.islesHunterBadBloodEffectsV1(B.createIslesHunterBadBloodV1(), rules);
  assert.deepEqual([clan.marked, clan.honorGainFactor, clan.altarContracts, clan.pvpTarget], [false, 1, true, false]);
  const state = exiled(), effects = B.islesHunterBadBloodEffectsV1(state, rules);
  assert.ok(effects.marked);
  assert.equal(effects.mark, E.mark);
  assert.equal(effects.altarContracts, E.altarContracts);
  assert.equal(effects.pvpTarget, true);
  assert.equal(B.islesHunterHonorGainV1(state, rules, 200), Math.round(200 * E.honorGainFactor));
  assert.equal(B.islesHunterHonorGainV1(state, rules, -100), -100, 'une perte reste entière');
  assert.equal(B.islesHunterHonorGainV1(B.createIslesHunterBadBloodV1(), rules, 200), 200);
});

test('the bounty goes to those who fell the Bad Blood, once per cooldown', () => {
  const state = exiled(), bounty = E.bounty;
  const alone = B.fellIslesHunterBadBloodV1(state, rules, {atSeconds: 5000, killerId: 'a', companions: []});
  assert.deepEqual(alone.honor, {a: bounty.honor});
  const group = B.fellIslesHunterBadBloodV1(state, rules, {atSeconds: 5000, killerId: 'a',
    companions: [{id: 'b', distance: bounty.rangeMeters - 1}, {id: 'c', distance: bounty.rangeMeters + 1}, {id: 'a', distance: 0}]});
  assert.deepEqual(Object.keys(group.honor).sort(), ['a', 'b']);
  assert.equal(group.honor.a + group.honor.b, bounty.honor, 'le total reste la prime');
  assert.ok(group.honor.a > group.honor.b);
  const soon = B.fellIslesHunterBadBloodV1(group.state, rules, {atSeconds: 5000 + bounty.cooldownSeconds - 1, killerId: 'b', companions: []});
  assert.deepEqual(soon.honor, {});
  const later = B.fellIslesHunterBadBloodV1(group.state, rules, {atSeconds: 5000 + bounty.cooldownSeconds, killerId: 'b', companions: []});
  assert.deepEqual(later.honor, {b: bounty.honor});
  assert.deepEqual(B.fellIslesHunterBadBloodV1(B.createIslesHunterBadBloodV1(), rules, {atSeconds: 1, killerId: 'a', companions: []}).honor, {}, 'aucune prime sur un chasseur du clan');
});

test('Enforcers come for a Bad Blood at dates drawn from the data, never when calm nor during the redemption', () => {
  const spec = E.enforcer;
  let state = exiled();
  const drawn = B.stepIslesHunterEnforcerV1(state, rules, {worldSeconds: 1000, calm: false, random: half});
  assert.equal(drawn.spawn, false);
  assert.equal(drawn.state.enforcerAtSeconds, 1000 + (spec.firstAfterSeconds[0] + spec.firstAfterSeconds[1]) / 2);
  state = drawn.state;
  const due = state.enforcerAtSeconds;
  assert.equal(B.stepIslesHunterEnforcerV1(state, rules, {worldSeconds: due - 1, calm: false, random: half}).spawn, false);
  assert.equal(B.stepIslesHunterEnforcerV1(state, rules, {worldSeconds: due, calm: true, random: half}).spawn, false);
  const came = B.stepIslesHunterEnforcerV1(state, rules, {worldSeconds: due, calm: false, random: half});
  assert.ok(came.spawn);
  assert.equal(came.state.enforcerAtSeconds, due + (spec.everySeconds[0] + spec.everySeconds[1]) / 2);
  const surrendered = B.beginIslesHunterRedemptionV1(state, rules, {atAltar: true, alert: 0, atSeconds: due}).state;
  assert.equal(B.stepIslesHunterEnforcerV1(surrendered, rules, {worldSeconds: due + 10, calm: false, random: half}).spawn, false);
  assert.equal(B.stepIslesHunterEnforcerV1(B.createIslesHunterBadBloodV1(), rules, {worldSeconds: 1e6, calm: false, random: half}).spawn, false);
});

test('the hunt of redemption: surrender at the altar, a worthy prey by the blade, the trophy brought back', () => {
  const state = exiled();
  assert.equal(B.beginIslesHunterRedemptionV1(B.createIslesHunterBadBloodV1(), rules, {atAltar: true, alert: 0, atSeconds: 1}).accepted, false);
  assert.equal(B.beginIslesHunterRedemptionV1(state, rules, {atAltar: false, alert: 0, atSeconds: 1}).accepted, false);
  assert.equal(B.beginIslesHunterRedemptionV1(state, rules, {atAltar: true, alert: R.maxAlert + 1, atSeconds: 1}).accepted, false);
  const begun = B.beginIslesHunterRedemptionV1(state, rules, {atAltar: true, alert: 0, atSeconds: 2000});
  assert.ok(begun.accepted);
  assert.equal(begun.state.redemption.minHonor, R.trophyMinHonor[0]);
  assert.equal(B.beginIslesHunterRedemptionV1(begun.state, rules, {atAltar: true, alert: 0, atSeconds: 2001}).accepted, false, 'déjà nommée');
  assert.equal(B.completeIslesHunterRedemptionV1(begun.state, rules, {atAltar: true, alert: 0}).redeemed, false, 'sans proie');

  const prey = {kind: 'jaguar', label: 'jaguar', honor: R.trophyMinHonor[0], atSeconds: 2500, byBlade: true};
  assert.equal(B.noteIslesHunterRedemptionTrophyV1(begun.state, rules, {...prey, atSeconds: 1999}).answers, false, 'prise avant la reddition');
  assert.equal(B.noteIslesHunterRedemptionTrophyV1(begun.state, rules, {...prey, honor: prey.honor - 1}).answers, false);
  assert.equal(B.noteIslesHunterRedemptionTrophyV1(begun.state, rules, {...prey, byBlade: false}).answers, !R.bladeOnly);
  const taken = B.noteIslesHunterRedemptionTrophyV1(begun.state, rules, prey);
  assert.ok(taken.answers);
  assert.equal(B.noteIslesHunterRedemptionTrophyV1(taken.state, rules, {...prey, kind: 'lion'}).state, taken.state, 'la première proie reste');
  assert.equal(B.loseIslesHunterRedemptionTrophyV1(taken.state).redemption.trophy, null);

  assert.equal(B.completeIslesHunterRedemptionV1(taken.state, rules, {atAltar: false, alert: 0}).redeemed, false);
  const done = B.completeIslesHunterRedemptionV1(taken.state, rules, {atAltar: true, alert: 0});
  assert.ok(done.redeemed);
  assert.equal(done.state.status, 'clan');
  assert.equal(done.state.count, 0);
  assert.equal(done.state.redemptions, 1);
  assert.equal(done.reputationLevels, R.restoresReputationLevels);
  assert.equal(done.achievement, R.achievement);
  assert.equal(done.codex, R.codex);
  assert.equal(B.islesHunterBadBloodEffectsV1(done.state, rules).marked, false);
  assert.equal(B.islesHunterRedemptionMinHonorV1(done.state, rules), R.trophyMinHonor[1], 'le rachat suivant demande davantage');
});

test('a fault during the hunt of redemption loses it', () => {
  const begun = B.beginIslesHunterRedemptionV1(exiled(), rules, {atAltar: true, alert: 0, atSeconds: 2000}).state;
  const out = record(begun, 'unarmed-kill', {atSeconds: 2100});
  assert.ok(out.verdict.redemptionFailed);
  assert.equal(out.state.redemption, null);
  assert.equal(out.state.status, 'bad-blood');
  assert.ok(B.beginIslesHunterRedemptionV1(out.state, rules, {atAltar: true, alert: 0, atSeconds: 2200}).accepted, 'on peut se rendre de nouveau');
});

test('a limit of redemptions, when the data sets one, makes the exile final', () => {
  const limited = {...rules, redemption: {...R, maxRedemptions: 1}};
  const state = {...exiled(), redemptions: 1};
  const out = B.beginIslesHunterRedemptionV1(state, limited, {atAltar: true, alert: 0, atSeconds: 1});
  assert.equal(out.accepted, false);
  assert.match(out.message, /définitif/);
});

test('a stored standing is read back, and damaged data gives a hunter of the clan', () => {
  const state = B.beginIslesHunterRedemptionV1(exiled(), rules, {atAltar: true, alert: 0, atSeconds: 2000}).state;
  assert.deepEqual(B.normalizeIslesHunterBadBloodV1(JSON.parse(JSON.stringify(state)), rules), state);
  for (const raw of [null, undefined, 3, 'x', [], {status: 'king', count: 'many', record: [{kind: 'nope'}, 4], blames: {nope: 3}}]) {
    assert.deepEqual(B.normalizeIslesHunterBadBloodV1(raw, rules), B.createIslesHunterBadBloodV1());
  }
  const odd = B.normalizeIslesHunterBadBloodV1({status: 'clan', redemption: {minHonor: 5}, declaredAtSeconds: 9, enforcerAtSeconds: 9}, rules);
  assert.deepEqual([odd.redemption, odd.declaredAtSeconds, odd.enforcerAtSeconds], [null, null, null], 'un chasseur du clan n’a ni rachat ni traque');
});

test('the Enforcer fights by the engine of the bosses: his health, his damage on every attack, no trophy', async () => {
  const bossBundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesBossV1";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  const Boss = await import('data:text/javascript;base64,' + Buffer.from(bossBundle.outputFiles[0].text).toString('base64'));
  const spec = E.enforcer, def = B.islesHunterEnforcerBossV1(rules);
  assert.equal(def.id, B.ISLES_HUNTER_ENFORCER_BOSS_V1);
  assert.equal(def.health, spec.health);
  assert.equal(def.phases.length, spec.phases.length);
  for (const phase of def.phases) for (const attack of phase.attacks) assert.equal(attack.damage, spec.damage);
  assert.equal(def.defeat.honor, 0, 'on ne gagne rien à abattre un frère du clan');
  const bosses = B.islesHunterEnforcerBossRulesV1({bosses: {hale: {id: 'hale'}}, heat: {}}, rules);
  assert.deepEqual(Object.keys(bosses.bosses).sort(), ['enforcer', 'hale']);
  // He sees an uncamouflaged hunter in range, comes to his range and shoots; brought to nothing, he falls without a choice.
  const at = {x: 0, y: 0, z: 0};
  let fight = Boss.createIslesBossV1(bosses, 'enforcer', at, 7);
  const input = hits => ({hunter: {x: 40, y: 0, z: 0}, cloaked: false, moving: false, hits, lineOfSight: true, canStand: () => true});
  let damage = 0;
  for (let i = 0; i < 40; i++) { const out = Boss.stepIslesBossV1(bosses, fight, input([]), 0.25); fight = out.state; damage += out.hunterDamage; }
  assert.ok(damage > 0, 'il tire');
  assert.ok(fight.x > 10, 'il avance vers le chasseur');
  const events = [];
  for (let i = 0; i < 30 && fight.status === 'fighting'; i++) { const out = Boss.stepIslesBossV1(bosses, fight, input([{target: 'body', weapon: 'blade', damage: 60}]), 0.25); fight = out.state; events.push(...out.events); }
  assert.equal(fight.status, 'defeated');
  assert.equal(events.find(event => event.type === 'defeated').text, spec.defeatText);
  assert.ok(events.some(event => event.type === 'phase' && event.label === spec.phases[1].label), 'il passe aux lames');
});

test('the Enforcer comes from behind the hunter on standing ground, and leaves when the trail is lost or the hunter redeemed', () => {
  const half = () => 0.5, spec = E.enforcer, mid = (spec.spawnMeters[0] + spec.spawnMeters[1]) / 2;
  const behind = B.islesHunterEnforcerSpawnPointV1(rules, {x: 100, z: 100, facing: 0}, half, () => true);
  assert.ok(Math.abs(behind.x - 100) < 1e-9 && Math.abs(behind.z - (100 - mid)) < 1e-9, 'derrière : à l’opposé du regard');
  const aside = B.islesHunterEnforcerSpawnPointV1(rules, {x: 0, z: 0, facing: 0}, half, (x, z) => z > -mid + 1);
  assert.ok(aside && Math.abs(Math.hypot(aside.x, aside.z) - mid) < 1e-9, 'un autre angle quand le sol derrière est impraticable');
  assert.equal(B.islesHunterEnforcerSpawnPointV1(rules, {x: 0, z: 0, facing: 0}, half, () => false), null);
  const bad = {...B.createIslesHunterBadBloodV1(), status: 'bad-blood'};
  assert.equal(B.islesHunterEnforcerGoesV1(bad, rules, spec.loseMeters - 1), false);
  assert.equal(B.islesHunterEnforcerGoesV1(bad, rules, spec.loseMeters + 1), true);
  assert.equal(B.islesHunterEnforcerGoesV1(B.createIslesHunterBadBloodV1(), rules, 5), true, 'racheté : il repart');
});

test('the Enforcer follows the trail of a hunter he does not see, down to his range, on standing ground only', () => {
  const step = (at, canStand = () => true) => B.islesHunterEnforcerTrailV1(at, {x: 0, z: 0}, {speed: 4, keepRange: 10, dt: 0.5}, canStand);
  assert.deepEqual(step({x: 50, z: 0}), {x: 48, z: 0});
  assert.deepEqual(step({x: 11, z: 0}), {x: 10, z: 0}, 'il s’arrête à sa distance');
  assert.deepEqual(step({x: 8, z: 0}), {x: 8, z: 0});
  assert.deepEqual(step({x: 50, z: 0}, () => false), {x: 50, z: 0}, 'pas sur un sol impraticable');
});
