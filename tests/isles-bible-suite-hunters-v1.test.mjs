import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteHuntersV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const H = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

const RULES = H.ISLES_SUITE_HUNTERS_RULES_V1;
const HEAT = {island: '', zones: [], blizzardWeather: [], max: 0, start: 0, low: 0, lossPerSecond: 0, blizzardLossPerSecond: 0,
  gainPerSecond: 0, restGainPerSecond: 0, damagePerSecond: 0, sources: []};
const BOSSES = H.islesSuiteTharBossRulesV1({bosses: {}, heat: HEAT}, RULES.thar);

/** A fake archipelago: two zones per island, islands 10 km apart. */
function zonesFor(islands) {
  return islands.flatMap((island, i) => [0, 1].map(k => ({id: island + '.' + k, island, x: i * 10000 + k * 300, z: 0, radius: 80})));
}
const ZONES = zonesFor(['saltmarsh', 'shallows', 'verdant', 'solana', 'hollowpine', 'redmesa', 'tallgrass', 'highland', 'frost-isle']);
/** Rules with one rival of the roster, alone, on one island; overrides merged into the rival rules. */
function oneRival(id, more = {}) {
  const spec = RULES.rivals.roster.find(r => r.id === id);
  return {...RULES.rivals, count: [1, 1], roster: [{...spec, islands: ['saltmarsh']}], islandStaySeconds: 1e9, ...more};
}
const FAR = {x: 99999, z: 99999, island: null, honor: 0, badBlood: false};
const stepR = (rules, state, more) => H.stepIslesSuiteRivalsV1(rules, state, {dt: 1, player: FAR, markedPreyId: null, prey: [], zones: ZONES, ...more});
function runR(rules, state, seconds, more) {
  const events = [];
  for (let i = 0; i < seconds; i++) { const out = stepR(rules, state, typeof more === 'function' ? more(state, i) : more); state = out.state; events.push(...out.events); }
  return {state, events};
}

test('two to four rivals, deterministic per seed, each on one of his islands', () => {
  const counts = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const a = H.createIslesSuiteRivalsV1(RULES.rivals, seed, ZONES), b = H.createIslesSuiteRivalsV1(RULES.rivals, seed, ZONES);
    assert.deepEqual(a, b);
    assert.ok(a.rivals.length >= 2 && a.rivals.length <= 4);
    counts.add(a.rivals.length);
    for (const r of a.rivals) {
      const spec = RULES.rivals.roster.find(s => s.id === r.id);
      if (spec.islands.length) assert.ok(spec.islands.includes(r.island), r.id + ' on ' + r.island);
    }
  }
  assert.ok(counts.size >= 2, 'counts vary with the seed');
  // Same inputs, same hunt.
  const s = H.createIslesSuiteRivalsV1(RULES.rivals, 7, ZONES);
  assert.deepEqual(runR(RULES.rivals, s, 200, {}).state, runR(RULES.rivals, s, 200, {}).state);
  assert.equal(H.createIslesSuiteRivalsV1(RULES.rivals, 7, []).rivals.length, 0);
});

test('a rival stalks and takes his own prey, never a child nor a human', () => {
  const rules = oneRival('kel-vahr');
  let state = H.createIslesSuiteRivalsV1(rules, 3, ZONES);
  const r = state.rivals[0];
  const prey = [
    {id: 'kid', species: 'alligator', island: 'saltmarsh', x: r.x + 5, z: r.z, alive: true, child: true},
    {id: 'man', species: 'alligator', island: 'saltmarsh', x: r.x + 6, z: r.z, alive: true, human: true},
    {id: 'croc', species: 'alligator', island: 'saltmarsh', x: r.x + 40, z: r.z, alive: true},
  ];
  const out = runR(rules, state, 30, {prey});
  const kills = out.events.filter(e => e.type === 'kill');
  assert.deepEqual(kills.map(e => e.prey), ['croc']);
  assert.ok(kills[0].text.length > 0);
  assert.equal(out.state.rivals[0].takes, 1);
});

test('a marked prey left alone is warned about, then claimed; the hunter coming back makes the rival yield', () => {
  const rules = oneRival('kel-vahr');
  const state = H.createIslesSuiteRivalsV1(rules, 5, ZONES);
  const r = state.rivals[0];
  const marked = {id: 'm1', species: 'puma', island: 'saltmarsh', x: r.x + 30, z: r.z, alive: true};
  const away = {x: r.x + 3000, z: r.z, island: 'saltmarsh', honor: 0, badBlood: false};
  const out = runR(rules, state, rules.claimAfterSeconds + 30, {prey: [marked], markedPreyId: 'm1', player: away});
  const types = out.events.map(e => e.type);
  assert.ok(types.indexOf('warning') >= 0 && types.indexOf('warning') < types.indexOf('claimed'), types.join(','));
  const warnAt = out.events.findIndex(e => e.type === 'warning');
  assert.ok(warnAt >= 0);
  // Returning after the warning: he yields and leaves the prey alone.
  let s2 = runR(rules, state, rules.warnAfterSeconds + 2, {prey: [marked], markedPreyId: 'm1', player: away}).state;
  assert.equal(s2.rivals[0].mark.warned, true);
  const back = {...away, x: marked.x + 5, z: marked.z};
  const after = runR(rules, s2, rules.claimAfterSeconds + 30, {prey: [marked], markedPreyId: 'm1', player: back});
  assert.deepEqual(after.events.map(e => e.type).filter(t => t !== 'greeting'), ['yielded']);
  s2 = after.state;
  assert.equal(s2.rivals[0].takes, 0);
});

test('a patient rival of the sign style leaves his sign and lets the prey live', () => {
  const rules = oneRival('ruuk-taal');
  const state = H.createIslesSuiteRivalsV1(rules, 9, ZONES);
  const r = state.rivals[0];
  const marked = {id: 'm2', species: 'ours-brun', island: 'saltmarsh', x: r.x + 20, z: r.z, alive: true};
  const away = {x: r.x + 3000, z: r.z, island: 'saltmarsh', honor: 0, badBlood: false};
  const out = runR(rules, state, rules.claimAfterSeconds * 1.5 + 60, {prey: [marked], markedPreyId: 'm2', player: away});
  assert.ok(out.events.some(e => e.type === 'signed'));
  assert.ok(!out.events.some(e => e.type === 'claimed'));
  assert.equal(out.state.rivals[0].takes, 0);
});

test('greets an honourable hunter he sees, once per cooldown; not when camouflaged far', () => {
  const rules = oneRival('kel-vahr');
  const state = H.createIslesSuiteRivalsV1(rules, 11, ZONES);
  const r = state.rivals[0];
  const near = s => ({x: s.rivals[0].x + 10, z: s.rivals[0].z, island: 'saltmarsh', honor: 1000, badBlood: false});
  const out = runR(rules, state, 60, s => ({player: near(s)}));
  assert.equal(out.events.filter(e => e.type === 'greeting').length, 1);
  const low = runR(rules, state, 10, s => ({player: {...near(s), honor: 10}}));
  assert.equal(low.events.filter(e => e.type === 'greeting').length, 0);
  const hidden = runR(rules, state, 10, s => ({player: {...near(s), x: s.rivals[0].x + 28, cloaked: true}}));
  assert.equal(hidden.events.length, 0);
  assert.ok(r);
});

test('avoids a Bad Blood (scratched mask) and keeps away', () => {
  const rules = oneRival('kel-vahr');
  const state = H.createIslesSuiteRivalsV1(rules, 13, ZONES);
  const r = state.rivals[0];
  const player = {x: r.x + 20, z: r.z, island: 'saltmarsh', honor: 5000, badBlood: true};
  const out = runR(rules, state, 60, {player});
  assert.equal(out.events.filter(e => e.type === 'avoided').length, 1);
  assert.ok(!out.events.some(e => e.type === 'greeting'));
  assert.ok(Math.hypot(out.state.rivals[0].x - player.x, out.state.rivals[0].z - player.z) > 20);
});

test('rivals sail to another of their islands after their stay; save round-trips', () => {
  const rules = {...oneRival('ishaan'), islandStaySeconds: 10, roster: [RULES.rivals.roster.find(r => r.id === 'ishaan')]};
  const out = runR(rules, H.createIslesSuiteRivalsV1(rules, 2, ZONES), 30, {});
  assert.ok(out.events.some(e => e.type === 'travel'));
  const saved = JSON.parse(JSON.stringify(H.islesSuiteRivalsSaveV1(out.state)));
  const back = H.normalizeIslesSuiteRivalsV1(saved, rules, 2, ZONES);
  assert.deepEqual(back.rivals.map(r => [r.id, r.island, r.takes]), out.state.rivals.map(r => [r.id, r.island, r.takes]));
  assert.deepEqual(H.normalizeIslesSuiteRivalsV1(null, rules, 2, ZONES), H.createIslesSuiteRivalsV1(rules, 2, ZONES));
});

// ------------------------------------------------------------------------------------------------------------ Thar-Kesh

const T = RULES.thar;
const stepT = (state, more) => H.stepIslesSuiteTharV1(T, BOSSES, state, {worldHours: 0, progress: 0, player: {x: 1e6, z: 1e6, island: null}, zones: ZONES, ...more});

test('Thar-Kesh sleeps until the progress threshold, then appears with victims (adults only)', () => {
  let s = H.createIslesSuiteTharV1(42);
  let out = stepT(s, {progress: T.unlockProgress - 1});
  assert.equal(out.state.status, 'dormant');
  out = stepT(s, {progress: T.unlockProgress, worldHours: 5});
  s = out.state;
  assert.equal(s.status, 'roaming');
  assert.equal(out.events[0].type, 'tharUnlocked');
  assert.ok(T.route.includes(s.island));
  assert.equal(out.events.filter(e => e.type === 'tharVictim').length, T.victimsPerStay);
  assert.ok(s.victims.every(v => v.island === s.island && !v.clue.includes('{next}')));
  assert.deepEqual(stepT(H.createIslesSuiteTharV1(42), {progress: T.unlockProgress, worldHours: 5}).state, s);
  // Children are never victims even if the data lists one.
  const bad = {...T, victims: [{id: 'enfant', label: 'x', clue: 'x', child: true}, ...T.victims]};
  const o2 = H.stepIslesSuiteTharV1(bad, BOSSES, H.createIslesSuiteTharV1(42), {worldHours: 0, progress: 99, player: FAR, zones: ZONES});
  assert.ok(o2.state.victims.every(v => v.kind !== 'enfant'));
});

test('he moves along his route, bodies go cold past the cap, clues track him', () => {
  let s = stepT(H.createIslesSuiteTharV1(1), {progress: 99, worldHours: 0}).state;
  const first = s.island;
  let out = stepT(s, {progress: 99, worldHours: T.stayHours});
  assert.ok(out.events.some(e => e.type === 'tharMoved' && e.from === first && e.to === T.route[(T.route.indexOf(first) + 1) % T.route.length]));
  s = out.state;
  for (let h = 2; h <= 5; h++) s = stepT(s, {progress: 99, worldHours: T.stayHours * h}).state;
  assert.ok(s.victims.filter(v => !v.found).length <= T.maxOpenVictims);
  // Find bodies one by one.
  const clues = [];
  for (const v of [...s.victims]) {
    out = stepT(s, {progress: 99, worldHours: T.stayHours * 5, player: {x: v.x, z: v.z + 1, island: v.island}});
    s = out.state; clues.push(...out.events);
    if (s.status === 'fighting') break;
  }
  assert.ok(clues.some(e => e.type === 'tharClue' && e.clue.length > 20));
  assert.ok(clues.some(e => e.type === 'tharTracked'));
  assert.equal(H.islesSuiteTharViewV1(s).island, s.island);
});

test('the final fight runs on the boss engine; defeat gives honour and his scratched mask', () => {
  let s = stepT(H.createIslesSuiteTharV1(8), {progress: 99}).state;
  const out = stepT(s, {progress: 99, player: {x: s.x + T.ambushMeters - 1, z: s.z, island: s.island}});
  assert.ok(out.events.some(e => e.type === 'tharConfront'));
  s = out.state;
  assert.equal(s.status, 'fighting');
  const phases = [];
  let defeated = null;
  for (let i = 0; i < 400 && s.status === 'fighting'; i++) {
    const f = H.stepIslesSuiteTharFightV1(T, BOSSES, s, {hunter: {x: s.x + 2, y: 0, z: s.z}, cloaked: false, moving: false, hits: [{damage: 20, weapon: 'blade'}]}, 0.5, 30);
    s = f.state;
    phases.push(...f.boss.events.filter(e => e.type === 'phase').map(e => e.id));
    defeated = f.events.find(e => e.type === 'tharDefeated') ?? defeated;
  }
  assert.deepEqual(phases, T.phases.map(p => p.id));
  assert.equal(s.status, 'defeated');
  assert.equal(defeated.trophy.kind, 'masque-raye-thar-kesh');
  assert.equal(s.result.honor, T.defeat.honor);
  // Defeated stays defeated, also through a save.
  assert.equal(stepT(s, {progress: 99, worldHours: 999}).state, s);
  const back = H.normalizeIslesSuiteTharV1(JSON.parse(JSON.stringify(H.islesSuiteTharSaveV1(s))), T, 8);
  assert.equal(back.status, 'defeated');
  assert.equal(back.result.trophy.kind, 'masque-raye-thar-kesh');
});

test('a withdrawal sends him to the next island and asks one more clue to track him', () => {
  let s = stepT(H.createIslesSuiteTharV1(8), {progress: 99}).state;
  s = stepT(s, {progress: 99, player: {x: s.x, z: s.z, island: s.island}}).state;
  const from = s.island;
  const out = H.withdrawIslesSuiteTharV1(T, s, 3, ZONES);
  assert.equal(out.state.status, 'roaming');
  assert.notEqual(out.state.island, from);
  assert.equal(out.state.withdrawals, 1);
  assert.equal(out.events[0].type, 'tharWithdrew');
  // A save during a fight comes back roaming.
  const saved = H.islesSuiteTharSaveV1(s);
  assert.equal(saved.status, 'roaming');
  assert.equal(H.normalizeIslesSuiteTharV1(saved, T, 8).status, 'roaming');
  assert.equal(H.normalizeIslesSuiteTharV1(null, T, 8).status, 'dormant');
});
