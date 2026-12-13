import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: [
  'export * from "./app/game/isles/islesBibleSuiteTrialsV1";',
  'export * from "./app/game/isles/islesBibleSuiteEventsV1";',
  'export * from "./app/game/isles/islesBibleSuiteRadioV1";',
  'export {islesBibleAnchorV1} from "./app/game/isles/islesBibleWorldZonesV1";'].join('\n'), resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

const SOURCE = JSON.parse(readFileSync('app/game/data/islesArchipelagoV1.json', 'utf8'));
const WORLD = JSON.parse(readFileSync('app/game/data/islesBibleWorldV1.json', 'utf8'));
const LIVING = JSON.parse(readFileSync('app/game/data/islesLivingWorldV1.json', 'utf8'));
const SEASON = JSON.parse(readFileSync('app/game/data/islesSeasonEventsV1.json', 'utf8'));
const ANNEXES = JSON.parse(readFileSync('app/game/data/islesStoryAnnexesV2.json', 'utf8'));
const FREEHUNT = JSON.parse(readFileSync('app/game/data/islesFreeHuntV1.json', 'utf8'));
const zoneAt = id => S.islesBibleAnchorV1(SOURCE, WORLD, id);
/** Flat sea-level surface: the pure module only adds `h` to what the caller reports (real world: isles-bible-suite-trial-rings-v1). */
const FLAT = () => 0;
const T = S.ISLES_SUITE_TRIALS_V1, E = S.ISLES_SUITE_EVENTS_V1, R = S.ISLES_SUITE_RADIO_V1;
const CTX_OPEN = {visited: ['calder', 'redmesa', 'hollowpine', 'frost-isle', 'shallows', 'solana', 'grayhaven'], reputation: 10, hour: 2, weather: 'clair'};

// ---------- Trials ----------

test('eleven new courses, valid, none repeating the canopy of Verdant', () => {
  assert.equal(T.trials.length, 11);
  assert.deepEqual(S.islesSuiteTrialsValidateV1(T, 120), []);
  assert.ok(!T.trials.some(t => t.id === FREEHUNT.trial.id));
});

test('every course resolves on the real archipelago, on its own island', () => {
  for (const t of T.trials) {
    const rings = S.islesSuiteTrialRingsV1(t, zoneAt, FLAT);
    assert.ok(rings, t.id + ' : zone ' + t.zone + ' inconnue');
    assert.equal(zoneAt(t.zone).island, t.island, t.id);
    assert.equal(rings.length, t.rings.length);
  }
});

test('the trials opened by annex rewards all exist and only open through the save', () => {
  const ids = [];
  for (const a of ANNEXES.annexes ?? ANNEXES) if (a.reward?.trial) ids.push(a.reward.trial);
  assert.ok(ids.length >= 3);
  for (const id of ids) {
    const t = T.trials.find(x => x.id === id);
    assert.ok(t, id);
    assert.equal(S.islesSuiteTrialUnlockedV1(t, S.createIslesSuiteTrialsSaveV1(), CTX_OPEN), false);
    const save = S.islesSuiteTrialOpenV1(T, S.createIslesSuiteTrialsSaveV1(), id);
    assert.equal(S.islesSuiteTrialUnlockedV1(t, save, CTX_OPEN), true);
  }
});

test('medal times follow the length formula and the ratios of the canopy', () => {
  const t = T.trials.find(x => x.id === 'passes-des-shallows');
  const {horizontal, ascent, rings} = S.islesSuiteTrialLengthV1(t);
  const gold = Math.ceil(horizontal / T.speed.swim + ascent / T.climbSpeed + rings * T.ringSeconds);
  assert.deepEqual(S.islesSuiteTrialMedalTimesV1(t), {or: gold, argent: Math.ceil(gold * 1.375), bronze: Math.ceil(gold * 1.875)});
  assert.equal(55 / 40, T.medalFactors.argent); assert.equal(75 / 40, T.medalFactors.bronze);
  // Longer course, longer gold time (same mode).
  const a = T.trials.find(x => x.id === 'toits-de-calder'), b = T.trials.find(x => x.id === 'toits-de-maple-hollow');
  assert.ok(S.islesSuiteTrialLengthV1(a).horizontal > S.islesSuiteTrialLengthV1(b).horizontal);
  assert.ok(S.islesSuiteTrialMedalTimesV1(a).or > S.islesSuiteTrialMedalTimesV1(b).or);
});

test('rings sit h above the surface under them, and the ascent of the medal times follows the resolved heights', () => {
  const t = T.trials.find(x => x.id === 'toits-de-calder');
  const roof = x => 100 + Math.max(0, x - zoneAt(t.zone).x) / 10;
  const rings = S.islesSuiteTrialRingsV1(t, zoneAt, roof);
  rings.forEach((r, i) => assert.equal(r.y, roof(r.x, r.z) + t.rings[i].h));
  let rise = 0;
  for (let i = 1; i < rings.length; i++) rise += Math.max(0, rings[i].y - rings[i - 1].y);
  const {horizontal, ascent} = S.islesSuiteTrialLengthV1(t, rings);
  assert.equal(ascent, rise);
  assert.ok(ascent > S.islesSuiteTrialLengthV1(t).ascent);
  const gold = Math.ceil(horizontal / T.speed.rooftop + rise / T.climbSpeed + rings.length * T.ringSeconds);
  assert.equal(S.islesSuiteTrialMedalTimesV1(t, T, rings).or, gold);
  // The run grades against the same resolved times.
  assert.equal(S.islesSuiteTrialGradeV1(t, T, gold, rings), 'or');
});

test('unlock and window: island, reputation, hour past midnight, weather', () => {
  const save = S.createIslesSuiteTrialsSaveV1();
  const roofs = T.trials.find(x => x.id === 'toits-de-calder'), ash = T.trials.find(x => x.id === 'grande-roue-d-ashgrove');
  assert.equal(S.islesSuiteTrialUnlockedV1(roofs, save, {visited: [], reputation: 0}), false);
  assert.equal(S.islesSuiteTrialUnlockedV1(roofs, save, {visited: ['calder'], reputation: 0}), true);
  assert.equal(S.islesSuiteTrialUnlockedV1(ash, save, {visited: ['grayhaven'], reputation: 8}), false);
  assert.equal(S.islesSuiteTrialInWindowV1(roofs, {hour: 23, weather: 'clair'}), true);
  assert.equal(S.islesSuiteTrialInWindowV1(roofs, {hour: 3, weather: 'clair'}), true);
  assert.equal(S.islesSuiteTrialInWindowV1(roofs, {hour: 12, weather: 'clair'}), false);
  const bliz = T.trials.find(x => x.id === 'blizzard-de-frost-isle');
  assert.equal(S.islesSuiteTrialInWindowV1(bliz, {hour: 12, weather: 'clair'}), false);
  assert.equal(S.islesSuiteTrialInWindowV1(bliz, {hour: 12, weather: 'blizzard'}), true);
  const fresh = S.islesSuiteTrialsNewlyUnlockedV1(T, save, {visited: ['solana'], reputation: 2}).map(t => t.id).sort();
  assert.deepEqual(fresh, ['calanques-de-solana', 'ruines-de-solana']);
});

/** Flies the hunter through every ring, `secondsPerRing` apart. */
function fly(trial, secondsPerRing, save = S.createIslesSuiteTrialsSaveV1()) {
  const rings = S.islesSuiteTrialRingsV1(trial, zoneAt, FLAT);
  let run = S.islesSuiteTrialStartV1(S.createIslesSuiteRunV1(), trial, save, CTX_OPEN), out = null, honor = 0;
  assert.equal(run.phase, 'running', run.reason ?? '');
  rings.forEach((r, i) => {
    out = S.islesSuiteTrialStepV1(run, T, save, {rings, hunter: {x: r.x, y: r.y, z: r.z, grounded: false}, nowSeconds: 100 + i * secondsPerRing});
    assert.equal(out.passed, i);
    run = out.run; save = out.save; honor += out.honor;
  });
  return {run, save, honor, notes: out.notes};
}

test('start → rings → finish gives the medal, honour once per medal, and the best time', () => {
  const t = T.trials.find(x => x.id === 'ruines-de-solana'), times = S.islesSuiteTrialMedalTimesV1(t);
  const perRingGold = times.or / (t.rings.length - 1);
  const first = fly(t, perRingGold);
  assert.equal(first.run.phase, 'finished');
  assert.equal(first.run.medal, 'or');
  assert.equal(first.honor, T.medalHonor.or);
  assert.ok(first.notes[0].includes('médaille or'));
  const again = fly(t, perRingGold, first.save);
  assert.equal(again.honor, 0);
  const slow = fly(t, times.argent / (t.rings.length - 1), first.save);
  assert.equal(slow.run.medal, 'argent');
  assert.equal(slow.honor, T.medalHonor.argent);
  assert.equal(slow.save.best[t.id], first.save.best[t.id]);
  assert.deepEqual(slow.save.medals[t.id].sort(), ['argent', 'or']);
});

test('a run fails on a fall, on time, and refuses a closed course', () => {
  const t = T.trials.find(x => x.id === 'toits-de-calder'), rings = S.islesSuiteTrialRingsV1(t, zoneAt, FLAT), save = S.createIslesSuiteTrialsSaveV1();
  let run = S.islesSuiteTrialStartV1(S.createIslesSuiteRunV1(), t, save, CTX_OPEN);
  run = S.islesSuiteTrialStepV1(run, T, save, {rings, hunter: {...rings[0], grounded: false}, nowSeconds: 0}).run;
  const fall = S.islesSuiteTrialStepV1(run, T, save, {rings, hunter: {x: rings[0].x, y: 0, z: rings[0].z, grounded: true}, nowSeconds: 3});
  assert.equal(fall.run.phase, 'failed'); assert.equal(fall.run.reason, 'chute');
  const late = S.islesSuiteTrialStepV1(run, T, save, {rings, hunter: {x: 0, y: 60, z: 0, grounded: false}, nowSeconds: 10000});
  assert.equal(late.run.phase, 'failed'); assert.equal(late.run.reason, 'temps');
  const closed = S.islesSuiteTrialStartV1(S.createIslesSuiteRunV1(), t, save, {...CTX_OPEN, visited: []});
  assert.equal(closed.phase, 'idle'); assert.ok(closed.reason);
  assert.equal(S.islesSuiteTrialAbandonV1(run).phase, 'failed');
});

// ---------- Events ----------

const quiet = {weather: () => 'clair', alert: () => 0, visited: ['calder', 'redmesa']};

test('11 random + 11 city events, valid, none duplicating the 9 existing ones', () => {
  assert.deepEqual(S.islesSuiteEventsValidateV1(E), []);
  assert.equal(E.list.filter(e => e.kind === 'random').length, 11);
  assert.equal(E.list.filter(e => e.kind === 'city').length, 11);
  const existing = [...LIVING.events.list.map(e => e.id), ...SEASON.list.map(e => e.id)];
  assert.equal(existing.length, 9);
  for (const e of E.list) assert.ok(!existing.includes(e.id), e.id);
  for (const e of E.list.filter(x => x.kind === 'city')) assert.equal(e.island, 'calder');
});

test('every event sits in a real zone of its island, with known weather and people types', () => {
  const types = new Set([...Object.keys(LIVING.people.types), 'puma', 'ours-brun', 'requin', 'zebre', 'yautja-captif', 'unite-tactique']);
  for (const e of E.list) {
    assert.equal(zoneAt(e.zone)?.island, e.island, e.id);
    for (const w of e.conditions.weather ?? []) assert.ok(w in LIVING.weatherTypes, e.id + ' ' + w);
    for (const p of e.participants) assert.ok(types.has(p.type), e.id + ' ' + p.type);
  }
});

test('children are never part of an event nor targetable', () => {
  for (const e of E.list) for (const p of e.participants) assert.ok(!['lyceen', 'enfant'].includes(p.type));
  const bad = {...E, list: [{...E.list[0], participants: [...E.list[0].participants, {type: 'lyceen', count: 1, role: 'prey'}]}]};
  assert.ok(S.islesSuiteEventsValidateV1(bad).some(p => p.includes('enfant')));
  for (const e of E.list) assert.equal(S.islesSuiteEventTargetableV1(E, e, 'lyceen'), false);
  const out = S.islesSuiteEventResolveV1(E, E.list[0], {killed: {lyceen: 1}, rescued: 0, cleared: true}, () => 0);
  assert.equal(out.faults, 1); assert.equal(out.reward, null);
});

test('the roll is deterministic from the seed and respects hours, weather and alert', () => {
  const a = [], b = [];
  for (let h = 0; h < 24 * 30; h++) {
    a.push(S.islesSuiteActiveEventsV1(E, 42, h, quiet).map(x => x.event.id + x.from).join());
    b.push(S.islesSuiteActiveEventsV1(E, 42, h, quiet).map(x => x.event.id + x.from).join());
  }
  assert.deepEqual(a, b);
  const seen = new Set();
  for (let h = 0; h < 24 * 60; h++) for (const x of S.islesSuiteActiveEventsV1(E, 7, h, quiet)) {
    seen.add(x.event.id);
    const c = x.event.conditions;
    assert.ok(!c.alertMin, x.event.id + ' needs an alert');
    assert.ok(!c.weather || c.weather.includes('clair'));
    const start = x.from % 24, [from, to] = c.hours;
    assert.ok(from <= to ? start >= from && start < to : start >= from || start < to, x.event.id + ' ' + start);
  }
  assert.ok(seen.size >= 8, [...seen].join());
  // Raising the alert opens the police station, a quiet one never does.
  let police = 0;
  for (let h = 0; h < 24 * 120; h++) police += S.islesSuiteActiveEventsV1(E, 7, h, {...quiet, alert: () => 3}).some(x => x.event.id === 'commissariat-sous-tension') ? 1 : 0;
  assert.ok(police > 0);
  for (let h = 0; h < 24 * 60; h++) assert.ok(S.islesSuiteActiveEventsV1(E, 7, h, quiet).length <= E.maxActive);
});

test('start and end log lines follow the active set', () => {
  const e = E.list[0], on = [{event: e, from: 21, to: 24}];
  assert.deepEqual(S.islesSuiteEventsLogV1([], on), [e.start]);
  assert.deepEqual(S.islesSuiteEventsLogV1(on, []), [e.end]);
});

test('honour rules: prey honour, forbidden faults, hostage fails, rescue bonus', () => {
  const honorOf = type => LIVING.people.types[type]?.honor ?? 10;
  const bank = E.list.find(e => e.id === 'braquage');
  const clean = S.islesSuiteEventResolveV1(E, bank, {killed: {cartel: 4}, rescued: 0, cleared: true}, honorOf);
  assert.equal(clean.faults, 0);
  assert.equal(clean.honor, 4 * (honorOf('cartel') + bank.preyBonus) + bank.reward.honor);
  assert.equal(S.islesSuiteEventTargetableV1(E, bank, 'employe'), false);
  const hostage = S.islesSuiteEventResolveV1(E, bank, {killed: {cartel: 4, employe: 1}, rescued: 0, cleared: true}, honorOf);
  assert.equal(hostage.failed, true); assert.equal(hostage.reward, null); assert.equal(hostage.faults, 1);
  const ring = E.list.find(e => e.id === 'ring-de-boxe');
  const saved = S.islesSuiteEventResolveV1(E, ring, {killed: {'gangster-hauteurs': 2}, rescued: 3, cleared: true}, honorOf);
  assert.equal(saved.honor, 2 * (honorOf('gangster-hauteurs') + ring.preyBonus) + ring.rescueHonor * 1 + ring.reward.honor);
  const crowd = S.islesSuiteEventResolveV1(E, ring, {killed: {citadin: 2}, rescued: 0, cleared: false}, honorOf);
  assert.equal(crowd.faults, 2); assert.equal(crowd.honor, -2 * E.faultHonor);
  const hunter = E.list.find(e => e.id === 'chasseur-en-danger');
  assert.equal(S.islesSuiteEventResolveV1(E, hunter, {killed: {chasseur: 1}, rescued: 0, cleared: true}, honorOf).faults, 1);
});

// ---------- Radio ----------

test('every event has radio lines; lines are French, short, and never name the hunter', () => {
  assert.deepEqual(S.islesSuiteRadioValidateV1(R, E.list.map(e => e.radio)), []);
  for (const [id, t] of Object.entries(R.topics)) for (const line of t.lines) {
    assert.ok(line.length <= 140, id);
    assert.ok(!/yautja|predator|chasseur extraterrestre/i.test(line), id + ' : ' + line);
  }
});

test('radio: cooldowns, urgent topics, no immediate repeat, deterministic', () => {
  let st = S.createIslesSuiteRadioV1();
  const a = S.islesSuiteRadioCueV1(st, R, {topic: 'kill', island: 'calder', place: 'Midtown'}, 0, 9);
  assert.ok(a.line.text.startsWith('Radio des Îles — '));
  assert.ok(!a.line.text.includes('{'));
  st = a.state;
  assert.equal(S.islesSuiteRadioCueV1(st, R, {topic: 'event:gang', island: 'calder'}, 10, 9).line, null, 'global cooldown');
  assert.ok(S.islesSuiteRadioCueV1(st, R, {topic: 'fault', island: 'calder'}, 10, 9).line, 'urgent skips global');
  assert.equal(S.islesSuiteRadioCueV1(st, R, {topic: 'kill', island: 'calder'}, 200, 9).line, null, 'own cooldown');
  const b = S.islesSuiteRadioCueV1(st, R, {topic: 'kill', island: 'calder'}, 400, 9);
  assert.ok(b.line); assert.notEqual(b.state.lastIndex.kill, st.lastIndex.kill);
  assert.deepEqual(S.islesSuiteRadioCueV1(S.createIslesSuiteRadioV1(), R, {topic: 'kill', island: 'calder', place: 'Midtown'}, 0, 9), a);
  assert.equal(S.islesSuiteRadioCueV1(st, R, {topic: 'inconnu'}, 9999, 9).line, null);
});
