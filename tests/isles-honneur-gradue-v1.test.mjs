// Lot I (ISLES_DECISIONS_DESIGN_20261215.md, GD2 et GD10) : code d'honneur gradué, Enforcer, style de la prise.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

async function load(entry) {
  const bundled = await build({stdin: {contents: 'export * from "./' + entry + '";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
}
const B = await load('app/game/isles/islesHunterBadBloodStatusV1');
const RT = await load('app/game/isles/islesBibleRuntimeV1');
const H = await load('app/game/isles/islesHonorStyleV1');
const P = await load('app/game/isles/islesPeopleV1');
const rules = JSON.parse(await readFile('app/game/data/islesHunterBadBloodStatusV1.json', 'utf8'));
const style = JSON.parse(await readFile('app/game/data/islesHonorStyleV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const LADDER = rules.faults['unarmed-kill'].ladder;
const fault = (atSeconds, more = {}) => ({kind: 'unarmed-kill', atSeconds, place: '9.4 Camp', witnesses: 1, ...more});

test('GD2 : la donnée gradue le meurtre d’un désarmé — perte d’honneur, blâme, puis Bad Blood avec Enforcer', () => {
  assert.deepEqual(LADDER.map(step => step.gravity), ['loss', 'blame', 'exile']);
  assert.ok(rules.gravity.loss, 'la gravité « perte d’honneur » existe');
  assert.equal(rules.gravity.loss.counts, 0);
  assert.equal(rules.gravity.loss.reputationLevels, 0);
  assert.ok(LADDER.at(-1).enforcerAfterSeconds > 0, 'l’Enforcer est envoyé après un délai de la donnée');
  for (const step of LADDER) assert.doesNotMatch(step.text, /enfant|child/i);
});

test('1re faute : perte d’honneur seule, rien ne compte vers le statut', () => {
  const out = B.recordIslesHunterFaultV1(B.createIslesHunterBadBloodV1(), rules, fault(100));
  assert.equal(out.verdict.gravity, 'loss');
  assert.equal(out.verdict.ladderStep, 1);
  assert.equal(out.verdict.reputationLevels, 0);
  assert.equal(out.verdict.counted, 0);
  assert.equal(out.state.count, 0);
  assert.equal(out.state.status, 'clan');
  assert.equal(out.state.blames['unarmed-kill'], 1);
  assert.match(out.verdict.message, /honneur perdu/i);
});

test('2e faute : blâme du clan (honneur en plus), toujours du clan', () => {
  let state = B.recordIslesHunterFaultV1(B.createIslesHunterBadBloodV1(), rules, fault(100)).state;
  const out = B.recordIslesHunterFaultV1(state, rules, fault(200));
  assert.equal(out.verdict.gravity, 'blame');
  assert.equal(out.verdict.ladderStep, 2);
  assert.equal(out.verdict.honor, rules.gravity.blame.honor);
  assert.equal(out.state.status, 'clan');
  assert.match(out.verdict.message, /blâme/);
  state = out.state;
  assert.match(RT.islesBibleLadderStandingV1(state), /^Blâmé par le clan/);
  assert.match(RT.islesBibleLadderStandingV1(state), /Bad Blood et Enforcer/);
});

test('3e faute : Bad Blood des Îles, Enforcer envoyé à la date fixée, puis il arrive', () => {
  let state = B.createIslesHunterBadBloodV1();
  for (const at of [100, 200]) state = B.recordIslesHunterFaultV1(state, rules, fault(at)).state;
  const out = B.recordIslesHunterFaultV1(state, rules, fault(300));
  assert.equal(out.verdict.gravity, 'exile');
  assert.ok(out.verdict.declared);
  assert.equal(out.state.status, 'bad-blood');
  assert.equal(out.state.enforcerAtSeconds, 300 + LADDER[2].enforcerAfterSeconds);
  assert.match(out.verdict.message, /Enforcer/);
  const early = B.stepIslesHunterEnforcerV1(out.state, rules, {worldSeconds: 300 + LADDER[2].enforcerAfterSeconds - 1, calm: false, random: () => 0.5});
  assert.equal(early.spawn, false);
  const due = B.stepIslesHunterEnforcerV1(out.state, rules, {worldSeconds: 300 + LADDER[2].enforcerAfterSeconds, calm: false, random: () => 0.5});
  assert.equal(due.spawn, true);
});

test('une faute sans témoin ni trace ne fait pas monter l’échelle', () => {
  const out = B.recordIslesHunterFaultV1(B.createIslesHunterBadBloodV1(), rules, fault(100, {witnesses: 0, traces: false}));
  assert.equal(out.verdict.established, false);
  assert.equal(out.state.blames['unarmed-kill'], undefined);
});

test('une ancienne sauvegarde se relit sans sanction rétroactive, le rachat remet l’échelle à zéro', () => {
  const old = B.normalizeIslesHunterBadBloodV1({status: 'clan', count: 2, blames: {}, record: []}, rules);
  assert.equal(B.recordIslesHunterFaultV1(old, rules, fault(1)).verdict.gravity, 'loss');
  let state = B.createIslesHunterBadBloodV1();
  for (const at of [1, 2, 3]) state = B.recordIslesHunterFaultV1(state, rules, fault(at)).state;
  state = B.beginIslesHunterRedemptionV1(state, rules, {atAltar: true, alert: 0, atSeconds: 10}).state;
  state = B.noteIslesHunterRedemptionTrophyV1(state, rules, {kind: 'jaguar', label: 'jaguar', honor: 99, atSeconds: 11, byBlade: true}).state;
  state = B.completeIslesHunterRedemptionV1(state, rules, {atAltar: true, alert: 0}).state;
  assert.equal(state.status, 'clan');
  assert.deepEqual(state.blames, {});
  assert.equal(RT.islesBibleLadderStandingV1(state), null);
});

test('le runtime de la Bible applique le blâme et l’exil gradués au profil, et montre le statut', () => {
  const NOW = Date.parse('2026-12-15T12:00:00Z');
  const step = (rt, more = {}) => RT.stepIslesBibleRuntimeV1(rt, {dt: 1, nowMs: NOW, worldSeconds: 100, day: 0, hour: 12, hunter: {x: 0, z: 0}, zoneAt: () => null,
    inside: null, island: 'verdant', night: false, weather: 'clair', reputation: 1, faults: 0, missionsDone: {}, alert: 0, ...more});
  let rt = step(RT.createIslesBibleRuntimeV1()).runtime;
  const one = step(rt, {faultsDone: [{kind: 'unarmed-kill', witnesses: 1, place: 'Verdant'}]});
  assert.deepEqual([one.effects.honor, one.effects.reputation, one.effects.faults], [0, 0, 0], 'la perte a été payée au coup');
  const two = step(one.runtime, {faultsDone: [{kind: 'unarmed-kill', witnesses: 1, place: 'Verdant'}]});
  assert.deepEqual([two.effects.honor, two.effects.reputation, two.effects.faults], [rules.gravity.blame.honor, 0, 0]);
  assert.match(RT.islesBibleViewV1(two.runtime, {nowMs: NOW, worldSeconds: 100}).standing.blame, /Blâmé par le clan/);
  const three = step(two.runtime, {worldSeconds: 400, faultsDone: [{kind: 'unarmed-kill', witnesses: 1, place: 'Verdant'}]});
  assert.equal(three.effects.reputation, -rules.gravity.exile.reputationLevels);
  assert.equal(three.effects.faults, 1);
  const view = RT.islesBibleViewV1(three.runtime, {nowMs: NOW, worldSeconds: 400}).standing;
  assert.equal(view.badBlood, true);
  assert.equal(view.blame, null);
  assert.equal(three.runtime.badBlood.enforcerAtSeconds, 400 + LADDER[2].enforcerAfterSeconds);
  rt = three.runtime;
  assert.ok(three.notes.some(note => /Enforcer/.test(note)));
});

test('GD10 : la traque furtive rapporte plus que le duel ouvert, qui rapporte plus qu’une prise ordinaire', () => {
  const memory = H.createIslesHonorStyleMemoryV1();
  const base = {honor: 40, atSeconds: 0, armed: true, unseen: false, duel: false, fault: false};
  const stalk = H.judgeIslesHonorStyleV1(memory, style, {...base, unseen: true}).verdict;
  const duel = H.judgeIslesHonorStyleV1(memory, style, {...base, duel: true}).verdict;
  const plain = H.judgeIslesHonorStyleV1(memory, style, base).verdict;
  assert.equal(stalk.style, 'traque');
  assert.equal(duel.style, 'duel');
  assert.equal(plain.style, 'ordinaire');
  assert.ok(stalk.honor > duel.honor && duel.honor > plain.honor, [stalk.honor, duel.honor, plain.honor].join(' > '));
  const unarmedDuel = H.judgeIslesHonorStyleV1(memory, style, {...base, armed: false, duel: true}).verdict;
  assert.equal(unarmedDuel.style, 'ordinaire', 'un duel exige une proie armée');
  assert.match(H.islesHonorStyleNoteV1(stalk), /traque furtive/);
  assert.equal(H.islesHonorStyleNoteV1(plain), '');
});

test('GD10 : le massacre et la proie indigne ne rapportent rien ; une faute garde sa perte', () => {
  let memory = H.createIslesHonorStyleMemoryV1();
  const kill = at => ({honor: 30, atSeconds: at, armed: true, unseen: true, duel: false, fault: false});
  const results = [];
  for (let i = 0; i < style.massacre.chainAt; i++) { const out = H.judgeIslesHonorStyleV1(memory, style, kill(i * 5)); memory = out.memory; results.push(out.verdict); }
  assert.ok(results.slice(0, -1).every(v => v.honor > 0));
  assert.equal(results.at(-1).style, 'massacre');
  assert.equal(results.at(-1).honor, 0);
  const later = H.judgeIslesHonorStyleV1(memory, style, kill(style.massacre.chainAt * 5 + style.massacre.windowSeconds + 1)).verdict;
  assert.equal(later.style, 'traque', 'la cadence retombée, la traque reprend sa valeur');
  assert.equal(H.judgeIslesHonorStyleV1(H.createIslesHonorStyleMemoryV1(), style, {...kill(0), honor: 0}).verdict.style, 'indigne');
  const sin = H.judgeIslesHonorStyleV1(H.createIslesHonorStyleMemoryV1(), style, {...kill(0), honor: -100, fault: true}).verdict;
  assert.deepEqual([sin.style, sin.honor], ['faute', -100]);
});

test('les enfants restent hors d’atteinte : ni blessés ni fautes à collecter', () => {
  const people = living.people, childTypes = Object.entries(people.types).filter(([, t]) => t.child || t.minor).map(([id]) => id);
  assert.ok(childTypes.length > 0, 'la donnée déclare des enfants protégés');
  for (const type of childTypes) {
    const state = {...P.createIslesPeopleV1(1), people: [{id: 'p1', type, label: 'x', x: 0, z: 0, health: 10, armed: false, dead: false, state: 'calm'}]};
    const hit = P.damageIslesPeopleV1(state, people, 'p1', 999, {blade: true});
    assert.equal(hit.killed, false, type);
    assert.equal(hit.fault, false, type);
    assert.equal(hit.state, state, type + ' : rien ne change');
  }
  for (const kind of Object.keys(rules.faults)) assert.doesNotMatch(kind + rules.faults[kind].label, /enfant|child/i);
});
